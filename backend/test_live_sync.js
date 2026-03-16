require('dotenv').config();
const axios = require('axios');

async function test() {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = -1002287860166; 

    console.log("Sending text...");
    try {
        await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, {
            chat_id: chatId,
            text: "This is a LIVE SYNC test message!"
        });
        console.log("Text sent successfully.");
    } catch(e) { console.error("Text failed", e.response?.data || e.message); }

    console.log("Sending photo...");
    try {
        await axios.post(`https://api.telegram.org/bot${token}/sendPhoto`, {
            chat_id: chatId,
            photo: "https://raw.githubusercontent.com/telegramdesktop/tdesktop/dev/Telegram/Resources/art/bg.png",
            caption: "And this is a LIVE SYNC test photo!"
        });
        console.log("Photo sent successfully.");
    } catch(e) { console.error("Photo failed", e.response?.data || e.message); }
}

test();
