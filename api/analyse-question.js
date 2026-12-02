/**
 * POST /api/analyse-question
 * Detects category, intent, tone, people, timeframe, and suggests a spread.
 * Optional AI via XAI_API_KEY / OPENAI_API_KEY; otherwise rule-based.
 */

const XAI_KEY = process.env.XAI_API_KEY || "";
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function ruleAnalyse(question) {
  const q = String(question || "").toLowerCase().trim();
  let category = "personal growth";
  let intent = "explanation";
  let tone = "neutral";
  let timeframe = "unspecified";
  let people = [];
  let spreadId = "ppf";

  if (/\b(love|crush|dating|relationship|partner|boyfriend|girlfriend|husband|wife|romance|marriage)\b/.test(q)) {
    category = "love";
    spreadId = "heart";
  }
  if (/\b(friend|friendship)\b/.test(q)) category = "friendship";
  if (/\b(career|job|work|boss|interview|promotion|salary|office)\b/.test(q)) {
    category = "career";
    spreadId = "career";
  }
  if (/\b(studies|exam|school|college|university|study)\b/.test(q)) {
    category = "studies";
    spreadId = "career";
  }
  if (/\b(heal|move on|moving on|breakup|break-up|grief|loss|recover|let go)\b/.test(q)) {
    category = "healing";
    spreadId = "heal";
  }
  if (/\b(should i|what do i do|advice|next step)\b/.test(q)) intent = "advice";
  if (/\b(will|future|happen|outcome|possibility)\b/.test(q)) intent = "future possibilities";
  if (/\b(when|timing|how long)\b/.test(q)) intent = "timing";
  if (/\b(compatib|between us|fit with)\b/.test(q)) {
    intent = "compatibility";
    spreadId = "bond";
  }
  if (/\b(happy|hope|excited|grateful)\b/.test(q)) tone = "positive";
  if (/\b(worried|afraid|sad|angry|hurt|anxious)\b/.test(q)) tone = "negative";
  if (/\b(today|this week|soon|near)\b/.test(q)) timeframe = "near future";
  if (/\b(long[-\s]?term|years|forever|always)\b/.test(q)) timeframe = "long-term";
  if (/\b(or\b|versus|\bvs\b|choose between)\b/.test(q)) spreadId = "choice";
  if (/\b(text|argument|communicat|talk|silent|ghost)\b/.test(q)) spreadId = "voice";
  if (/\b(future (of|with)|will we|could we|happy relationship)\b/.test(q)) spreadId = "path";
  if (q.length > 180) spreadId = "celtic";

  const nameMatches = String(question || "").match(/\b([A-Z][a-z]{2,})\b/g) || [];
  people = [...new Set(nameMatches)].slice(0, 4);

  return {
    category,
    intent,
    tone,
    timeframe,
    people,
    complexity: q.includes("?") && (q.match(/\?/g) || []).length > 1 ? "multiple" : "simple",
    suggestedSpreadId: spreadId,
  };
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const question = String(body.question || "").slice(0, 500);
    const analysis = ruleAnalyse(question);

    // Optional: enrich with model later; rule path is always available.
    return res.status(200).json({ ok: true, analysis, source: "rules" });
  } catch (err) {
    console.error("analyse-question", err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Analysis failed",
    });
  }
}
