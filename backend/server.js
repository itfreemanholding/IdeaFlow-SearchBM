require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const { analyzeMessage } = require('./botUtils');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir)
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname) // Keeping original name to match JSON references
    }
});
const upload = multer({ storage: storage });

// Initialize the Telegram bot
require('./bot');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir)); // Serve uploaded media files

// Get all ideas, optionally filtered by category
app.get('/api/ideas', async (req, res) => {
    try {
        const { category } = req.query;

        let query = `
            SELECT b.*, c.title as bm_title 
            FROM business_ideas b
            LEFT JOIN current_bms c ON b.bm_id = c.id
            ORDER BY b.date_added DESC
        `;
        let params = [];

        if (category && category !== 'All') {
            query = `
                SELECT b.*, c.title as bm_title 
                FROM business_ideas b
                LEFT JOIN current_bms c ON b.bm_id = c.id
                WHERE b.category = $1 
                ORDER BY b.date_added DESC
            `;
            params = [category];
        }

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error('[API] Error fetching ideas:', err);
        res.status(500).json({ error: 'Failed to fetch ideas' });
    }
});

// Delete an idea by ID
app.delete('/api/ideas/:id', async (req, res) => {
    try {
        const ideaId = req.params.id;
        const result = await db.query('DELETE FROM business_ideas WHERE id = $1 RETURNING *', [ideaId]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Idea not found' });
        }
        res.json({ message: 'Idea deleted successfully', deleted: result.rows[0] });
    } catch (err) {
        console.error('[API] Error deleting idea:', err);
        res.status(500).json({ error: 'Failed to delete idea' });
    }
});

