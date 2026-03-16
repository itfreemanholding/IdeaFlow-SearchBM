import os
import asyncio
from telethon import TelegramClient

api_id = 6
api_hash = 'eb06d4abfb49dc3eeb1aeb98ae0f581e'
bot_token = '8623872099:AAGBGaHMlAEqpttaUsvW3Hg_t88JmXzXigw'

async def get_chat_id():
    client = TelegramClient('bot_session_id', api_id, api_hash)
    await client.start(bot_token=bot_token)
    print("Listening for a message in the group to capture the Chat ID...")
    
    # We can use events to catch the next message
    from telethon import events
    
    chat_id = None
    
    @client.on(events.NewMessage)
    async def handler(event):
        nonlocal chat_id
        chat_id = event.chat_id
        print(f"Captured Chat ID: {chat_id}")
        await client.disconnect()

    await client.run_until_disconnected()

if __name__ == '__main__':
    asyncio.run(get_chat_id())
