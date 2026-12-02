/**
 * POST /api/visit — record visitor; GET — stats
 */
import { recordVisit, getStats, dbConfigured } from "./db.js";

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
      const stats = await getStats();
      return res.status(200).json({ ...stats, ok: true });
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    if (!dbConfigured()) {
      return res.status(200).json({ ok: true, configured: false, totalVisits: 0, totalReadings: 0 });
    }
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const stats = await recordVisit(body.sessionId, {
      country: body.country,
      city: body.city,
    });
    return res.status(200).json({ ok: true, ...stats });
  } catch (e) {
    return res.status(200).json({
      ok: false,
      configured: dbConfigured(),
      totalVisits: 0,
      totalReadings: 0,
      error: String(e.message || e).slice(0, 120),
    });
  }
}