// Convert an inbox idea to a draft idea
app.put('/api/ideas/:id/to-draft', async (req, res) => {
    try {
        const id = req.params.id;
        const result = await db.query(
            `UPDATE business_ideas 
             SET category = 'Draft'
             WHERE id = $1 
             RETURNING *`,
            [id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Idea not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error converting idea to draft:', err);
        res.status(500).json({ error: 'Failed to convert idea to draft' });
    }
});

// Convert an Idea to a Business Model
app.post('/api/business-ideas/:id/convert-to-bm', async (req, res) => {
    try {
        const ideaId = req.params.id;
        const { title, description } = req.body;

        // 1. Verify idea exists
        const ideaResult = await db.query('SELECT * FROM business_ideas WHERE id = $1', [ideaId]);
        if (ideaResult.rows.length === 0) {
            return res.status(404).json({ error: 'Business idea not found' });
        }
        
        const idea = ideaResult.rows[0];

        // 2. Insert into current_bms
        const parsedDescription = description || idea.text;
        
        const bmResult = await db.query(
            `INSERT INTO current_bms (title, description, status) 
             VALUES ($1, $2, $3) RETURNING *`,
            [title || 'New Model from Inbox', parsedDescription, 'Idea']
        );
        const newBm = bmResult.rows[0];

        // 3. Update the business_ideas table with the bm_id
        await db.query(
            'UPDATE business_ideas SET bm_id = $1 WHERE id = $2',
            [newBm.id, ideaId]
        );

        res.status(201).json(newBm);
    } catch (error) {
        console.error('Error converting idea to BM:', error);
        res.status(500).json({ error: 'Failed to convert idea to BM' });
    }
});

app.get('/api/stats', async (req, res) => {
    try {
        const totalResult = await db.query('SELECT COUNT(*) FROM business_ideas');
        const categoriesResult = await db.query('SELECT category, COUNT(*) FROM business_ideas GROUP BY category');

        const total = parseInt(totalResult.rows[0].count);
        const byCategory = {};

        categoriesResult.rows.forEach(row => {
            byCategory[row.category] = parseInt(row.count);
        });

        res.json({
            total,
            byCategory
        });
    } catch (err) {
        console.error('[API] Error fetching stats:', err);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// ==========================================
// CURRENT BUSINESS MODELS API
// ==========================================

// Get all current business models
app.get('/api/current-bms', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM current_bms ORDER BY order_index ASC NULLS LAST, created_at DESC');
        res.json(result.rows);
    } catch (err) {
        console.error('[API] Error fetching current BMs:', err);
        res.status(500).json({ error: 'Failed to fetch current business models' });
    }
});

// Create a new current business model
app.post('/api/current-bms', async (req, res) => {
    try {
        const { title, description, status } = req.body;
        
        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const result = await db.query(
            'INSERT INTO current_bms (title, description, status) VALUES ($1, $2, $3) RETURNING *',
            [title, description || '', status || 'Idea']
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error creating current BM:', err);
        res.status(500).json({ error: 'Failed to create business model' });
    }
});

// Reorder current business models
app.put('/api/current-bms/reorder', async (req, res) => {
    try {
        const { orderedIds } = req.body;
        if (!Array.isArray(orderedIds)) {
            return res.status(400).json({ error: 'orderedIds array is required' });
        }

        // We run these sequentially or in a transaction. 
        // For simplicity, we just await them sequentially.
        await db.query('BEGIN');
        for (let i = 0; i < orderedIds.length; i++) {
            const id = orderedIds[i];
            await db.query('UPDATE current_bms SET order_index = $1 WHERE id = $2', [i, id]);
        }
        await db.query('COMMIT');
        
        res.json({ message: 'Order updated successfully' });
    } catch (err) {
        await db.query('ROLLBACK');
        console.error('[API] Error reordering current BMs:', err);
        res.status(500).json({ error: 'Failed to reorder business models' });
    }
});

// Update comparison metrics for a business model
app.put('/api/current-bms/:id/metrics', async (req, res) => {
    try {
        const { id } = req.params;
        const metrics = req.body; // Full JSON object of metrics

        const result = await db.query(
            'UPDATE current_bms SET comparison_metrics = $1 WHERE id = $2 RETURNING *',
            [metrics, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Business model not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating comparison metrics:', err);
        res.status(500).json({ error: 'Failed to update comparison metrics' });
    }
});

// Edit a current business model
app.put('/api/current-bms/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, status } = req.body;
        
        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const result = await db.query(
            'UPDATE current_bms SET title = $1, description = $2, status = $3 WHERE id = $4 RETURNING *',
            [title, description || '', status || 'Idea', id]
        );
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Business model not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating current BM:', err);
        res.status(500).json({ error: 'Failed to update business model' });
    }
});


// Delete a current business model
app.delete('/api/current-bms/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM current_bms WHERE id = $1 RETURNING *', [id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Business model not found' });
        }
        res.json({ message: 'Business model deleted successfully', deleted: result.rows[0] });
    } catch (err) {
        console.error('[API] Error deleting current BM:', err);
        res.status(500).json({ error: 'Failed to delete business model' });
    }
});

// ==========================================
// BUSINESS MODEL ANALYSIS API
// ==========================================

// Get analysis for a specific business model
app.get('/api/analysis/:bm_id', async (req, res) => {
    try {
        const { bm_id } = req.params;
        const result = await db.query('SELECT * FROM bm_analysis WHERE bm_id = $1', [bm_id]);
        
        if (result.rowCount === 0) {
            // Return empty defaults if no analysis exists yet
            return res.json({
                bm_id: parseInt(bm_id),
                average_check: '',
                cogs: '', gross_profit: '',
                distribution: '', channels_of_distribution: '', // Legacy simple text
                distribution_channels_list: [], // New dynamic array
                products: [], // New dynamic array
                cac: '',
                ltv_1_month: '', ltv_3_months: '', ltv_6_months: '',
                ltv_1_year: '', ltv_2_years: '', ltv_3_years: '',
                revenue_churn_per_year: ''
            });
        }
        
        const data = result.rows[0];
        const customMetrics = data.custom_metrics || {};
        res.json({ ...data, ...customMetrics });
    } catch (err) {
        console.error('[API] Error fetching BM analysis:', err);
        res.status(500).json({ error: 'Failed to fetch business model analysis' });
    }
});

// Upsert analysis for a specific business model
app.post('/api/analysis/:bm_id', async (req, res) => {
    try {
        const { bm_id } = req.params;
        const {
            products, distribution_channels_list,
            distribution, channels_of_distribution, cac,
            ltv_1_month, ltv_3_months, ltv_6_months, ltv_1_year, ltv_2_years, ltv_3_years,
            revenue_churn_per_year,
            id, bm_id: bodyBmId, created_at, updated_at, average_check, cogs, gross_profit, custom_metrics, // Ignore these root DB keys
            ...customMetricsBundle 
        } = req.body;

        // Ensure arrays are JSON serialized for Postgres inserting
        const productsJson = products ? JSON.stringify(products) : '[]';
        const channelsJson = distribution_channels_list ? JSON.stringify(distribution_channels_list) : '[]';
        const customMetricsJson = Object.keys(customMetricsBundle).length > 0 ? JSON.stringify(customMetricsBundle) : '{}';

        // Check if exists
        const check = await db.query('SELECT id FROM bm_analysis WHERE bm_id = $1', [bm_id]);
        
        let result;
        if (check.rowCount === 0) {
            // Insert
            result = await db.query(`
                INSERT INTO bm_analysis (
                    bm_id, products, distribution_channels_list,
                    distribution, channels_of_distribution, cac,
                    ltv_1_month, ltv_3_months, ltv_6_months, ltv_1_year, ltv_2_years, ltv_3_years,
                    revenue_churn_per_year, custom_metrics
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
                RETURNING *
            `, [
                bm_id, 
                productsJson, channelsJson,
                distribution || null, channels_of_distribution || null, cac || null,
                ltv_1_month || null, ltv_3_months || null, ltv_6_months || null, ltv_1_year || null, ltv_2_years || null, ltv_3_years || null,
                revenue_churn_per_year || null,
                customMetricsJson
            ]);
        } else {
            // Update
            result = await db.query(`
                UPDATE bm_analysis SET
                    products = $1,
                    distribution_channels_list = $2,
                    distribution = $3,
                    channels_of_distribution = $4,
                    cac = $5,
                    ltv_1_month = $6,
                    ltv_3_months = $7,
                    ltv_6_months = $8,
                    ltv_1_year = $9,
                    ltv_2_years = $10,
                    ltv_3_years = $11,
                    revenue_churn_per_year = $12, custom_metrics = $13, updated_at = CURRENT_TIMESTAMP
                WHERE bm_id = $14
                RETURNING *
            `, [
                productsJson, channelsJson,
                distribution || null, channels_of_distribution || null, cac || null,
                ltv_1_month || null, ltv_3_months || null, ltv_6_months || null, ltv_1_year || null, ltv_2_years || null, ltv_3_years || null,
                revenue_churn_per_year || null,
                customMetricsJson,
                bm_id
            ]);
        }
        
        const data = result.rows[0];
        const mergedObj = { ...data, ...(data.custom_metrics || {}) };
        res.json(mergedObj);
    } catch (err) {
        console.error('[API] Error upserting BM analysis:', err);
        res.status(500).json({ error: 'Failed to update business model analysis' });
    }
});

// ==========================================
// ACTION PLAN API (Key Questions & Tasks)
// ==========================================

// Get all questions and tasks for a specific BM
app.get('/api/action-plan/:bm_id', async (req, res) => {
    try {
        const { bm_id } = req.params;
        
        // Fetch Questions
        const questionsResult = await db.query(
            'SELECT * FROM bm_key_questions WHERE bm_id = $1 ORDER BY created_at ASC',
            [bm_id]
        );
        
        // Fetch Tasks (order by created_at, could also add order_index later if needed)
        const tasksResult = await db.query(
            'SELECT * FROM bm_action_items WHERE bm_id = $1 ORDER BY created_at ASC',
            [bm_id]
        );
        
        res.json({
            questions: questionsResult.rows,
            tasks: tasksResult.rows
        });
    } catch (err) {
        console.error('[API] Error fetching action plan:', err);
        res.status(500).json({ error: 'Failed to fetch action plan' });
    }
});

// Create a new Question
app.post('/api/action-plan/questions', async (req, res) => {
    try {
        const { bm_id, question } = req.body;
        if (!bm_id || !question) return res.status(400).json({ error: 'bm_id and question required' });

        const result = await db.query(
            'INSERT INTO bm_key_questions (bm_id, question) VALUES ($1, $2) RETURNING *',
            [bm_id, question]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error creating question:', err);
        res.status(500).json({ error: 'Failed to create question' });
    }
});

// Update a Question (typically for saving the latest answer)
app.put('/api/action-plan/questions/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { answer, question, is_expanded } = req.body;
        
        const result = await db.query(
            'UPDATE bm_key_questions SET answer = COALESCE($1, answer), question = COALESCE($2, question), is_expanded = COALESCE($3, is_expanded) WHERE id = $4 RETURNING *',
            [answer, question, is_expanded, id]
        );
        
        if (result.rowCount === 0) return res.status(404).json({ error: 'Question not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating question:', err);
        res.status(500).json({ error: 'Failed to update question' });
    }
});

// Delete a Question
app.delete('/api/action-plan/questions/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // Postgres CASCADE will automatically delete linked tasks!
        const result = await db.query('DELETE FROM bm_key_questions WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Question not found' });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        console.error('[API] Error deleting question:', err);
        res.status(500).json({ error: 'Failed to delete question' });
    }
});

