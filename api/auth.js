import { accessConfigured, cors, expectedToken, passwordMatches, requireAccess } from "./access.js";

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method === "GET") {
    if (!accessConfigured()) {
      return res.status(503).json({
        ok: false,
        configured: false,
        error: "Service unavailable.",
      });
    }
    const denied = requireAccess(req);
    if (denied) return res.status(denied.status).json({ ok: false, configured: true, ...denied.body });
    return res.status(200).json({ ok: true, configured: true });
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (!accessConfigured()) {
    return res.status(503).json({
      ok: false,
      configured: false,
      error: "Service unavailable.",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const password = body.password ?? body.pass ?? "";
    if (!passwordMatches(password)) {
      return res.status(401).json({ ok: false, error: "Invalid session code." });
    }
    const token = expectedToken();
    return res.status(200).json({ ok: true, token, message: "OK" });
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid request." });
  }
}
