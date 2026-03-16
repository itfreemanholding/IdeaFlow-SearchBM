import requests
import os
from dotenv import load_dotenv

load_dotenv()
token = os.getenv('TELEGRAM_BOT_TOKEN')
chat_id = "-1002287860166" # The Telegram Group Chat ID we found earlier

# Send a text message
url = f"https://api.telegram.org/bot{token}/sendMessage"
res = requests.post(url, json={"chat_id": chat_id, "text": "This is a live sync test message from Python!"})
print("Text push status:", res.status_code)

# Send a photo with caption
photo_url = "https://raw.githubusercontent.com/telegramdesktop/tdesktop/dev/Telegram/Resources/art/bg.png"
url_photo = f"https://api.telegram.org/bot{token}/sendPhoto"
res_photo = requests.post(url_photo, json={"chat_id": chat_id, "photo": photo_url, "caption": "Awesome test background photo!"})
print("Photo push status:", res_photo.status_code)
