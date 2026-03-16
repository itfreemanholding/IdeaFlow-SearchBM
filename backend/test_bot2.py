import asyncio
from telethon import TelegramClient
async def main():
    try:
        client = TelegramClient('bot_session', 12345, '0123456789abcdef0123456789abcdef')
        await client.start(bot_token='8623872099:AAGBGaHMlAEqpttaUsvW3Hg_t88JmXzXigw')
        print("Bot logged in successfully!")
        await client.disconnect()
    except Exception as e:
        print(f"Error: {e}")
asyncio.run(main())
