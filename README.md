# QRForge
pip install -r requirements.txt
Запуск: uvicorn main:app (хост и порт задаёте при деплое; за прокси добавьте --proxy-headers).
Переменные: DATABASE_URL (строка подключения Postgres, например из Neon, обязательна), PUBLIC_URL=https://ваш-домен (обязательно перед печатью кодов), DB_PATH — файл SQLite на постоянном диске.
GOOGLE_CLIENT_ID — обязателен для входа (Sign in with Google), бесплатно: console.cloud.google.com → APIs & Services → Credentials → Create OAuth client ID (Web application). В Authorized JavaScript origins добавьте адрес сайта (для проверки локально ещё http://localhost:порт).

Telegram-вход (бесплатно): в Telegram напишите @BotFather → /newbot → задайте имя и username (на «bot») → получите токен.
Затем /setdomain → выберите бота → qrforge.zenro.ru.
Переменные: TELEGRAM_BOT_TOKEN (секрет!) и TELEGRAM_BOT_USERNAME (без @).