// Create a new Action Item Task
app.post('/api/action-plan/tasks', async (req, res) => {
    try {
        const { bm_id, question_id, task } = req.body;
        if (!bm_id || !task) return res.status(400).json({ error: 'bm_id and task string required' });

        const result = await db.query(
            'INSERT INTO bm_action_items (bm_id, question_id, task) VALUES ($1, $2, $3) RETURNING *',
            [bm_id, question_id || null, task]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error creating task:', err);
        res.status(500).json({ error: 'Failed to create task' });
    }
});

// Toggle Task Completion or textual updates
app.put('/api/action-plan/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { is_completed, task } = req.body;
        
        const result = await db.query(
            'UPDATE bm_action_items SET is_completed = COALESCE($1, is_completed), task = COALESCE($2, task) WHERE id = $3 RETURNING *',
            [is_completed, task, id]
        );
        
        if (result.rowCount === 0) return res.status(404).json({ error: 'Task not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating task:', err);
        res.status(500).json({ error: 'Failed to update task' });
    }
});

// Delete a Task
app.delete('/api/action-plan/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM bm_action_items WHERE id = $1 RETURNING *', [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Task not found' });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        console.error('[API] Error deleting task:', err);
        res.status(500).json({ error: 'Failed to delete task' });
    }
});

