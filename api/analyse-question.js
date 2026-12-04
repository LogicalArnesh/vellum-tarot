/**
 * POST /api/analyse-question
 * Detects category, intent, tone, people, timeframe, and suggests a spread.
 * Uses OPENAI_API_KEY / XAI_API_KEY when set; otherwise rule-based.
 * AI never chooses cards — only recommends a spread id from the allowed list.
 */

const XAI_KEY = process.env.XAI_API_KEY || "";
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";

const ALLOWED = new Set([
  "one", "ppf", "soa", "heart", "bond", "voice",
  "choice", "career", "growth", "heal", "path", "celtic",
]);

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

/** Rule-based analyser — relationship/love checked before short/generic defaults. */
export function ruleAnalyse(question) {
  const q = String(question || "").toLowerCase().trim();
  const empty = {
    category: "general",
    intent: "reflection",
    tone: "neutral",
    people: "self",
    timeframe: "unspecified",
    complexity: "simple",
    suggestedSpreadId: "ppf",
    reason: "Default three-card Past / Present / Future for open questions.",
  };
  if (!q) return empty;

  let category = "general";
  let intent = "understanding";
  let tone = "curious";
  let people = "self";
  let timeframe = "present";
  let complexity = q.length > 120 ? "detailed" : "simple";
  let suggestedSpreadId = "ppf";
  let reason = "Open reflective question.";

  if (/\b(worried|anxious|scared|afraid|hurt|angry|upset)\b/.test(q)) tone = "worried";
  else if (/\b(hope|hopeful|excited|happy)\b/.test(q)) tone = "hopeful";
  else if (/\b(confused|unsure|lost)\b/.test(q)) tone = "uncertain";

  if (/\b(we|us|our|partner|boyfriend|girlfriend|husband|wife|ex|them|they)\b/.test(q)) {
    people = "self_and_other";
  }

  if (/\b(or\b|versus|\bvs\b|choose between|which (one|option|path)|option a|option b)\b/.test(q)) {
    return pack({ category: "decisions", intent: "decision", tone, people, timeframe, complexity, suggestedSpreadId: "choice", reason: "Question compares options — Choice spread." });
  }

  if (/\b(heal|move on|moving on|breakup|break-up|heartbroken|grief|loss|recover|let go|closure)\b/.test(q)) {
    return pack({ category: "healing", intent: "healing", tone, people, timeframe, complexity, suggestedSpreadId: "heal", reason: "Healing or moving-forward language — Healing spread." });
  }

  const loveLike =
    /\b(love|crush|dating|relationship|partner|boyfriend|girlfriend|husband|wife|romance|marriage|soulmate|feelings for|in love|ex\b|my person|are they|does he|does she|do they)\b/.test(q) ||
    /\b(how does .+ feel|what does .+ think about me|will we get back|are we meant)\b/.test(q);
  if (loveLike) {
    category = "love";
    people = people === "self" ? "self_and_other" : people;
    if (/\b(future|long[-\s]?term|will we|could we|path|develop|together|stay|last)\b/.test(q)) {
      return pack({ category, intent: "outlook", tone, people, timeframe: "future", complexity, suggestedSpreadId: "path", reason: "Relationship + future outlook — Relationship & Future Path." });
    }
    if (/\b(compatib|between us|fit with|work out|good match)\b/.test(q)) {
      return pack({ category, intent: "compatibility", tone, people, timeframe, complexity, suggestedSpreadId: "bond", reason: "Compatibility focus — Bond spread." });
    }
    if (/\b(text|talk|communicat|argument|silent|ghost|message|reply)\b/.test(q)) {
      return pack({ category, intent: "communication", tone, people, timeframe, complexity, suggestedSpreadId: "voice", reason: "Communication in relationship — Voice spread." });
    }
    return pack({ category, intent: "understanding", tone, people, timeframe, complexity, suggestedSpreadId: "heart", reason: "Love/relationship question — Love & Relationship spread." });
  }

  if (/\b(compatib|between us|our relationship|fit with|work out with)\b/.test(q)) {
    return pack({ category: "love", intent: "compatibility", tone, people: "self_and_other", timeframe, complexity, suggestedSpreadId: "bond", reason: "Compatibility language — Bond spread." });
  }

  if (/\b(text|argument|fight|misunderstand|communicat|talk|silent|ghost)\b/.test(q)) {
    return pack({ category: "relationships", intent: "communication", tone, people, timeframe, complexity, suggestedSpreadId: "voice", reason: "Communication friction — Voice spread." });
  }

  if (/\b(career|job|work|boss|interview|promotion|salary|office|studies|exam|school|college|university|study)\b/.test(q)) {
    return pack({ category: "career", intent: "direction", tone, people, timeframe, complexity, suggestedSpreadId: "career", reason: "Work or studies — Career & Studies spread." });
  }

  if (/\b(grow|growth|habit|self[-\s]?esteem|confidence|identity|who am i|inner work)\b/.test(q)) {
    return pack({ category: "growth", intent: "reflection", tone, people, timeframe, complexity, suggestedSpreadId: "growth", reason: "Personal growth language — Growth spread." });
  }

  if (/\b(should i|what do i do|advice|next step|how do i|what can i)\b/.test(q)) {
    return pack({ category: "guidance", intent: "advice", tone, people, timeframe, complexity, suggestedSpreadId: "soa", reason: "Advice-seeking — Situation / Obstacle / Advice." });
  }

  if (/\b(today|daily|this morning|right now|card of the day)\b/.test(q)) {
    return pack({ category: "daily", intent: "reflection", tone, people, timeframe: "present", complexity, suggestedSpreadId: "one", reason: "Daily focus — single card." });
  }

  if (q.length > 180 || /\b(celtic|full picture|everything about)\b/.test(q)) {
    return pack({ category: "general", intent, tone, people, timeframe, complexity: "detailed", suggestedSpreadId: "celtic", reason: "Layered question — Celtic Cross." });
  }

  if (q.length < 10) {
    return pack({ category, intent, tone, people, timeframe, complexity, suggestedSpreadId: "one", reason: "Very short prompt — single card reflection." });
  }

  return pack({ category, intent, tone, people, timeframe, complexity, suggestedSpreadId, reason });
}

