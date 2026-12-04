/**
 * Classical Pythagorean numerology.
 * Master numbers 11, 22, 33 are preserved (not reduced further).
 */

const LETTER = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
  S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
};

const VOWELS = new Set(["A", "E", "I", "O", "U", "Y"]);

function digitsOf(n) {
  return String(Math.abs(n)).replace(/\D/g, "").split("").map(Number).filter((d) => !Number.isNaN(d));
}

export function reduceNumber(n) {
  let x = Math.abs(Number(n) || 0);
  while (x > 9 && x !== 11 && x !== 22 && x !== 33) {
    x = digitsOf(x).reduce((a, b) => a + b, 0);
  }
  return x;
}

export function sumDigits(n) {
  return digitsOf(n).reduce((a, b) => a + b, 0);
}

function lettersOnly(name) {
  return String(name || "").toUpperCase().replace(/[^A-Z]/g, "");
}

function sumLetters(chars, filterFn = () => true) {
  let total = 0;
  for (const ch of chars) {
    if (!filterFn(ch)) continue;
    total += LETTER[ch] || 0;
  }
  return total;
}

function parseDate(input) {
  if (!input) return null;
  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return { y: input.getFullYear(), m: input.getMonth() + 1, day: input.getDate() };
  }
  const s = String(input).trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return { y: +m[1], m: +m[2], day: +m[3] };
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return { y: d.getFullYear(), m: d.getMonth() + 1, day: d.getDate() };
  }
  return null;
}

export function lifePath(dateInput) {
  const d = parseDate(dateInput);
  if (!d) return null;
  const raw = sumDigits(d.y) + sumDigits(d.m) + sumDigits(d.day);
  return { number: reduceNumber(raw), raw, label: "Life Path" };
}

export function birthdayNumber(dateInput) {
  const d = parseDate(dateInput);
  if (!d) return null;
  return { number: reduceNumber(d.day), raw: d.day, label: "Birthday" };
}

export function expressionNumber(fullName) {
  const chars = lettersOnly(fullName);
  if (!chars) return null;
  const raw = sumLetters(chars);
  return { number: reduceNumber(raw), raw, label: "Expression" };
}

export function soulUrgeNumber(fullName) {
  const chars = lettersOnly(fullName);
  if (!chars) return null;
  const raw = sumLetters(chars, (ch) => VOWELS.has(ch));
  return { number: reduceNumber(raw), raw, label: "Soul Urge" };
}

export function personalityNumber(fullName) {
  const chars = lettersOnly(fullName);
  if (!chars) return null;
  const raw = sumLetters(chars, (ch) => !VOWELS.has(ch));
  return { number: reduceNumber(raw), raw, label: "Personality" };
}

export function personalYear(dateInput, year = new Date().getFullYear()) {
  const d = parseDate(dateInput);
  if (!d) return null;
  const raw = sumDigits(d.m) + sumDigits(d.day) + sumDigits(year);
  return { number: reduceNumber(raw), raw, year, label: "Personal Year" };
}

const MEANINGS = {
  1: { title: "The Pioneer", themes: ["independence", "leadership"], strengths: "Courage to begin, originality, self-reliance.", challenges: "Impatience, isolation.", career: "Entrepreneurship, design, direction-setting roles.", relationships: "Needs space; thrives with partners who cheer independence." },
  2: { title: "The Diplomat", themes: ["partnership", "harmony"], strengths: "Listening, mediation, patience.", challenges: "Over-accommodation, indecision.", career: "Counseling, coordination, the arts.", relationships: "Deep loyalty; needs emotional safety." },
  3: { title: "The Communicator", themes: ["expression", "creativity"], strengths: "Storytelling, humor, social warmth.", challenges: "Scattered focus.", career: "Writing, performance, teaching.", relationships: "Needs room to speak and be heard." },
  4: { title: "The Builder", themes: ["structure", "discipline"], strengths: "Reliability, systems thinking.", challenges: "Rigidity, workaholism.", career: "Engineering, operations, craft.", relationships: "Shows love through consistency." },
  5: { title: "The Explorer", themes: ["freedom", "change"], strengths: "Adaptability, curiosity.", challenges: "Restlessness, unfinished commitments.", career: "Travel, media, variety roles.", relationships: "Needs novelty and trust." },
  6: { title: "The Caregiver", themes: ["responsibility", "service"], strengths: "Nurture, loyal stewardship.", challenges: "Martyrdom, controlling care.", career: "Healthcare, education, hospitality.", relationships: "Must balance giving with receiving." },
  7: { title: "The Seeker", themes: ["analysis", "solitude"], strengths: "Depth, research, insight.", challenges: "Withdrawal, overthinking.", career: "Research, tech, specialized craft.", relationships: "Trusts slowly; needs quiet time." },
  8: { title: "The Achiever", themes: ["ambition", "mastery"], strengths: "Executive focus, resilience.", challenges: "Control, status pressure.", career: "Business, finance, leadership.", relationships: "Must practice softness and presence." },
  9: { title: "The Humanitarian", themes: ["compassion", "wisdom"], strengths: "Empathy, big-picture view.", challenges: "Idealism without boundaries.", career: "Nonprofit, arts, healing, teaching.", relationships: "Generous heart; honor cycles of ending." },
  11: { title: "The Illuminator (Master)", themes: ["intuition", "inspiration"], strengths: "Visionary insight.", challenges: "Anxiety, impractical idealism.", career: "Teaching, counseling, arts.", relationships: "Intense connection; needs grounding." },
  22: { title: "The Master Builder", themes: ["vision", "structure"], strengths: "Turning dreams into systems that help many.", challenges: "Overwhelm, self-pressure.", career: "Institutions, major projects.", relationships: "Respect the mission without losing intimacy." },
  33: { title: "The Master Teacher", themes: ["service", "healing"], strengths: "Uplifting others through example.", challenges: "Self-sacrifice.", career: "Healing arts, mentoring.", relationships: "Keep personal boundaries sacred." },
};

export function interpretNumber(n) {
  return MEANINGS[n] || MEANINGS[reduceNumber(n)] || { title: "Unknown", themes: [], strengths: "", challenges: "", career: "", relationships: "" };
}

export function buildProfile({ fullName = "", birthDate = "", year } = {}) {
  const life = lifePath(birthDate);
  const birth = birthdayNumber(birthDate);
  const expression = expressionNumber(fullName);
  const soul = soulUrgeNumber(fullName);
  const personality = personalityNumber(fullName);
  const pYear = personalYear(birthDate, year);
  const numbers = [life, birth, expression, soul, personality, pYear].filter(Boolean);
  return {
    convention: "Pythagorean; master numbers 11, 22, 33 preserved",
    fullName: String(fullName || "").trim(),
    birthDate: String(birthDate || "").trim(),
    lifePath: life,
    birthday: birth,
    expression,
    soulUrge: soul,
    personality,
    personalYear: pYear,
    interpretations: Object.fromEntries(numbers.map((x) => [x.label, { ...x, ...interpretNumber(x.number) }])),
  };
}
