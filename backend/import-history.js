const fs = require('fs');
const db = require('./db');

// Reuse existing classification logic
function classifyMessage(text) {
    if (!text) return 'Thoughts';

    const textLower = text.toLowerCase();

    const urlRegex = /(https?:\/\/[^\s]+)/g;

    if (urlRegex.test(text)) {
        return 'Links';
    } else if (textLower.includes('бизнес') || textLower.includes('business') || textLower.includes('модель') || textLower.includes('idea') || textLower.includes('идея')) {
        return 'Business Ideas';
    }

    return 'Thoughts';
}

// Telegram sometimes exports text as an array of strings and objects (for links, bold, etc.)
function extractText(textObj) {
    if (typeof textObj === 'string') {
        return textObj;
    }

    if (Array.isArray(textObj)) {
        return textObj.map(item => {
            if (typeof item === 'string') return item;
            if (item && item.text) return item.text;
            return '';
        }).join('');
    }

    return '';
}

async function importHistory(filePath) {
    try {
        console.log(`Reading file: ${filePath}`);
        const data = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(data);

        if (!parsed.messages || !Array.isArray(parsed.messages)) {
            console.error('Invalid JSON format. Expected an object with a "messages" array.');
            process.exit(1);
        }

        const messages = parsed.messages;
        console.log(`Found ${messages.length} messages in export.`);

        let imported = 0;

        for (const msg of messages) {
            // Only process regular messages
            if (msg.type !== 'message') continue;

            const text = extractText(msg.text);
            if (!text || text.trim() === '') continue;

            const messageId = msg.id;
            const author = msg.from || 'Unknown';
            const dateAdded = msg.date; // ISO format string like "2024-11-24T10:30:00"

            const category = classifyMessage(text);

            try {
                const result = await db.query(
                    `INSERT INTO business_ideas (message_id, text, category, author, date_added) 
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (message_id) DO NOTHING`,
                    [messageId, text, category, author, dateAdded]
                );

                if (result.rowCount > 0) {
                    imported++;
                }
            } catch (dbErr) {
                console.error(`Error inserting message ID ${messageId}:`, dbErr.message);
            }
        }

        console.log(`\\nImport complete! Successfully imported ${imported} new historical messages.`);
    } catch (err) {
        console.error('Error importing history:', err);
    } finally {
        // Close DB pool so script can exit
        await db.end();
    }
}

const args = process.argv.slice(2);
if (args.length === 0) {
    console.log('Usage: node import-history.js <path-to-result.json>');
    process.exit(1);
}

const filePath = args[0];
if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
}

importHistory(filePath);
