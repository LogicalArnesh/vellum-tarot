/**
 * POST /api/interpret — position-aware reading of already-drawn cards.
 * Never invents or swaps cards. Uses actual spread position names only.
 */

const XAI_KEY = process.env.XAI_API_KEY || "";
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function scoreMood(draws) {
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
    if (/\b(hope|joy|love|growth|peace|strength|success|harmony|new|ready)\b/.test(m)) pos += 0.6;
    if (/\b(fear|loss|conflict|delay|pain|block|struggle|grief|burden|stuck)\b/.test(m)) neg += 0.6;
  }
  const total = pos + neg || 1;
  const positivity = Math.round((pos / total) * 100);
  return { positivity, negativity: Math.max(0, 100 - positivity) };
}

function fallbackStructured(body) {
  const draws = body.draws || [];
  const { positivity, negativity } = scoreMood(draws);
  const spreadName = body.spreadName || "this spread";

  const cardNotes = draws.map((d) => {
    const orient = d.reversed ? "reversed" : "upright";
    return {
      position: d.position,
      cardName: d.cardName,
      reversed: !!d.reversed,
      note: `In the seat “${d.position}”, ${d.cardName} (${orient}) speaks to that role: ${d.meaning}`,
    };
  });

  const narrative = [
    body.question
      ? `You asked about “${body.question}” using the ${spreadName}. Here is how the cards land in their actual seats — not as a generic fortune, but as a mirror.`
      : `Using the ${spreadName}, here is how the cards land in their seats.`,
    ...cardNotes.map((c) => c.note),
    "Read them as one thread: what supports you, what pulls, and what stays in your hands this week.",
  ].join("\n\n");

  const conclusion =
    positivity >= 60
      ? "In simple words: the table leans encouraging. Meet it with one steady step rather than forcing the whole path at once."
      : positivity >= 40
        ? "In simple words: the table is mixed — both support and friction. Notice the friction without letting it write the whole story."
        : "In simple words: the table feels heavier. Soften the pressure; honest rest and one kind action still count.";

  return {
    narrative,
    conclusion,
    positivity,
    negativity,
    futureOutlook:
      "Any seat that looks forward is a tendency if nothing changes — not a locked outcome. What you choose next can still shift the path.",
    advice: "Pick the card that feels most alive. Write one honest sentence about it, then take one small action that matches its tone.",
    cardNotes,
    source: "fallback",
  };
}

function buildPrompt(body) {
  const draws = body.draws || [];
  return [
    `Question: ${String(body.question || "(none)").slice(0, 500)}`,
    `Spread name (use ONLY these position names — never Past/Present/Future unless they are listed): ${String(body.spreadName || "").slice(0, 80)}`,
    "Cards already drawn (do not invent or swap):",
    ...draws.map(
      (d, i) =>
        `${i + 1}. POSITION "${d.position}"${d.prompt ? ` — role: ${d.prompt}` : ""}: ${d.cardName} (${d.reversed ? "reversed" : "upright"}) — base meaning: ${String(d.meaning || "").slice(0, 280)}`,
    ),
    "",
    "Write JSON only (no markdown):",
    `{\n  "narrative": "3-5 warm human paragraphs. For EACH card, interpret it THROUGH its position role and the asker's question. Example: Six of Wands in Obstacle is about how seeking recognition may block growth — not generic victory. Never use Past/Present/Future wording unless those are the actual position names. Avoid AI clichés (tapestry, journey, delve).",
  "conclusion": "2-4 plain sentences a friend would say — the simple takeaway.",
  "positivity": 0-100,
  "negativity": 0-100,
  "futureOutlook": "Only if a position is about near future/path/outcome; otherwise a short note that paths depend on next steps. Possibilities, not prophecy.",
  "advice": "One concrete kind next step.",
  "cardNotes": [{"position":"...","cardName":"...","reversed":false,"note":"1-2 sentences: why THIS card in THIS seat for THIS question"}]
}`,
  ].join("\n");
}

const SYSTEM = `You are a careful human-voiced tarot reader for Vellum.
Interpret only the cards provided. Never invent cards.
Always bind meaning to the given POSITION name and its role.
Never leak Past/Present/Future language unless those are the actual positions.
Never claim to know another person's private thoughts or guarantee outcomes.
Use may / suggests / consider. JSON only.`;

async function callOpenAi(prompt) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.55,
      max_tokens: 1400,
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

async function callXai(prompt) {
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_KEY}`,
    },
    body: JSON.stringify({
      model: "grok-2-latest",
      temperature: 0.55,
      max_tokens: 1400,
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

function parseStructured(raw, body) {
  const fb = fallbackStructured(body);
  if (!raw) return fb;
  try {
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const j = JSON.parse(cleaned);
    const pos = Math.min(100, Math.max(0, Math.round(Number(j.positivity) || fb.positivity)));
    let neg = Math.min(100, Math.max(0, Math.round(Number(j.negativity) || fb.negativity)));
    const sum = pos + neg || 1;
    return {
      narrative: String(j.narrative || fb.narrative).slice(0, 10000),
      conclusion: String(j.conclusion || fb.conclusion).slice(0, 2000),
      positivity: Math.round((pos / sum) * 100),
      negativity: Math.round((neg / sum) * 100),
      futureOutlook: String(j.futureOutlook || fb.futureOutlook).slice(0, 2000),
      advice: String(j.advice || fb.advice).slice(0, 1200),
      cardNotes: Array.isArray(j.cardNotes) ? j.cardNotes.slice(0, 12) : fb.cardNotes,
      source: "model",
    };
  } catch {
    return { ...fb, narrative: raw.slice(0, 8000), source: "model-text" };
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
        console.warn("OpenAI interpret", e.message);
      }
    }
    if (!raw && XAI_KEY) {
      try {
        raw = await callXai(prompt);
        provider = "xai";
      } catch (e) {
        console.warn("xAI interpret", e.message);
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
