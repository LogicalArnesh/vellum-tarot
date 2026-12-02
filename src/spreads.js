/**
 * Spread templates. Celtic Cross follows A. E. Waite's published deal order:
 * center, crossing, below, left, above, right, then staff bottom → top.
 */

export const SPREADS = {
  one: {
    id: "one",
    name: "Card of the day",
    blurb: "One focus for the next day.",
    when: "A daily check-in, or when you only have a minute.",
    positions: [
      { id: "focus", name: "Focus", prompt: "What deserves attention today — not a verdict, a lens." },
    ],
  },
  ppf: {
    id: "ppf",
    name: "Past, present, future",
    blurb: "How a situation is unfolding.",
    when: "You want the story of something already in motion.",
    positions: [
      { id: "past", name: "Past", prompt: "What has already shaped this, and may still be in the room." },
      { id: "present", name: "Present", prompt: "What is actually happening now, including what you are avoiding." },
      { id: "future", name: "Future", prompt: "The direction if nothing important changes — a tendency, not a fate." },
    ],
  },
  soa: {
    id: "soa",
    name: "Situation, obstacle, advice",
    blurb: "A practical three-card line for a decision.",
    when: "You want to do something, not only understand it.",
    positions: [
      { id: "situation", name: "Situation", prompt: "The matter as it stands, without the story you prefer." },
      { id: "obstacle", name: "Obstacle", prompt: "What is crossing the path — inside you or outside." },
      { id: "advice", name: "Advice", prompt: "A useful next posture. Advice is not a command." },
    ],
  },
  celtic: {
    id: "celtic",
    name: "Celtic Cross",
    blurb: "Ten cards: a cross for the situation, a staff for you.",
    when: "One layered question you can sit with. Too much for a yes or no.",
    positions: [
      { id: "heart", name: "Heart", prompt: "The center of the situation right now." },
      { id: "cross", name: "Crossing", prompt: "The challenge or opposing force laid across the heart." },
      { id: "root", name: "Foundation", prompt: "What lies underneath — root, habit, or distant past." },
      { id: "recent", name: "Recent past", prompt: "What is passing out of the picture." },
      { id: "aim", name: "Aim", prompt: "What you are reaching for, consciously or not." },
      { id: "near", name: "Near future", prompt: "What is approaching if the current pattern holds." },
      { id: "self", name: "Self", prompt: "How you are meeting this — your stance." },
      { id: "house", name: "Environment", prompt: "Other people, place, and outside pressure." },
      { id: "hope", name: "Hopes and fears", prompt: "What you want and what you dread, often the same card." },
      { id: "outcome", name: "Outcome", prompt: "A likely landing if you keep the current course. You can still turn." },
    ],
  },
};

export const SPREAD_LIST = Object.values(SPREADS);
