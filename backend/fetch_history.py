import os
import re
import asyncio
from telethon import TelegramClient
import psycopg2
from dotenv import load_dotenv

load_dotenv()

# We will use the Bot Token directly to authenticate, but Telethon still requires an API ID/Hash for the underlying MTProto connection.
# We can use the official Telegram Android app credentials for this purpose since we are logging in as a bot.
api_id = 6
api_hash = 'eb06d4abfb49dc3eeb1aeb98ae0f581e'
bot_token = os.getenv('TELEGRAM_BOT_TOKEN')

group_name = 'Поиск Бизнес-Модели, Business Models, New Business Ideas'

# Database credentials
DB_NAME = os.getenv('DB_DATABASE', 'business_ideas')

def classify_message(text):
    if not text:
        return 'Thoughts'
    text_lower = text.lower()
    url_regex = re.compile(r'(https?://[^\s]+)')
    
    if url_regex.search(text):
        return 'Links'
    elif any(keyword in text_lower for keyword in ['бизнес', 'business', 'модель', 'idea', 'идея']):
        return 'Business Ideas'
    return 'Thoughts'

async def main():
    print("Connecting to database...")
    conn = psycopg2.connect(f"dbname={DB_NAME}")
    cur = conn.cursor()
    
    print("Connecting to Telegram as Bot...")
    client = TelegramClient('bot_session', api_id, api_hash)
    await client.start(bot_token=bot_token)
    
    print(f"Connected as Bot! Fetching history for group...")
    
    try:
        imported = 0
        skipped = 0
        
        # We need the chat ID to fetch messages. If the bot is in the chat, it can find it.
        target_entity = None
        async for dialog in client.iter_dialogs():
            if dialog.name == group_name or dialog.name == 'Поиск БМ':
                target_entity = dialog.entity
                print(f"Found target group: {dialog.name}")
                break
        
        if not target_entity:
            print(f"Could not find group '{group_name}'. Make sure the bot is an admin or member of the group.")
            return

        print("Fetching historical messages...")
        async for message in client.iter_messages(target_entity, reverse=True): # reverse=True to get oldest first
            if not message.text:
                continue
                
            text = message.text
            msg_id = message.id
            date_added = message.date
            
            author = "Unknown"
            if message.sender:
                if hasattr(message.sender, 'username') and message.sender.username:
                    author = message.sender.username
                elif hasattr(message.sender, 'first_name'):
                    author = message.sender.first_name
                    if getattr(message.sender, 'last_name', None):
                        author += f" {message.sender.last_name}"
            
            category = classify_message(text)
            
            try:
                cur.execute(
                    """
                    INSERT INTO business_ideas (message_id, text, category, author, date_added)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (message_id) DO NOTHING
                    """,
                    (msg_id, text, category, author, date_added)
                )
                if cur.rowcount > 0:
                    imported += 1
                else:
                    skipped += 1
            except Exception as e:
                print(f"Error inserting message ID {msg_id}: {e}")
                
        conn.commit()
        print(f"\\nImport complete! Inserted {imported} new messages. Skipped {skipped} duplicates.")
        
    finally:
        cur.close()
        conn.close()
        await client.disconnect()

if __name__ == '__main__':
    asyncio.run(main())
