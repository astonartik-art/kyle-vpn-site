# Telegram login setup for the KYLE VPN cabinet

The cabinet now has a Telegram Login Widget flow and server-side signature verification. Subscription data is deliberately not exposed yet; connecting it requires a private backend integration with the existing bot database.

## 1. Configure the Telegram domain

In Telegram, open **@BotFather**:
1. Send `/setdomain`.
2. Select the bot **@KylesVPNBot**.
3. Set the domain to `kyle-vpn-site.vercel.app` (domain only, no protocol or path).

## 2. Add Vercel environment variables

In the Vercel project for this website, open **Settings → Environment Variables** and add:

- `TELEGRAM_BOT_TOKEN` — the bot token from BotFather. Keep it only in Vercel; never put it in HTML, GitHub, or a chat.
- `SESSION_SECRET` — a long random secret. Generate one locally with `openssl rand -hex 32`.

Enable the variables for Production (and Preview if desired), then redeploy the site so the functions receive them.

## 3. What is implemented

- `POST /api/auth/telegram` verifies Telegram's HMAC signature and rejects stale login payloads.
- A signed, HttpOnly, Secure, SameSite=Lax cookie maintains the session.
- `GET /api/auth/session` returns the authenticated Telegram identity.
- `POST /api/auth/logout` clears the session cookie.

## 4. What is not connected yet

The account API does not read subscription records or VPN credentials. Do not add a public database URL or expose the SQLite file. The next backend step must authenticate the session and query the existing subscription store through a private server-side connection, without exposing bot tokens or client configuration to unauthenticated users.
