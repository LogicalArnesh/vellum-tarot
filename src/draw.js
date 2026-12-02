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

/**
 * Draw a full reading for a spread.
 * - No replacement (unique cards)
 * - Each card independently upright or reversed with p = 0.5
 * - Meaning selected from the matching orientation
 */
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

  return {
    spreadId,
    spreadName: spread.name,
    question: question.trim(),
    draws,
    narrative: narrate(question.trim(), spread.name, draws),
  };
}

const SUIT_LABEL = {
  wands: "drive and projects (Wands)",
  cups: "feelings and relationships (Cups)",
  swords: "thoughts and conflict (Swords)",
  pentacles: "work, body, and material life (Pentacles)",
  major: "larger life themes (Major Arcana)",
};

export function narrate(question, spreadName, draws) {
  const lead = question
    ? `You asked: “${question}” This ${spreadName} is a mirror for that question, not a forecast.`
    : `This ${spreadName} is a mirror, not a forecast.`;

  const lines = draws.map((draw) => {
    const face = draw.reversed ? "reversed" : "upright";
    return `${draw.position} — ${draw.card.name} (${face}). ${draw.prompt} ${draw.meaning}`;
  });

  const parts = [lead, ...lines];

  if (draws.length >= 2) {
    const counts = {};
    for (const d of draws) {
      const s = d.card.suit;
      counts[s] = (counts[s] || 0) + 1;
    }
    const repeated = Object.entries(counts).filter(([, n]) => n >= 2);
    if (repeated.length) {
      const labels = repeated
        .map(([s, n]) => `${n} cards of ${SUIT_LABEL[s] || s}`)
        .join("; ");
      parts.push(
        `Pattern in this draw: ${labels}. Shared suits often point to the same kind of life theme in this question.`,
      );
    }
    const majors = draws.filter((d) => d.card.arcana === "major").length;
    if (majors >= 2) {
      parts.push(
        `${majors} Major Arcana cards appear — the spread leans toward larger themes rather than a single small detail.`,
      );
    }
  }

  const close =
    draws.length >= 3
      ? "Read the line as one sentence: what shaped this, what is here, and what the pattern is leaning toward. Treat the future card as a tendency if nothing changes, not a fixed fate."
      : "Sit with the single card before you draw another. Redrawing to get a kinder face teaches the deck to flatter you.";

  parts.push(close);
  return parts.join("\n\n");
}
