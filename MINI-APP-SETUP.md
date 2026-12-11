# KYLE VPN Mini App — test setup

This branch contains the first Mini App shell and Telegram Web App authentication endpoints. It is intentionally separate from the production bot.

## What is included
- `miniapp.html`: responsive Telegram Mini App interface (dark navy / electric blue).
- `api/miniapp/auth.js`: verifies Telegram Web App `initData` using the test bot token, rejects stale payloads, and issues a signed HttpOnly session cookie.
- `api/miniapp/session.js`: validates that session and returns the verified Telegram identity.
- The interface contains the planned sections: dashboard, subscription, tariffs, bonus balance, profile/ranks, wheel, referrals, and VPN connection.

## Important status
The interface is a first-stage shell. Subscription records, bonus transactions, referrals, payments, VPN credentials, wheel spins, and admin actions are **not yet connected** to the test bot database. Purchase and spin actions are intentionally disabled; no money or bonuses can be spent from this shell.

## Vercel preview configuration
Configure these variables for the Preview environment of the website project:
- `TELEGRAM_BOT_TOKEN`: token of the **test bot only**, never the production bot token.
- `SESSION_SECRET`: a long random secret (for example, generate locally with `openssl rand -hex 32`).

Redeploy the preview after adding variables. Do not put either secret in frontend code or GitHub.

## Telegram setup
In BotFather, select the **test bot** and set its Mini App domain to the exact Vercel preview hostname. Use the preview URL for `miniapp.html` as the Web App URL in the test bot's menu button / Mini App configuration. Do not change the production bot's domain or menu.

## Next engineering step
Create a private authenticated backend bridge to the existing test bot database. The bot currently runs polling and stores SQLite at `/app/data/kyle_vpn.db` on a Railway volume. Do not expose the SQLite file or bot token to the browser. The bridge must share the correct test environment/database and use server-side transactions for all balance changes, payments, referral rewards, and wheel outcomes. Confirm the Railway service/volume topology before choosing whether to colocate API routes in the bot process or deploy a separate service.