// Helper for extracting text from Telegram export format
function extractText(textObj) {
    if (typeof textObj === 'string') return textObj;
    if (Array.isArray(textObj)) {
        return textObj.map(item => {
            if (typeof item === 'string') return item;
            if (item && item.text) return item.text;
            return '';
        }).join('');
    }
    return '';
}

// Upload endpoint for Telegram History JSON + Media
app.post('/api/upload-history', upload.any(), async (req, res) => {
    try {
        const files = req.files;
        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        // Find the JSON file
        const jsonFile = files.find(f => f.originalname.endsWith('.json'));
        if (!jsonFile) {
            // It might just be media being uploaded, but we expect a JSON to drive the import
            return res.status(400).json({ error: 'Missing Telegram export JSON file (e.g. result.json)' });
        }

        // Parse JSON
        const rawJson = fs.readFileSync(jsonFile.path, 'utf-8');
        const parsedData = JSON.parse(rawJson);

        if (!parsedData.messages || !Array.isArray(parsedData.messages)) {
            return res.status(400).json({ error: 'Invalid JSON format. Expected "messages" array.' });
        }

        // Respond immediately so frontend doesn't timeout
        res.json({ message: 'Files received. Parsing history in background...', totalFound: parsedData.messages.length });

        // Process in background
        console.log(`[Upload] Starting background processing of ${parsedData.messages.length} messages.`);
        let importedCount = 0;

        for (const msg of parsedData.messages) {
            if (msg.type !== 'message') continue;

            const text = extractText(msg.text);
            const caption = msg.photo ? extractText(msg.caption) : '';
            const rawText = text || caption;

            if (!rawText || rawText.trim() === '') continue;

            const messageId = msg.id;
            
            // Check if already exists to save API calls
            const existsCheck = await db.query('SELECT id FROM business_ideas WHERE message_id = $1', [messageId]);
            if (existsCheck.rowCount > 0) continue;

            // Optional: Find if the message references a photo we uploaded
            let mediaPath = null;
            if (msg.photo && typeof msg.photo === 'string') {
                // msg.photo might be 'photos/photo_1@11-24-2024_10-30-00.jpg'
                // Reconstruct the expected original filename if needed, or just use the basename
                const filename = path.basename(msg.photo);
                const uploadedFile = files.find(f => f.originalname === filename || f.originalname.includes(filename));
                if (uploadedFile) {
                    mediaPath = `/uploads/${uploadedFile.filename}`;
                }
            }

            const author = msg.from || 'Unknown';
            const dateAdded = msg.date;

            // Use Gemini to analyze
            const { category, text: parsedText } = await analyzeMessage(rawText);

            try {
                const result = await db.query(
                    `INSERT INTO business_ideas (message_id, text, category, author, date_added, media_path) 
                     VALUES ($1, $2, $3, $4, $5, $6)
                     ON CONFLICT (message_id) DO NOTHING`,
                    [messageId, parsedText, category, author, dateAdded, mediaPath]
                );

                if (result.rowCount > 0) {
                    importedCount++;
                    console.log(`[Upload] Imported old message: ${messageId}`);
                }
            } catch (dbErr) {
                console.error(`[Upload] DB Error on message ${messageId}:`, dbErr.message);
            }

            // Small delay to respect rate limits
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        console.log(`[Upload] Background processing complete. Imported ${importedCount} past messages.`);

    } catch (err) {
        console.error('[Upload] Error processing upload:', err);
    }
});

// ==========================================
// SEARCH CATEGORIES API (DYNAMIC COLUMNS)
// ==========================================

// Get all categories
app.get('/api/search-categories', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM search_categories ORDER BY order_index ASC, id ASC');
        res.json(result.rows);
    } catch (err) {
        console.error('[API] Error fetching search categories:', err);
        res.status(500).json({ error: 'Failed to fetch search categories' });
    }
});

