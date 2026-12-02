import { DECK } from "./deck.js";
import { SPREADS } from "./spreads.js";

/** Fisher–Yates. Each remaining card is equally likely at every step. */
export function shuffle(items, random = Math.random) {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const t = next[i];
    next[i] = next[j];
    next[j] = t;
  }
  return next;
}

/** Deterministic PRNG for tests. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SUIT_LABEL = {
  wands: "drive and projects (Wands)",
  cups: "feelings and relationships (Cups)",
  swords: "thoughts and conflict (Swords)",
  pentacles: "work, body, and material life (Pentacles)",
  major: "larger life themes (Major Arcana)",
};

const HIGH_STAKES =
  /\b(diagnos|disease|cancer|suicid|self[-\s]?harm|kill myself|overdose|legal advice|lawsuit|invest|stock tip|crypto tip|will i die|pregnancy test|abort)\b/i;

export function assessQuestion(question) {
  const q = String(question || "");
  return {
    highStakes: HIGH_STAKES.test(q),
    warning: HIGH_STAKES.test(q)
      ? "This question touches medical, legal, financial, or crisis themes. Tarot can only offer symbolic perspective. Please seek a qualified professional for decisions that affect health, safety, money, or the law."
      : null,
  };
}

export function drawSpread(spreadId, question = "", random = Math.random) {
  const spread = SPREADS[spreadId];
  if (!spread) throw new Error(`Unknown spread: ${spreadId}`);
  if (spread.positions.length > DECK.length) {
    throw new Error("Spread is larger than the deck");
  }

  const order = shuffle(DECK, random);
  const seen = new Set();
  const draws = spread.positions.map((position, index) => {
    const card = order[index];
    if (seen.has(card.id)) throw new Error("Duplicate card in a single draw");
    seen.add(card.id);
    const reversed = random() < 0.5;
    return {
      positionId: position.id,
      position: position.name,
      prompt: position.prompt,
      card,
      reversed,
      meaning: reversed ? card.reversed : card.upright,
    };
  });

  const q = question.trim();
  const assessment = assessQuestion(q);
  const suitPattern = detectSuitPattern(draws);
  const summary = summarizeReading(draws, q);
  const advice = extractAdvice(draws, q);
  const narrative = narrate(q, spread.name, draws, { assessment, suitPattern });

  return {
    spreadId,
    spreadName: spread.name,
    question: q,
    draws,
    narrative,
    summary,
    advice,
    suitPattern,
    highStakes: assessment.highStakes,
    warning: assessment.warning,
  };
}

export function detectSuitPattern(draws) {
  if (!draws || draws.length < 2) return null;
  const counts = {};
  for (const d of draws) {
    const s = d.card.suit;
    counts[s] = (counts[s] || 0) + 1;
  }
  const repeated = Object.entries(counts).filter(([, n]) => n >= 2);
  if (!repeated.length) return null;
  return repeated.map(([s, n]) => `${n}× ${SUIT_LABEL[s] || s}`).join("; ");
}

export function summarizeReading(draws, question) {
  return draws.map((d) => {
    const orient = d.reversed ? "reversed" : "upright";
    const soft = d.reversed
      ? `may point to a blocked, delayed, or inward side of this theme`
      : `may be highlighting this theme`;
    return {
      position: d.position,
      text: `${d.card.name} (${orient}) ${soft}: ${d.meaning}`,
    };
  });
}

export function extractAdvice(draws, question) {
  const adviceCard =
    draws.find((d) => /advice|guidance|how to choose|focus/i.test(d.position)) ||
    draws[draws.length - 1];
  if (!adviceCard) {
    return "Consider one small, concrete next step instead of waiting for a perfect moment.";
  }
  const q = (question || "").toLowerCase();
  const studyish = /stud|exam|school|learn|course|college|university/.test(q);
  if (studyish) {
    return `You might treat “${adviceCard.card.name}” as a cue to take one practical study action now (for example a focused 25-minute block) rather than waiting until everything feels complete.`;
  }
  return `You might let “${adviceCard.card.name}” (${adviceCard.reversed ? "reversed" : "upright"}) suggest a next posture: ${adviceCard.meaning} Consider one small step that matches that tone.`;
}

export function narrate(question, spreadName, draws, extras = {}) {
  const lead = question
    ? `You asked: “${question}” This ${spreadName} is a mirror for that question, not a forecast.`
    : `This ${spreadName} is a mirror, not a forecast.`;

  const lines = draws.map((draw) => {
    const face = draw.reversed ? "reversed" : "upright";
    const orientHint = draw.reversed
      ? "In reverse, this may show a blocked, internal, or delayed side of the theme."
      : "Upright, this may show the theme moving more openly.";
    return `${draw.position} — ${draw.card.name} (${face}). ${draw.prompt} ${draw.meaning} ${orientHint}`;
  });

  const parts = [lead, ...lines];

  if (extras.assessment?.warning) {
    parts.unshift(extras.assessment.warning);
  }

  if (extras.suitPattern) {
    parts.push(
      `Pattern in this draw: ${extras.suitPattern}. Shared suits may point to the same kind of life theme in this question.`,
    );
  } else if (draws.length >= 2) {
    const majors = draws.filter((d) => d.card.arcana === "major").length;
    if (majors >= 2) {
      parts.push(
        `${majors} Major Arcana cards appear — the spread may lean toward larger themes rather than a single small detail.`,
      );
    }
  }

  const close =
    draws.length >= 3
      ? "Read the line as one sentence: what shaped this, what is here, and what the pattern may be leaning toward. Treat any “future” or “outcome” card as a tendency if nothing changes, not a fixed fate. You still choose the next step."
      : "Sit with the single card before you draw another. Redrawing to get a kinder face teaches the deck to flatter you.";

  parts.push(close);
  return parts.join("\n\n");
}
