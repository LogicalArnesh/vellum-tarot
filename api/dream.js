const OPENAI_KEY = process.env.OPENAI_API_KEY || "";
const XAI_KEY = process.env.XAI_API_KEY || "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const dreamText = String(body.dreamText || "").slice(0, 4000);
    const context = String(body.context || "").slice(0, 1000);
    if (!dreamText.trim()) return res.status(400).json({ error: "dreamText required" });

    if (!OPENAI_KEY && !XAI_KEY) {
      return res.status(200).json({
        ok: true,
        source: "local",
        interpretation:
          "Dreams often speak in images rather than instructions. Notice which feeling stayed with you on waking — that emotion is often the clearest clue. This is reflective material, not a psychological diagnosis or prediction.",
        symbols: extractLocalSymbols(dreamText),
      });
    }

    const system = `You help users reflect on dreams. Reply ONLY with JSON:
{"interpretation":"3-6 short paragraphs, warm and grounded","symbols":[{"symbol":"...","meanings":["...","..."]}],"themes":["..."],"questions":["reflection question", "..."]}
Rules:
- Never claim medical, clinical, or prophetic certainty.
- Offer multiple possible meanings.
- Stay close to the dream text the user provided.
- No diagnosis language.`;

    const user = `Dream:\n${dreamText}\n\nPersonal context (optional):\n${context || "(none)"}`;

    let parsed;
    if (OPENAI_KEY) {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          max_tokens: 900,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (!r.ok) throw new Error(`OpenAI ${r.status}`);
      const data = await r.json();
      parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}");
    } else {
      const r = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${XAI_KEY}` },
        body: JSON.stringify({
          model: "grok-2-latest",
          temperature: 0.6,
          max_tokens: 900,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (!r.ok) throw new Error(`xAI ${r.status}`);
      const data = await r.json();
      const raw = (data.choices?.[0]?.message?.content || "").replace(/```json|```/g, "").trim();
      parsed = JSON.parse(raw);
    }

    return res.status(200).json({
      ok: true,
      source: "model",
      interpretation: parsed.interpretation || "",
      symbols: parsed.symbols || [],
      themes: parsed.themes || [],
      questions: parsed.questions || [],
    });
  } catch (e) {
    return res.status(200).json({
      ok: false,
      error: String(e.message || e).slice(0, 160),
      interpretation:
        "The dream service had trouble connecting. You can still journal the dream in your own words — the act of writing is often the useful part.",
      symbols: [],
    });
  }
}

function extractLocalSymbols(text) {
  const keys = ["water", "door", "house", "flight", "falling", "animal", "child", "road", "mirror", "fire"];
  const low = text.toLowerCase();
  return keys
    .filter((k) => low.includes(k))
    .map((k) => ({
      symbol: k,
      meanings: ["Personal association may matter more than a fixed dictionary meaning."],
    }));
}
