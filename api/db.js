/**
 * Turso / libSQL HTTP helpers (no npm package).
 * Env: TURSO_DATABASE_URL, TURSO_AUTH_TOKEN
 * Never commit tokens.
 */

const DB_URL = (process.env.TURSO_DATABASE_URL || "")
  .replace(/^libsql:\/\//, "https://")
  .replace(/\/$/, "");
const TOKEN = process.env.TURSO_AUTH_TOKEN || "";

export function dbConfigured() {
  return Boolean(DB_URL && TOKEN);
}

async function execute(statements) {
  if (!dbConfigured()) throw new Error("Database not configured");
  const res = await fetch(`${DB_URL}/v2/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: statements.map((s) =>
        typeof s === "string"
          ? { type: "execute", stmt: { sql: s } }
          : { type: "execute", stmt: s },
      ),
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Turso ${res.status}: ${t.slice(0, 200)}`);
  }
  return res.json();
}

export async function ensureSchema() {
  await execute([
    `CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT UNIQUE,
      first_seen TEXT NOT NULL,
      last_seen TEXT NOT NULL,
      visits INTEGER DEFAULT 1,
      country TEXT,
      city TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS readings (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      question TEXT,
      spread_name TEXT,
      draws_json TEXT,
      interpretation TEXT,
      conclusion TEXT,
      positivity REAL,
      negativity REAL,
      future_outlook TEXT,
      advice TEXT,
      charts_json TEXT,
      context_json TEXT,
      share_token TEXT UNIQUE
    )`,
    `CREATE TABLE IF NOT EXISTS site_stats (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0
    )`,
  ]);
  // seed total_visits if missing
  try {
    await execute([
      {
        sql: `INSERT OR IGNORE INTO site_stats (key, value) VALUES ('total_visits', 0)`,
      },
      {
        sql: `INSERT OR IGNORE INTO site_stats (key, value) VALUES ('total_readings', 0)`,
      },
    ]);
  } catch {
    /* ignore */
  }
}

export async function recordVisit(sessionId, meta = {}) {
  await ensureSchema();
  const now = new Date().toISOString();
  const sid = String(sessionId || "").slice(0, 64) || `anon-${Date.now()}`;
  await execute([
    {
      sql: `INSERT INTO visitors (session_id, first_seen, last_seen, visits, country, city)
            VALUES (?, ?, ?, 1, ?, ?)
            ON CONFLICT(session_id) DO UPDATE SET
              last_seen = excluded.last_seen,
              visits = visitors.visits + 1,
              country = COALESCE(excluded.country, visitors.country),
              city = COALESCE(excluded.city, visitors.city)`,
      args: [
        { type: "text", value: sid },
        { type: "text", value: now },
        { type: "text", value: now },
        { type: "text", value: String(meta.country || "").slice(0, 80) },
        { type: "text", value: String(meta.city || "").slice(0, 80) },
      ],
    },
    {
      sql: `UPDATE site_stats SET value = value + 1 WHERE key = 'total_visits'`,
    },
  ]);
  const stats = await getStats();
  return stats;
}

export async function getStats() {
  if (!dbConfigured()) return { totalVisits: 0, totalReadings: 0, configured: false };
  try {
    await ensureSchema();
    const data = await execute([`SELECT key, value FROM site_stats`]);
    const rows =
      data?.results?.[0]?.response?.result?.rows ||
      data?.results?.[0]?.result?.rows ||
      [];
    const map = {};
    for (const row of rows) {
      // Turso v2 rows are arrays of {type,value} or plain
      if (Array.isArray(row)) {
        const k = row[0]?.value ?? row[0];
        const v = Number(row[1]?.value ?? row[1] ?? 0);
        map[k] = v;
      }
    }
    return {
      totalVisits: map.total_visits || 0,
      totalReadings: map.total_readings || 0,
      configured: true,
    };
  } catch (e) {
    return { totalVisits: 0, totalReadings: 0, configured: false, error: String(e.message || e) };
  }
}

export async function saveReading(reading) {
  await ensureSchema();
  const id = reading.id || `rd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const shareToken =
    reading.shareToken ||
    Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const now = new Date().toISOString();
  await execute([
    {
      sql: `INSERT INTO readings (
        id, created_at, question, spread_name, draws_json, interpretation,
        conclusion, positivity, negativity, future_outlook, advice, charts_json, context_json, share_token
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        interpretation = excluded.interpretation,
        conclusion = excluded.conclusion,
        positivity = excluded.positivity,
        negativity = excluded.negativity,
        future_outlook = excluded.future_outlook`,
      args: [
        { type: "text", value: id },
        { type: "text", value: now },
        { type: "text", value: String(reading.question || "").slice(0, 800) },
        { type: "text", value: String(reading.spreadName || "").slice(0, 120) },
        { type: "text", value: JSON.stringify(reading.draws || []).slice(0, 50000) },
        { type: "text", value: String(reading.interpretation || "").slice(0, 12000) },
        { type: "text", value: String(reading.conclusion || "").slice(0, 4000) },
        { type: "float", value: Number(reading.positivity) || 0 },
        { type: "float", value: Number(reading.negativity) || 0 },
        { type: "text", value: String(reading.futureOutlook || "").slice(0, 4000) },
        { type: "text", value: String(reading.advice || "").slice(0, 2000) },
        { type: "text", value: JSON.stringify(reading.charts || {}).slice(0, 8000) },
        { type: "text", value: JSON.stringify(reading.context || {}).slice(0, 4000) },
        { type: "text", value: shareToken },
      ],
    },
    { sql: `UPDATE site_stats SET value = value + 1 WHERE key = 'total_readings'` },
  ]);
  return { id, shareToken };
}

export async function getReadingByShare(token) {
  await ensureSchema();
  const data = await execute([
    {
      sql: `SELECT id, created_at, question, spread_name, draws_json, interpretation,
            conclusion, positivity, negativity, future_outlook, advice, charts_json, context_json, share_token
            FROM readings WHERE share_token = ? LIMIT 1`,
      args: [{ type: "text", value: String(token).slice(0, 40) }],
    },
  ]);
  const rows =
    data?.results?.[0]?.response?.result?.rows ||
    data?.results?.[0]?.result?.rows ||
    [];
  if (!rows.length) return null;
  const r = rows[0];
  const cell = (i) => (Array.isArray(r) ? r[i]?.value ?? r[i] : r[i]);
  return {
    id: cell(0),
    createdAt: cell(1),
    question: cell(2),
    spreadName: cell(3),
    draws: JSON.parse(cell(4) || "[]"),
    interpretation: cell(5),
    conclusion: cell(6),
    positivity: Number(cell(7) || 0),
    negativity: Number(cell(8) || 0),
    futureOutlook: cell(9),
    advice: cell(10),
    charts: JSON.parse(cell(11) || "{}"),
    context: JSON.parse(cell(12) || "{}"),
    shareToken: cell(13),
  };
}