// Add a new category
app.post('/api/search-categories', async (req, res) => {
    try {
        const { id, title, icon, color, order_index } = req.body;
        if (!id || !title) {
            return res.status(400).json({ error: 'ID and Title are required' });
        }

        const result = await db.query(
            'INSERT INTO search_categories (id, title, icon, color, order_index) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [id, title, icon || 'List', color || 'slate', order_index || 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error creating search category:', err);
        res.status(500).json({ error: 'Failed to create search category' });
    }
});

// Update a category (title, icon, color, order_index)
app.put('/api/search-categories/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { title, icon, color, order_index } = req.body;
        
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (title !== undefined) {
            updates.push(`title = $${paramCount}`);
            values.push(title);
            paramCount++;
        }
        if (icon !== undefined) {
            updates.push(`icon = $${paramCount}`);
            values.push(icon);
            paramCount++;
        }
        if (color !== undefined) {
            updates.push(`color = $${paramCount}`);
            values.push(color);
            paramCount++;
        }
        if (order_index !== undefined) {
            updates.push(`order_index = $${paramCount}`);
            values.push(order_index);
            paramCount++;
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        values.push(id);
        const query = `UPDATE search_categories SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`;
        
        const result = await db.query(query, values);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Search category not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating search category:', err);
        res.status(500).json({ error: 'Failed to update search category' });
    }
});

// Delete a category
app.delete('/api/search-categories/:id', async (req, res) => {
    try {
        const id = req.params.id;
        
        // Cascade delete items inside the column
        await db.query('DELETE FROM search_parameters WHERE category = $1', [id]);
        
        const result = await db.query('DELETE FROM search_categories WHERE id = $1 RETURNING *', [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Search category not found' });
        }

        res.json({ message: 'Category deleted successfully', deleted: result.rows[0] });
    } catch (err) {
        console.error('[API] Error deleting search category:', err);
        res.status(500).json({ error: 'Failed to delete search category' });
    }
});

// ==========================================
// SEARCH PARAMETERS API (KANBAN BOARD)
// ==========================================

// Get all search parameters
app.get('/api/search-params', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM search_parameters ORDER BY order_index ASC NULLS LAST, id ASC');
        res.json(result.rows);
    } catch (err) {
        console.error('[API] Error fetching search params:', err);
        res.status(500).json({ error: 'Failed to fetch search parameters' });
    }
});

