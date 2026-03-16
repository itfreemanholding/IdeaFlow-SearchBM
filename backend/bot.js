require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const db = require('./db');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const bot = new TelegramBot(token, { polling: true });

const { analyzeMessage } = require('./botUtils');

bot.on('message', async (msg) => {
    // Process text or caption (for photos/videos)
    const rawText = msg.text || msg.caption;
    if (!rawText) return;

    const messageId = msg.message_id;
    const author = msg.from ? msg.from.username || msg.from.first_name : 'Unknown';
    
    // Telegram gives date in Unix seconds, Postgres expects Unix seconds (to_timestamp) or ISO.
    // Convert Unix timestamp to ISO string for consistency with bulk import DB format
    const dateAdded = new Date(msg.date * 1000).toISOString();

    console.log(`[Bot] Received message from ${author}: ${rawText.substring(0, 50)}...`);

    let mediaPath = null;
    
    // Check for media
    try {
        let fileId = null;
        let mimeType = '';

        if (msg.photo && msg.photo.length > 0) {
            // Get highest resolution photo (last in array)
            fileId = msg.photo[msg.photo.length - 1].file_id;
        } else if (msg.video) {
            fileId = msg.video.file_id;
            mimeType = msg.video.mime_type;
        } else if (msg.document) {
            fileId = msg.document.file_id;
            mimeType = msg.document.mime_type || '';
        }

        if (fileId) {
            console.log(`[Bot] Media found for message ${messageId}. Downloading...`);
            const fileLink = await bot.getFileLink(fileId);
            const extension = path.extname(new URL(fileLink).pathname) || (mimeType.includes('video') ? '.mp4' : '.jpg');
            const fileName = `live_import_${messageId}_${Date.now()}${extension}`;
            const filePath = path.join(uploadsDir, fileName);

            // Download and save file locally
            const response = await axios({
                url: fileLink,
                method: 'GET',
                responseType: 'stream'
            });

            const writer = fs.createWriteStream(filePath);
            response.data.pipe(writer);

            await new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
            });

            mediaPath = `/uploads/${fileName}`;
            console.log(`[Bot] Media downloaded successfully: ${mediaPath}`);
        }
    } catch (mediaErr) {
        console.error(`[Bot] Error downloading media for message ${messageId}:`, mediaErr);
        // Continue processing even if media fails
    }

    const { category, text: parsedText } = await analyzeMessage(rawText);

    try {
        const result = await db.query(
            `INSERT INTO business_ideas (message_id, text, category, author, date_added, media_path) 
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (message_id) DO NOTHING`,
            [messageId, parsedText, category, author, dateAdded, mediaPath]
        );

        if (result.rowCount > 0) {
            console.log(`[Bot] Saved new idea (${category}) from ${author} to database`);
        } else {
            console.log(`[Bot] Skipped duplicate message ${messageId} from ${author}`);
        }
    } catch (err) {
        console.error('[Bot] Error saving message to database:', err);
    }
});

console.log('Telegram Bot is running and listening for messages...');

module.exports = bot;
