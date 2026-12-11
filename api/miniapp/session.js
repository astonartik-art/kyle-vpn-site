const crypto = require("node:crypto");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const secret = process.env.SESSION_SECRET;
  if (!secret) return res.status(503).json({ error: "Mini App auth is not configured." });

  const cookies = Object.fromEntries((req.headers.cookie || "").split(";").map((part) => {
    const i = part.indexOf("=");
    return i < 0 ? ["", ""] : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }));
  const token = cookies.kyle_session || "";
  const dot = token.lastIndexOf(".");
  if (dot < 1) return res.status(401).json({ authenticated: false });

  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ authenticated: false });
  }

  try {
    const user = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!user.exp || user.exp < Math.floor(Date.now() / 1000)) {
      res.setHeader("Set-Cookie", "kyle_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
      return res.status(401).json({ authenticated: false });
    }
    return res.status(200).json({ authenticated: true, user: {
      id: user.id, first_name: user.first_name, username: user.username
    }});
  } catch {
    return res.status(401).json({ authenticated: false });
  }
};
