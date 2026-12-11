const crypto = require("node:crypto");

function timingSafeEqualHex(a, b) {
  if (!/^[a-f0-9]{64}$/i.test(String(a)) || !/^[a-f0-9]{64}$/i.test(String(b))) return false;
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const sessionSecret = process.env.SESSION_SECRET;
  if (!botToken || !sessionSecret) {
    return res.status(503).json({ error: "Mini App auth is not configured on the server." });
  }

  try {
    const raw = req.body && req.body.initData;
    if (typeof raw !== "string" || raw.length < 20 || raw.length > 8192) {
      return res.status(400).json({ error: "Telegram initData is missing or invalid." });
    }

    const params = new URLSearchParams(raw);
    const entries = [...params.entries()];
    if (params.getAll("hash").length !== 1 || params.getAll("auth_date").length !== 1 || params.getAll("user").length !== 1) {
      return res.status(400).json({ error: "Telegram authorization payload is incomplete." });
    }
    const hash = params.get("hash");
    const dataCheckString = entries
      .filter(([key]) => key !== "hash")
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => key + "=" + value)
      .join("\n");

    // Telegram Mini Apps signature: HMAC_SHA256(WebAppData, bot_token), then HMAC(data_check_string).
    const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
    const expectedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
    if (!timingSafeEqualHex(expectedHash, hash)) {
      return res.status(401).json({ error: "Telegram signature verification failed." });
    }

    const now = Math.floor(Date.now() / 1000);
    const authDate = Number(params.get("auth_date"));
    if (!Number.isSafeInteger(authDate) || authDate > now + 30 || now - authDate > 3600) {
      return res.status(401).json({ error: "Telegram login data expired. Reopen the Mini App." });
    }

    const user = JSON.parse(params.get("user"));
    if (!user || !Number.isSafeInteger(Number(user.id)) || Number(user.id) <= 0) {
      return res.status(400).json({ error: "Telegram user identity is invalid." });
    }

    const payload = Buffer.from(JSON.stringify({
      id: String(user.id),
      first_name: String(user.first_name || "").slice(0, 64),
      username: String(user.username || "").slice(0, 64),
      auth_date: authDate,
      exp: now + 12 * 60 * 60
    })).toString("base64url");
    const signature = crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");
    const cookie = payload + "." + signature;
    res.setHeader("Set-Cookie", "kyle_session=" + cookie + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200");
    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(400).json({ error: "Could not validate Telegram Mini App data." });
  }
};
