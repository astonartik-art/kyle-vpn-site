const crypto = require("node:crypto");

function getSessionUser(req) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const cookies = Object.fromEntries((req.headers.cookie || "").split(";").map((part) => {
    const i = part.indexOf("=");
    return i < 0 ? ["", ""] : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }));
  const token = cookies.kyle_session || "";
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const user = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!user.id || !user.exp || user.exp < Math.floor(Date.now() / 1000)) return null;
    return { id: String(user.id), first_name: user.first_name || "", username: user.username || "" };
  } catch {
    return null;
  }
}

async function proxyToBot(req, res, path, method = "GET", body = null) {
  res.setHeader("Cache-Control", "no-store");
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Сессия истекла. Открой Mini App заново." });

  const base = process.env.RAILWAY_API_URL;
  const secret = process.env.RAILWAY_API_SECRET;
  if (!base || !secret) {
    return res.status(503).json({ error: "Backend тестового бота ещё не подключён." });
  }

  let target;
  try {
    target = new URL(path, base.endsWith("/") ? base : base + "/");
    if (target.protocol !== "https:") throw new Error("HTTPS required");
  } catch {
    return res.status(503).json({ error: "Некорректный адрес backend." });
  }

  if (method === "GET") target.searchParams.set("tg_id", user.id);
  else if (body && typeof body === "object") body = { ...body, tg_id: user.id };

  try {
    const response = await fetch(target.toString(), {
      method,
      headers: {
        "X-Kyle-Internal-Token": secret,
        ...(method !== "GET" ? { "Content-Type": "application/json" } : {})
      },
      ...(method !== "GET" ? { body: JSON.stringify(body || {}) } : {}),
      cache: "no-store"
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { error: "Backend вернул некорректный ответ." }; }
    return res.status(response.status).json(data);
  } catch {
    return res.status(502).json({ error: "Не удалось связаться с сервером тестового бота." });
  }
}

module.exports = { getSessionUser, proxyToBot };
