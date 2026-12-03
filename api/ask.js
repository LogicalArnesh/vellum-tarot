/**
 * POST /api/ask — follow-up question about an already-drawn reading.
 * Explains in simple language; does not redraw cards.
 */

const OPENAI_KEY = process.env.OPENAI_API_KEY || "";
const XAI_KEY = process.env.XAI_API_KEY || "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function localAnswer(body) {
  const q = String(body.followUp || "").toLowerCase();
  const draws = body.draws || [];
  const pos = Number(body.positivity);
  const neg = Number(body.negativity);
  let mood = "mixed";
  if (Number.isFinite(pos) && Number.isFinite(neg)) {
    if (pos >= neg + 15) mood = "more encouraging than heavy";
    else if (neg >= pos + 15) mood = "more cautious than light";
    else mood = "mixed";
  }
  const names = draws.map((d) => `${d.cardName} in “${d.position}”`).join("; ");
  if (/positive|negative|good|bad|yes or no/.test(q)) {
    return `In plain words, this reading feels ${mood} relative to your question — not a yes/no verdict. The cards (${names || "on the table"}) describe themes to work with, not a guaranteed outcome.`;
  }
  return `Looking at ${names || "the cards you drew"}: sit with the seat that feels most charged. Ask what that position is asking of you this week. Readings stay symbolic — they do not replace professional advice.`;
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const followUp = String(body.followUp || "").slice(0, 400);
    const draws = Array.isArray(body.draws) ? body.draws.slice(0, 12) : [];
    if (!followUp) return res.status(400).json({ error: "Ask a short question about the reading." });
    if (!draws.length) return res.status(400).json({ error: "No cards in context." });

    const context = [
      `Original question: ${String(body.question || "").slice(0, 400)}`,
      `Spread: ${String(body.spreadName || "").slice(0, 80)}`,
      `Mood scores (symbolic): encouraging ${body.positivity ?? "—"}% · caution ${body.negativity ?? "—"}%`,
      "Cards:",
      ...draws.map(
        (d) =>
          `- ${d.position}: ${d.cardName} (${d.reversed ? "reversed" : "upright"}) — ${String(d.meaning || "").slice(0, 200)}`,
      ),
      `User follow-up: ${followUp}`,
      "Answer in plain language, 2-5 short paragraphs. Say whether the table leans encouraging, mixed, or cautious relative to the question. Never invent cards or claim certainty.",
    ].join("\n");

    let answer = "";
    if (OPENAI_KEY) {
      try {
        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.5,
            max_tokens: 500,
            messages: [
              {
                role: "system",
                content:
                  "You explain Vellum tarot readings in simple human language. No fate claims. No medical/legal/financial advice.",
              },
              { role: "user", content: context },
            ],
          }),
        });
        if (r.ok) {
          const data = await r.json();
          answer = data.choices?.[0]?.message?.content?.trim() || "";
        }
      } catch (e) {
        console.warn("ask openai", e.message);
      }
    }
    if (!answer && XAI_KEY) {
      try {
        const r = await fetch("https://api.x.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${XAI_KEY}`,
          },
          body: JSON.stringify({
            model: "grok-2-latest",
            temperature: 0.5,
            max_tokens: 500,
            messages: [
              {
                role: "system",
                content:
                  "You explain Vellum tarot readings in simple human language. No fate claims. No medical/legal/financial advice.",
              },
              { role: "user", content: context },
            ],
          }),
        });
        if (r.ok) {
          const data = await r.json();
          answer = data.choices?.[0]?.message?.content?.trim() || "";
        }
      } catch (e) {
        console.warn("ask xai", e.message);
      }
    }

    if (!answer) answer = localAnswer(body);
    return res.status(200).json({ ok: true, answer });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e).slice(0, 200) });
  }
}
