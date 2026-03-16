import asyncio
from telethon import TelegramClient

async def main():
    # Trying to see if telethon works without api_id
    try:
        client = TelegramClient('bot_session', None, None)
    except Exception as e:
        print(f"Error: {e}")

asyncio.run(main())
