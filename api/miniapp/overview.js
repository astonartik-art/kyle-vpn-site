const { proxyToBot } = require("../../lib/miniapp-proxy");
module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  return proxyToBot(req, res, "/miniapp/overview", "GET");
};
