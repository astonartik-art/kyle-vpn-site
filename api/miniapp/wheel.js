const { proxyToBot } = require("../../lib/miniapp-proxy");
module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const spinType = req.body && req.body.spin_type;
  if (!["free", "paid"].includes(spinType)) {
    return res.status(400).json({ error: "Выбери тип вращения." });
  }
  return proxyToBot(req, res, "/miniapp/wheel/spin", "POST", { spin_type: spinType });
};
