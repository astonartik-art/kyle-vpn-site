# KYLE VPN Mini App — test setup

This is a test-only Mini App. The production bot and website `main` branch are not changed.

## Implemented in this stage
- `miniapp.html`: responsive Telegram Mini App shell.
- Telegram Web App `initData` signature verification and signed HttpOnly session.
- Vercel API proxy that authenticates the session before forwarding requests to the test bot.
- Read-only account overview (subscription state, balance, rank, referral count, wheel availability).
- Bonus transaction history.
- Wheel spins use the existing test-bot `perform_wheel_spin` transaction and server-selected prize. The browser only animates the result returned by the bot.

Purchases, trial activation, promo redemption, gifts, VPN configuration management, speed tests, and admin actions are not yet exposed in the Mini App. Do not claim those are available until their API routes are implemented and tested.

## Vercel Preview environment variables
Set these in the Vercel website project for **Preview** only:
- `TELEGRAM_BOT_TOKEN`: token of the test bot only.
- `SESSION_SECRET`: a long random secret, e.g. generated locally with `openssl rand -hex 32`.
- `RAILWAY_API_URL`: HTTPS public URL of the Railway test-bot service, without a route suffix.
- `RAILWAY_API_SECRET`: a long random internal API secret.

Redeploy the Preview after changing variables. Never put secrets in frontend code, GitHub, or chat.

## Railway test-bot service variables
Set these in the Railway service that runs the **test bot**:
- `MINIAPP_API_SECRET`: exactly the same secret value as Vercel `RAILWAY_API_SECRET`.
- `WEBAPP_URL`: the complete Vercel Preview URL ending in `/miniapp.html`.

The test bot now starts a private aiohttp API on `0.0.0.0:$PORT` alongside Telegram polling. In Railway, enable Public Networking / generate a domain for this same test service, then use its HTTPS domain as `RAILWAY_API_URL` in Vercel. Do not create a second service with a separate SQLite volume: the API must use the same test bot process and mounted database at `/app/data/kyle_vpn.db`.

## Telegram setup
In BotFather, select the **test bot** and set its Web App domain to the exact Vercel Preview hostname (domain only, no scheme or path). Do not change the production bot's domain or menu. Once `WEBAPP_URL` is set in Railway and the test service redeploys, its bot menu displays the Mini App launch button.

## Security model
- Browser sends Telegram `initData` only to the same-origin Vercel auth function.
- Vercel verifies the Telegram signature and issues a signed HttpOnly session.
- Vercel API routes validate that session and proxy requests server-to-server.
- Railway API requires `X-Kyle-Internal-Token`; the shared secret is never sent to the browser.
- Telegram user ID is taken from the verified session, not from client-supplied identity.
- Wheel prize selection, cooldown checks, debits, and credits remain in the bot's SQLite transaction.

Keep the test and production bot tokens, database volumes, and API secrets separate.
