import { cors as accessCors, requireAccess } from "./access.js";
import { saveReading, dbConfigured } from "./db.js";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Oraclys-Token");
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  const denied = requireAccess(req);
  if (denied) return res.status(denied.status).json(denied.body);
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    if (!dbConfigured()) return res.status(200).json({ ok: false, error: "Database not configured" });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const result = await saveReading(body);
    return res.status(200).json({ ok: true, ...result });
  } catch (e) {
    return res.status(200).json({ ok: false, error: String(e.message || e).slice(0, 160) });
  }
}
