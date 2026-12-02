/**
 * POST /api/interpret
 * Interprets already-drawn cards. Never chooses cards.
 * Set XAI_API_KEY or OPENAI_API_KEY in the host environment.
 */

const XAI_KEY = process.env.XAI_API_KEY || "";
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function fallbackInterpretation(body) {
  const draws = body.draws || [];
  const lines = [];
  lines.push(
    body.question
      ? `You asked: “${body.question}”. Here is a structured reflection on the cards that landed.`
      : "Here is a structured reflection on the cards that landed.",
  );
  for (const d of draws) {
    lines.push(
      `${d.position}: ${d.cardName} (${d.reversed ? "reversed" : "upright"}). ${d.meaning}`,
    );
  }
  lines.push(
    "Possible paths depend on what you do next. Treat any future-leaning position as a tendency, not a fixed outcome.",
  );
  lines.push(
    "Personal next steps: notice which card feels most alive, write one sentence about it, and choose one small action that matches its tone.",
  );
  lines.push("This is symbolic guidance only — not medical, legal, or financial advice.");
  return lines.join("\n\n");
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
      temperature: 0.6,
      max_tokens: 900,
      messages: [
        {
          role: "system",
          content:
            "You are a careful tarot reflection assistant for Vellum. Interpret only the cards already drawn. Never invent cards or claim to know another person’s private thoughts. Use plain language, may/suggests/consider, not fate. End with practical next steps the asker can control and a short disclaimer.",
        },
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
      temperature: 0.6,
      max_tokens: 900,
      messages: [
        {
          role: "system",
          content:
            "You are a careful tarot reflection assistant for Vellum. Interpret only the cards already drawn. Never invent cards or claim to know another person’s private thoughts. Use plain language, may/suggests/consider, not fate. End with practical next steps the asker can control and a short disclaimer.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const draws = Array.isArray(body.draws) ? body.draws.slice(0, 12) : [];
    if (!draws.length) {
      return res.status(400).json({ error: "Draw cards first." });
    }

    const prompt = [
      `Question: ${String(body.question || "(none)").slice(0, 500)}`,
      `Spread: ${String(body.spreadName || "").slice(0, 80)}`,
      "Cards (already drawn — do not change them):",
      ...draws.map(
        (d, i) =>
          `${i + 1}. ${d.position}: ${d.cardName} (${d.reversed ? "reversed" : "upright"}) — ${String(d.meaning || "").slice(0, 300)}`,
      ),
      "Write a clear multi-paragraph interpretation that connects positions, then possible paths, then personalised suggestions for the asker only.",
    ].join("\n");

    let interpretation = "";
    if (XAI_KEY) {
      try {
        interpretation = await callXai(prompt);
      } catch (e) {
        console.error("xAI interpret", e);
      }
    }
    if (!interpretation && OPENAI_KEY) {
      try {
        interpretation = await callOpenAi(prompt);
      } catch (e) {
        console.error("OpenAI interpret", e);
      }
    }
    if (!interpretation) {
      interpretation = fallbackInterpretation(body);
    }

    return res.status(200).json({ ok: true, interpretation, source: XAI_KEY || OPENAI_KEY ? "model" : "fallback" });
  } catch (err) {
    console.error("interpret", err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Interpretation failed",
    });
  }
}
