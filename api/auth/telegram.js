const crypto = require("node:crypto");

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const sessionSecret = process.env.SESSION_SECRET;
  if (!botToken || !sessionSecret) {
    return res.status(503).json({ error: "Сервер авторизации ещё не настроен." });
  }

  try {
    const data = req.body || {};
    const hash = data.hash;
    if (!hash || typeof hash !== "string") return res.status(400).json({ error: "Некорректные данные Telegram." });

    const fields = Object.keys(data).filter((key) => key !== "hash").sort();
    const checkString = fields.map((key) => key + "=" + data[key]).join("\n");
    const secretKey = crypto.createHash("sha256").update(botToken).digest();
    const expected = crypto.createHmac("sha256", secretKey).update(checkString).digest("hex");
    if (!safeEqual(expected, hash)) return res.status(401).json({ error: "Подпись Telegram не прошла проверку." });

    const authDate = Number(data.auth_date);
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(authDate) || authDate > now + 60 || now - authDate > 86400) {
      return res.status(401).json({ error: "Срок действия авторизации истёк. Войди ещё раз." });
    }
    if (!data.id) return res.status(400).json({ error: "Telegram не передал ID пользователя." });

    const sessionPayload = Buffer.from(JSON.stringify({
      id: String(data.id),
      first_name: String(data.first_name || "").slice(0, 64),
      username: String(data.username || "").slice(0, 64),
      auth_date: authDate,
      exp: now + 7 * 86400
    })).toString("base64url");
    const signature = crypto.createHmac("sha256", sessionSecret).update(sessionPayload).digest("base64url");
    const cookie = sessionPayload + "." + signature;
    res.setHeader("Set-Cookie", "kyle_session=" + cookie + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800");
    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(400).json({ error: "Не удалось проверить данные Telegram." });
  }
};
