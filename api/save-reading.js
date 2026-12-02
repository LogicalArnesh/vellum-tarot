/**
 * POST /api/save-reading — persist reading for share links
 * GET /api/save-reading?token= — fetch shared reading
 */
import { saveReading, getReadingByShare, dbConfigured } from "./db.js";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    if (req.method === "GET") {
      const token = String(req.query?.token || "").trim();
      if (!token) return res.status(400).json({ error: "Missing token" });
      if (!dbConfigured()) return res.status(503).json({ error: "Database not configured" });
      const reading = await getReadingByShare(token);
      if (!reading) return res.status(404).json({ error: "Reading not found" });
      return res.status(200).json({ ok: true, reading });
    }

    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    if (!dbConfigured()) {
      return res.status(200).json({ ok: false, configured: false, message: "Database not configured" });
    }
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const result = await saveReading(body);
    return res.status(200).json({
      ok: true,
      id: result.id,
      shareToken: result.shareToken,
      sharePath: `/share.html?t=${result.shareToken}`,
    });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e).slice(0, 200) });
  }
}
