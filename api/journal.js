import { dbConfigured, ensureSchema } from "./db.js";

async function run(statements) {
  const DB_URL = (process.env.TURSO_DATABASE_URL || "").replace(/^libsql:\/\//, "https://").replace(/\/$/, "");
  const TOKEN = process.env.TURSO_AUTH_TOKEN || "";
  if (!DB_URL || !TOKEN) throw new Error("Database not configured");
  const res = await fetch(`${DB_URL}/v2/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      requests: statements.map((s) =>
        typeof s === "string" ? { type: "execute", stmt: { sql: s } } : { type: "execute", stmt: s },
      ),
    }),
  });
  if (!res.ok) throw new Error(`Turso ${res.status}`);
  return res.json();
}

async function ensureJournal() {
  await ensureSchema();
  await run([
    `CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      kind TEXT NOT NULL DEFAULT 'tarot',
      title TEXT,
      question TEXT,
      payload_json TEXT NOT NULL,
      notes TEXT,
      favourite INTEGER DEFAULT 0,
      tags TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_journal_session ON journal_entries(session_id)`,
  ]);
}

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function id() {
  return "j_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function safeJson(s) {
  try { return JSON.parse(s || "{}"); } catch { return {}; }
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    if (!dbConfigured()) return res.status(200).json({ ok: false, error: "Database not configured", items: [] });
    await ensureJournal();
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const sessionId = String(body.sessionId || "").slice(0, 64);
    const action = String(body.action || "list");
    if (!sessionId) return res.status(400).json({ error: "sessionId required" });

    if (action === "list") {
      const data = await run([{
        sql: `SELECT id, created_at, kind, title, question, payload_json, notes, favourite, tags FROM journal_entries WHERE session_id = ? ORDER BY created_at DESC LIMIT 100`,
        args: [{ type: "text", value: sessionId }],
      }]);
      const rows = data?.results?.[0]?.response?.result?.rows || [];
      const cell = (r, i) => (Array.isArray(r) ? r[i]?.value ?? r[i] : r[i]);
      const items = rows.map((r) => ({
        id: cell(r, 0), createdAt: cell(r, 1), kind: cell(r, 2), title: cell(r, 3),
        question: cell(r, 4), payload: safeJson(cell(r, 5)), notes: cell(r, 6) || "",
        favourite: Number(cell(r, 7) || 0) === 1, tags: cell(r, 8) || "",
      }));
      return res.status(200).json({ ok: true, items });
    }

    if (action === "save") {
      const entryId = body.id || id();
      const now = new Date().toISOString();
      await run([{
        sql: `INSERT INTO journal_entries (id, session_id, created_at, updated_at, kind, title, question, payload_json, notes, favourite, tags)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at, title=excluded.title, question=excluded.question,
                payload_json=excluded.payload_json, notes=excluded.notes, favourite=excluded.favourite, tags=excluded.tags`,
        args: [
          { type: "text", value: entryId },
          { type: "text", value: sessionId },
          { type: "text", value: body.createdAt || now },
          { type: "text", value: now },
          { type: "text", value: String(body.kind || "tarot").slice(0, 32) },
          { type: "text", value: String(body.title || "").slice(0, 200) },
          { type: "text", value: String(body.question || "").slice(0, 500) },
          { type: "text", value: JSON.stringify(body.payload || {}) },
          { type: "text", value: String(body.notes || "").slice(0, 4000) },
          { type: "integer", value: body.favourite ? 1 : 0 },
          { type: "text", value: String(body.tags || "").slice(0, 200) },
        ],
      }]);
      return res.status(200).json({ ok: true, id: entryId });
    }

    if (action === "delete") {
      await run([{ sql: `DELETE FROM journal_entries WHERE id = ? AND session_id = ?`, args: [{ type: "text", value: String(body.id || "") }, { type: "text", value: sessionId }] }]);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: "Unknown action" });
  } catch (e) {
    return res.status(200).json({ ok: false, error: String(e.message || e).slice(0, 200), items: [] });
  }
}