function pack(o) {
  if (!ALLOWED.has(o.suggestedSpreadId)) o.suggestedSpreadId = "ppf";
  return o;
}

async function modelAnalyse(question) {
  const system = `You analyse tarot questions for Vellum. Reply ONLY with JSON:
{"category":"love|career|growth|healing|decisions|relationships|daily|guidance|general",
"intent":"understanding|decision|healing|outlook|compatibility|communication|direction|reflection|advice",
"tone":"curious|worried|hopeful|uncertain|neutral",
"people":"self|self_and_other",
"timeframe":"present|future|unspecified",
"complexity":"simple|detailed",
"suggestedSpreadId":"one|ppf|soa|heart|bond|voice|choice|career|growth|heal|path|celtic",
"reason":"one short sentence"}

Rules:
- Prefer relationship spreads (heart/bond/voice/path) when love/partner/feelings language appears.
- Prefer choice when comparing options.
- Prefer heal for breakup/closure language.
- Never invent cards. Only suggest a spread id from the allowed list.`;

  const user = `Question: ${String(question).slice(0, 500)}`;

  if (OPENAI_KEY) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 300,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const data = await res.json();
    return JSON.parse(data.choices?.[0]?.message?.content || "{}");
  }

  if (XAI_KEY) {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${XAI_KEY}` },
      body: JSON.stringify({
        model: "grok-2-latest",
        temperature: 0.2,
        max_tokens: 300,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`xAI ${res.status}`);
    const data = await res.json();
    const raw = (data.choices?.[0]?.message?.content || "").replace(/```json|```/g, "").trim();
    return JSON.parse(raw);
  }

  throw new Error("No model key");
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const question = String(body.question || "").slice(0, 500);
    const rules = ruleAnalyse(question);

    let analysis = rules;
    let source = "rules";
    if (question && (OPENAI_KEY || XAI_KEY)) {
      try {
        const m = await modelAnalyse(question);
        if (m && ALLOWED.has(m.suggestedSpreadId)) {
          analysis = {
            category: m.category || rules.category,
            intent: m.intent || rules.intent,
            tone: m.tone || rules.tone,
            people: m.people || rules.people,
            timeframe: m.timeframe || rules.timeframe,
            complexity: m.complexity || rules.complexity,
            suggestedSpreadId: m.suggestedSpreadId,
            reason: m.reason || rules.reason,
          };
          source = "model";
        }
      } catch (e) {
        console.warn("analyse model failed", e.message);
      }
    }

    return res.status(200).json({ ok: true, source, ...analysis });
  } catch (e) {
    const fallback = ruleAnalyse("");
    return res.status(200).json({ ok: true, source: "fallback", ...fallback, error: String(e.message || e).slice(0, 120) });
  }
}