// Add a new search parameter
app.post('/api/search-params', async (req, res) => {
    try {
        const { category, content, order_index } = req.body;
        if (!category || !content) {
            return res.status(400).json({ error: 'Category and content are required' });
        }

        const result = await db.query(
            'INSERT INTO search_parameters (category, content, order_index) VALUES ($1, $2, $3) RETURNING *',
            [category, content, order_index || 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error creating search param:', err);
        res.status(500).json({ error: 'Failed to create search parameter' });
    }
});

// Update a search parameter (content, order_index, or category)
app.put('/api/search-params/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { content, order_index, category } = req.body;
        
        let updateQuery = [];
        let queryParams = [];
        let paramIndex = 1;

        if (content !== undefined) {
            updateQuery.push(`content = $${paramIndex}`);
            queryParams.push(content);
            paramIndex++;
        }
        
        if (order_index !== undefined) {
            updateQuery.push(`order_index = $${paramIndex}`);
            queryParams.push(order_index);
            paramIndex++;
        }

        if (category !== undefined) {
            updateQuery.push(`category = $${paramIndex}`);
            queryParams.push(category);
            paramIndex++;
        }

        if (updateQuery.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        queryParams.push(id);
        const queryStr = `UPDATE search_parameters SET ${updateQuery.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
        
        const result = await db.query(queryStr, queryParams);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Parameter not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating search param:', err);
        res.status(500).json({ error: 'Failed to update search parameter' });
    }
});

// Delete a search parameter
app.delete('/api/search-params/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const result = await db.query('DELETE FROM search_parameters WHERE id = $1 RETURNING *', [id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Parameter not found' });
        }
        res.json({ message: 'Parameter deleted successfully', deleted: result.rows[0] });
    } catch (err) {
        console.error('[API] Error deleting search param:', err);
        res.status(500).json({ error: 'Failed to delete search parameter' });
    }
});

// ==========================================
// DRAFT IDEAS API (MANUAL BUSINESS MODELS)
// ==========================================

// Get all draft ideas
app.get('/api/draft-ideas', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT * FROM business_ideas 
            WHERE category = 'Draft' AND bm_id IS NULL 
            ORDER BY order_index ASC NULLS LAST, date_added DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error('[API] Error fetching draft ideas:', err);
        res.status(500).json({ error: 'Failed to fetch draft ideas' });
    }
});

// Create a new manual draft idea
app.post('/api/draft-ideas', async (req, res) => {
    try {
        const { text, order_index } = req.body;
        if (!text) {
            return res.status(400).json({ error: 'Text content is required' });
        }

        const result = await db.query(
            `INSERT INTO business_ideas (text, category, author, order_index) 
             VALUES ($1, 'Draft', 'Manual', $2) 
             RETURNING *`,
            [text, order_index || 0]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error creating draft idea:', err);
        res.status(500).json({ error: 'Failed to create draft idea' });
    }
});

// Update a manual draft idea (or sort order)
app.put('/api/draft-ideas/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { text, order_index } = req.body;
        
        let updateQuery = [];
        let queryParams = [];
        let paramIndex = 1;

        if (text !== undefined) {
            updateQuery.push(`text = $${paramIndex}`);
            queryParams.push(text);
            paramIndex++;
        }
        
        if (order_index !== undefined) {
            updateQuery.push(`order_index = $${paramIndex}`);
            queryParams.push(order_index);
            paramIndex++;
        }

        if (updateQuery.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        queryParams.push(id);
        const queryStr = `UPDATE business_ideas SET ${updateQuery.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
        
        const result = await db.query(queryStr, queryParams);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Draft not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('[API] Error updating draft idea:', err);
        res.status(500).json({ error: 'Failed to update draft idea' });
    }
});

// Delete a manual draft idea
app.delete('/api/draft-ideas/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const result = await db.query('DELETE FROM business_ideas WHERE id = $1 RETURNING *', [id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Draft not found' });
        }
        res.json({ message: 'Draft deleted successfully', deleted: result.rows[0] });
    } catch (err) {
        console.error('[API] Error deleting draft idea:', err);
        res.status(500).json({ error: 'Failed to delete draft idea' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
