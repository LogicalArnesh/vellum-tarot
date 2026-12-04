/** Approximate lunar phase for reflection UI (mean synodic month). */
const SYNODIC = 29.530588853;
const REF = Date.UTC(2000, 0, 6, 18, 14, 0);

export function moonAge(date = new Date()) {
  const t = date instanceof Date ? date.getTime() : new Date(date).getTime();
  let age = ((t - REF) / 86400000) % SYNODIC;
  if (age < 0) age += SYNODIC;
  return age;
}

export function moonIllumination(age) {
  return 0.5 * (1 - Math.cos((2 * Math.PI * age) / SYNODIC));
}

export function moonPhaseName(age) {
  const p = age / SYNODIC;
  if (p < 0.03 || p >= 0.97) return "New Moon";
  if (p < 0.22) return "Waxing Crescent";
  if (p < 0.28) return "First Quarter";
  if (p < 0.47) return "Waxing Gibbous";
  if (p < 0.53) return "Full Moon";
  if (p < 0.72) return "Waning Gibbous";
  if (p < 0.78) return "Last Quarter";
  return "Waning Crescent";
}

export function moonEmoji(age) {
  const map = {
    "New Moon": "🌑", "Waxing Crescent": "🌒", "First Quarter": "🌓", "Waxing Gibbous": "🌔",
    "Full Moon": "🌕", "Waning Gibbous": "🌖", "Last Quarter": "🌗", "Waning Crescent": "🌘",
  };
  return map[moonPhaseName(age)] || "🌙";
}

const PROMPTS = {
  "New Moon": "What intention are you willing to plant without demanding proof yet?",
  "Waxing Crescent": "What small, visible step would honor the intention you set?",
  "First Quarter": "Where is friction asking you to choose a clearer commitment?",
  "Waxing Gibbous": "What refinement would make your effort more honest?",
  "Full Moon": "What is fully lit now — and what are you ready to release?",
  "Waning Gibbous": "What wisdom from this cycle deserves to be written down?",
  "Last Quarter": "What habit or story has completed its usefulness?",
  "Waning Crescent": "Where can you rest without calling it failure?",
};

export function moonSnapshot(date = new Date()) {
  const age = moonAge(date);
  const name = moonPhaseName(age);
  return {
    date: new Date(date).toISOString(),
    ageDays: Math.round(age * 10) / 10,
    illumination: Math.round(moonIllumination(age) * 100),
    phase: name,
    emoji: moonEmoji(age),
    prompt: PROMPTS[name] || "What is the sky inviting you to notice?",
    note: "Approximate mean phase for reflection — not an ephemeris-grade position.",
  };
}

export function monthPhases(year, monthIndex0) {
  const days = new Date(year, monthIndex0 + 1, 0).getDate();
  const out = [];
  for (let d = 1; d <= days; d++) {
    const dt = new Date(Date.UTC(year, monthIndex0, d, 12, 0, 0));
    out.push({ day: d, ...moonSnapshot(dt) });
  }
  return out;
}
