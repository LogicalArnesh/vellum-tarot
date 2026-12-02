/**
 * POST /api/interpret
 * Interprets already-drawn cards. Never chooses cards.
 * Returns structured JSON: narrative, conclusion, positivity, negativity, futureOutlook, advice.
 * Env: OPENAI_API_KEY or XAI_API_KEY
 */

const XAI_KEY = process.env.XAI_API_KEY || "";
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function scoreMood(draws) {
  // Heuristic from upright/reversed + keyword cues in meanings
  let pos = 0;
  let neg = 0;
  for (const d of draws || []) {
    const m = `${d.meaning || ""} ${d.cardName || ""}`.toLowerCase();
    if (d.reversed) {
      neg += 1.1;
      pos += 0.35;
    } else {
      pos += 1.0;
      neg += 0.25;
    }
    if (/\b(hope|joy|love|growth|peace|strength|success|harmony|new)\b/.test(m)) pos += 0.6;
    if (/\b(fear|loss|conflict|delay|pain|block|struggle|grief|burden)\b/.test(m)) neg += 0.6;
  }
  const total = pos + neg || 1;
  const positivity = Math.round((pos / total) * 100);
  const negativity = Math.max(0, 100 - positivity);
  return { positivity, negativity };
}

function fallbackStructured(body) {
  const draws = body.draws || [];
  const { positivity, negativity } = scoreMood(draws);
  const narrativeParts = [];
  narrativeParts.push(
    body.question
      ? `You asked about “${body.question}”. The cards that landed offer a mirror, not a verdict — here is how they speak together.`
      : "The cards that landed offer a mirror, not a verdict — here is how they speak together.",
  );
  for (const d of draws) {
    narrativeParts.push(
      `In the place of ${d.position}, ${d.cardName} arrives ${d.reversed ? "reversed" : "upright"}. ${d.meaning}`,
    );
  }
  narrativeParts.push(
    "Read as one thread: what feels warm, what feels tight, and what you can gently move this week.",
  );

  const conclusion =
    positivity >= 60
      ? "Overall the table leans encouraging. There is room to grow if you meet the moment with patience and one clear step."
      : positivity >= 40
        ? "The table is mixed — both support and friction show up. Progress comes from noticing the friction without letting it write the whole story."
        : "The table feels heavier, asking for honesty and rest more than force. Soften the pressure; small steady care still counts.";

  const futureOutlook =
    "Looking ahead, treat any ‘future’ seat as a tendency if nothing changes — not a locked script. Your next conversations and boundaries can shift the path.";

  const advice =
    "Pick the card that feels most alive. Write one honest sentence about it, then take one small action this week that matches its tone.";

  return {
    narrative: narrativeParts.join("\n\n"),
    conclusion,
    positivity,
    negativity,
    futureOutlook,
    advice,
    source: "fallback",
  };
}

function buildPrompt(body) {
  const draws = body.draws || [];
  return [
    `Question: ${String(body.question || "(none)").slice(0, 500)}`,
    `Spread: ${String(body.spreadName || "").slice(0, 80)}`,
    body.context
      ? `Ambient context (optional, soft only): mood=${body.context.mood || "n/a"}, place=${body.context.place || "n/a"}, weather=${body.context.weather || "n/a"}`
      : "",
    "Cards already drawn (do not invent or swap cards):",
    ...draws.map(
      (d, i) =>
        `${i + 1}. ${d.position}: ${d.cardName} (${d.reversed ? "reversed" : "upright"}) — ${String(d.meaning || "").slice(0, 280)}`,
    ),
    "",
    "Respond ONLY with valid JSON (no markdown fences) using this shape:",
    `{
  "narrative": "3-5 warm human paragraphs weaving the cards together in plain spoken language. Avoid robotic lists and corporate tone. Use may / suggests / consider. Never claim certainty or fate.",
  "conclusion": "2-4 plain sentences a friend might say — the simple takeaway in everyday words.",
  "positivity": 0-100 integer for encouraging / constructive energy in THIS spread only,
  "negativity": 0-100 integer for tension / caution energy (positivity + negativity should be near 100),
  "futureOutlook": "1 short paragraph on possible near-future tendencies if patterns continue, framed as possibilities not prophecy. Include one thing the asker can influence.",
  "advice": "One concrete, kind next step the asker can actually do."
}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const SYSTEM = `You are a warm, experienced tarot reader for Vellum — thoughtful, human, never theatrical.
You only interpret cards the user already drew. You never invent cards.
Write like a calm human friend who knows the cards, not like a marketing AI.
Avoid: "As an AI", "delve", "tapestry", "journey of self", stacked adjectives, fake certainty.
Prefer: may, suggests, it could be worth, one way to meet this.
Always keep a light ethical boundary: symbolic reflection only, not medical/legal/financial advice.
Return JSON only.`;

async function callXai(prompt) {
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_KEY}`,
    },
    body: JSON.stringify({
      model: "grok-2-latest",
      temperature: 0.65,
      max_tokens: 1200,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`xAI ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}

async function callOpenAi(prompt) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.65,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}

function parseStructured(raw, body) {
  const fb = fallbackStructured(body);
  if (!raw) return fb;
  try {
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const j = JSON.parse(cleaned);
    const pos = Math.min(100, Math.max(0, Math.round(Number(j.positivity) || fb.positivity)));
    let neg = Math.min(100, Math.max(0, Math.round(Number(j.negativity) || fb.negativity)));
    if (pos + neg === 0) {
      return { ...fb, narrative: j.narrative || fb.narrative };
    }
    // normalize
    const sum = pos + neg;
    return {
      narrative: String(j.narrative || fb.narrative).slice(0, 8000),
      conclusion: String(j.conclusion || fb.conclusion).slice(0, 2000),
      positivity: Math.round((pos / sum) * 100),
      negativity: Math.round((neg / sum) * 100),
      futureOutlook: String(j.futureOutlook || fb.futureOutlook).slice(0, 2000),
      advice: String(j.advice || fb.advice).slice(0, 1200),
      source: "model",
    };
  } catch {
    return {
      ...fb,
      narrative: raw.slice(0, 8000),
      source: "model-text",
    };
  }
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const draws = Array.isArray(body.draws) ? body.draws.slice(0, 12) : [];
    if (!draws.length) return res.status(400).json({ error: "Draw cards first." });

    const prompt = buildPrompt({ ...body, draws });
    let raw = "";
    let provider = "fallback";
    if (OPENAI_KEY) {
      try {
        raw = await callOpenAi(prompt);
        provider = "openai";
      } catch (e) {
        console.warn("OpenAI interpret failed", e.message);
      }
    }
    if (!raw && XAI_KEY) {
      try {
        raw = await callXai(prompt);
        provider = "xai";
      } catch (e) {
        console.warn("xAI interpret failed", e.message);
      }
    }

    const structured = parseStructured(raw, { ...body, draws });
    return res.status(200).json({
      ok: true,
      provider,
      interpretation: structured.narrative,
      ...structured,
    });
  } catch (e) {
    const body = typeof req.body === "string" ? {} : req.body || {};
    const fb = fallbackStructured(body);
    return res.status(200).json({ ok: true, provider: "fallback", interpretation: fb.narrative, ...fb });
  }
}
