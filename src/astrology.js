/** Tropical sun-sign profile. Never invents Moon/Rising without time+place+ephemeris. */
const SIGNS = [
  { name: "Aries", element: "Fire", modality: "Cardinal", ruler: "Mars", dates: "Mar 21 – Apr 19" },
  { name: "Taurus", element: "Earth", modality: "Fixed", ruler: "Venus", dates: "Apr 20 – May 20" },
  { name: "Gemini", element: "Air", modality: "Mutable", ruler: "Mercury", dates: "May 21 – Jun 20" },
  { name: "Cancer", element: "Water", modality: "Cardinal", ruler: "Moon", dates: "Jun 21 – Jul 22" },
  { name: "Leo", element: "Fire", modality: "Fixed", ruler: "Sun", dates: "Jul 23 – Aug 22" },
  { name: "Virgo", element: "Earth", modality: "Mutable", ruler: "Mercury", dates: "Aug 23 – Sep 22" },
  { name: "Libra", element: "Air", modality: "Cardinal", ruler: "Venus", dates: "Sep 23 – Oct 22" },
  { name: "Scorpio", element: "Water", modality: "Fixed", ruler: "Pluto / Mars", dates: "Oct 23 – Nov 21" },
  { name: "Sagittarius", element: "Fire", modality: "Mutable", ruler: "Jupiter", dates: "Nov 22 – Dec 21" },
  { name: "Capricorn", element: "Earth", modality: "Cardinal", ruler: "Saturn", dates: "Dec 22 – Jan 19" },
  { name: "Aquarius", element: "Air", modality: "Fixed", ruler: "Uranus / Saturn", dates: "Jan 20 – Feb 18" },
  { name: "Pisces", element: "Water", modality: "Mutable", ruler: "Neptune / Jupiter", dates: "Feb 19 – Mar 20" },
];
const THEMES = {
  Aries: { strengths: "Courage, initiation, directness.", challenges: "Impatience.", style: "Leads from the front; learns by doing." },
  Taurus: { strengths: "Steadiness, loyalty.", challenges: "Stubbornness.", style: "Builds slowly; values what lasts." },
  Gemini: { strengths: "Curiosity, wit.", challenges: "Scattered attention.", style: "Connects ideas; needs mental air." },
  Cancer: { strengths: "Care, protective instinct.", challenges: "Holding on too long.", style: "Nurtures the inner circle." },
  Leo: { strengths: "Warmth, creative courage.", challenges: "Pride.", style: "Creates and celebrates." },
  Virgo: { strengths: "Discernment, craft.", challenges: "Over-criticism.", style: "Improves what it touches." },
  Libra: { strengths: "Fairness, diplomacy.", challenges: "Indecision.", style: "Balances without self-erasure." },
  Scorpio: { strengths: "Depth, honesty.", challenges: "Control, intensity.", style: "Goes under the surface." },
  Sagittarius: { strengths: "Vision, humor.", challenges: "Restlessness.", style: "Seeks meaning and horizon." },
  Capricorn: { strengths: "Discipline, integrity.", challenges: "Emotional austerity.", style: "Climbs with patience." },
  Aquarius: { strengths: "Originality, insight.", challenges: "Detachment.", style: "Thinks in systems." },
  Pisces: { strengths: "Empathy, imagination.", challenges: "Boundaries.", style: "Feels the room; needs gentle structure." },
};
function parseDate(input) {
  if (!input) return null;
  if (input instanceof Date && !Number.isNaN(input.getTime())) return { m: input.getMonth() + 1, day: input.getDate() };
  const m = String(input).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return { m: +m[2], day: +m[3] };
  const d = new Date(input);
  if (!Number.isNaN(d.getTime())) return { m: d.getMonth() + 1, day: d.getDate() };
  return null;
}
function signByName(name) {
  const base = SIGNS.find((s) => s.name === name);
  return { ...base, ...(THEMES[name] || {}) };
}
export function sunSignFromDate(dateInput) {
  const d = parseDate(dateInput);
  if (!d) return null;
  const md = d.m * 100 + d.day;
  if (md >= 321 && md <= 419) return signByName("Aries");
  if (md >= 420 && md <= 520) return signByName("Taurus");
  if (md >= 521 && md <= 620) return signByName("Gemini");
  if (md >= 621 && md <= 722) return signByName("Cancer");
  if (md >= 723 && md <= 822) return signByName("Leo");
  if (md >= 823 && md <= 922) return signByName("Virgo");
  if (md >= 923 && md <= 1022) return signByName("Libra");
  if (md >= 1023 && md <= 1121) return signByName("Scorpio");
  if (md >= 1122 && md <= 1221) return signByName("Sagittarius");
  if (md >= 1222 || md <= 119) return signByName("Capricorn");
  if (md >= 120 && md <= 218) return signByName("Aquarius");
  return signByName("Pisces");
}
export function elementPairing(a, b) {
  if (!a || !b) return null;
  if (a === b) return "Same element — familiar tempo, shared strengths and blind spots.";
  if ((a === "Fire" && b === "Air") || (a === "Air" && b === "Fire")) return "Fire + Air — ideas catch quickly; watch scattered heat.";
  if ((a === "Earth" && b === "Water") || (a === "Water" && b === "Earth")) return "Earth + Water — nurturing and practical; watch stuck moods.";
  return "Mixed elements — growth often lives in the difference.";
}
export function buildSunProfile({ birthDate, birthTime, birthPlace } = {}) {
  const sun = sunSignFromDate(birthDate);
  const hasTime = Boolean(birthTime && String(birthTime).trim());
  const hasPlace = Boolean(birthPlace && String(birthPlace).trim());
  return {
    birthDate: String(birthDate || ""),
    birthTime: hasTime ? String(birthTime) : null,
    birthPlace: hasPlace ? String(birthPlace) : null,
    sun,
    moon: null,
    rising: null,
    limitations: [
      !hasTime ? "Birth time not provided — Moon and Rising cannot be reliably calculated." : null,
      !hasPlace ? "Birth place not provided — house cusps and Rising require location." : null,
      "Full planetary positions need an ephemeris. This profile uses tropical Sun sign only and does not invent chart data.",
    ].filter(Boolean),
    note: "Reflective sun-sign profile only — not a scientific birth chart.",
  };
}
export function compatibilitySun(signA, signB) {
  const a = typeof signA === "string" ? signByName(signA) : signA;
  const b = typeof signB === "string" ? signByName(signB) : signB;
  if (!a || !b) return null;
  return {
    a: a.name, b: b.name,
    elements: elementPairing(a.element, b.element),
    aStyle: a.style, bStyle: b.style,
    disclaimer: "Compatibility notes are symbolic reflections, not predictions or guarantees.",
  };
}
export { SIGNS };
