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

/** Build simple chart data for the reading view. Never percentages of success. */
export function buildCharts(draws) {
  if (!draws || !draws.length) {
    return {
      total: 0,
      suits: { cups: 0, swords: 0, wands: 0, pentacles: 0, major: 0 },
      orientation: { upright: 0, reversed: 0 },
      arcana: { major: 0, minor: 0 },
      themes: [],
    };
  }
  const suits = { cups: 0, swords: 0, wands: 0, pentacles: 0, major: 0 };
  const orientation = { upright: 0, reversed: 0 };
  const arcana = { major: 0, minor: 0 };
  for (const d of draws) {
    const s = d.card.suit;
    if (suits[s] !== undefined) suits[s] += 1;
    else if (s === "major") suits.major += 1;
    if (d.reversed) orientation.reversed += 1;
    else orientation.upright += 1;
    if (d.card.arcana === "major") arcana.major += 1;
    else arcana.minor += 1;
  }
  const themes = [];
  if (suits.cups >= 2) themes.push("Feeling and connection themes appear more than once");
  if (suits.swords >= 2) themes.push("Thought, clarity, or tension themes appear more than once");
  if (suits.wands >= 2) themes.push("Drive and action themes appear more than once");
  if (suits.pentacles >= 2) themes.push("Practical and material themes appear more than once");
  if (arcana.major >= 2) themes.push("Larger life themes (Major Arcana) are prominent");
  if (orientation.reversed > orientation.upright) themes.push("More reversed cards — inward, delayed, or blocked energy may be present");
  else if (orientation.upright > orientation.reversed) themes.push("Mostly upright — themes may be more open and accessible");
  return {
    total: draws.length,
    suits,
    orientation,
    arcana,
    themes,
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
  const plain = plainReading(q, draws);
  const narrative = narrate(q, spread.name, draws, { assessment, suitPattern });
  const charts = buildCharts(draws);

  return {
    spreadId,
    spreadName: spread.name,
    question: q,
    draws,
    narrative,
    summary,
    advice,
    plain,
    suitPattern,
    charts,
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

const FUTURE_SEATS = new Set(["future", "near", "outcome", "lean"]);

export function plainReading(question, draws) {
  const lines = [];
  lines.push(
    question
      ? `You asked: "${question}".`
      : "You did not write a question, so this is a general look at the cards.",
  );
  lines.push(
    "No name, birthday, or age was used. The cards were shuffled and drawn at random. What follows is a simple explanation of those exact cards. It is not a promise about what will happen.",
  );
  for (const d of draws) {
    const face = d.reversed ? "upside down" : "right side up";
    const orient = d.reversed
      ? "Upside down does not mean bad luck. It means this idea may be stuck, quiet, or happening on the inside."
      : "Right side up means this idea is easier to see right now.";
    const seat = FUTURE_SEATS.has(d.positionId)
      ? "This place in the spread is about later. It is a maybe, if nothing important changes. It is not a fact."
      : `This place in the spread is called ${d.position}.`;
    lines.push(
      `${d.position}: you got ${d.card.name}, ${face}. ${seat} In simple words: ${d.meaning} ${orient}`,
    );
  }
  const story = draws
    .map((d) => `${d.position.toLowerCase()} points at ${d.card.name}`)
    .join(", then ");
  lines.push(
    `All together: ${story}. Read that as one little story. If a sentence does not sound like your life, skip it. A reading can feel accurate because the words are broad and you remember the part that fits. That can help you think. It does not mean the future is already known.`,
  );
  return lines.join("\n\n");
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
