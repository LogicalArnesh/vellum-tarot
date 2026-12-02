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
  heart: {
    id: "heart",
    name: "Love & Relationship",
    blurb: "You, them, the bond, what is unclear, and a possibility.",
    when: "The question is about love, dating, or a relationship.",
    positions: [
      { id: "you", name: "You", prompt: "Where you are in this, emotionally." },
      { id: "them", name: "Them", prompt: "A symbol for the other person — not a fact about them." },
      { id: "bond", name: "The bond", prompt: "What the connection itself is like." },
      { id: "fog", name: "What is unclear", prompt: "The part you cannot actually know yet." },
      { id: "lean", name: "A possibility", prompt: "A direction that could open. Not a guarantee." },
    ],
  },
  voice: {
    id: "voice",
    name: "Communication",
    blurb: "What is said, what is not, and how to speak.",
    when: "The question is about talking, texting, or a misunderstanding.",
    positions: [
      { id: "said", name: "What is said", prompt: "What is actually being spoken." },
      { id: "unsaid", name: "What is unsaid", prompt: "What is being guessed or avoided." },
      { id: "bridge", name: "How to speak", prompt: "A clearer way to say the real thing." },
    ],
  },
  bond: {
    id: "bond",
    name: "Compatibility",
    blurb: "You, them, together, friction, and what helps.",
    when: "You want to look at how two people fit.",
    positions: [
      { id: "you", name: "You", prompt: "What you bring into this pairing." },
      { id: "them", name: "Them", prompt: "A symbol for what they may bring — not a reading of their mind." },
      { id: "together", name: "Together", prompt: "What the pairing is like when it works." },
      { id: "friction", name: "Friction", prompt: "Where the same snag keeps showing up." },
      { id: "helps", name: "What helps", prompt: "What would help, starting with what you can do." },
    ],
  },
  choice: {
    id: "choice",
    name: "Choice A / Choice B / Guidance",
    blurb: "Compare two options without forcing a yes or no.",
    when: "You are weighing two paths and want symbolic contrast, not a decree.",
    positions: [
      { id: "a", name: "Choice A", prompt: "Energy around the first option — its pull and cost." },
      { id: "b", name: "Choice B", prompt: "Energy around the second option — its pull and cost." },
      { id: "guide", name: "How to choose", prompt: "A lens for deciding, not a forced answer." },
    ],
  },
  career: {
    id: "career",
    name: "Career & Studies",
    blurb: "Where you are, what blocks progress, and a useful next move.",
    when: "Work, school, exams, or long-term direction questions.",
    positions: [
      { id: "current", name: "Where you are", prompt: "Your current position or approach to the work." },
      { id: "block", name: "What blocks", prompt: "The obstacle or pattern that slows progress." },
      { id: "next", name: "Next move", prompt: "A practical posture or step that may help." },
    ],
  },
  growth: {
    id: "growth",
    name: "Personal Growth",
    blurb: "What is ready to change, what holds you, and a gentle direction.",
    when: "Self-reflection, habits, identity, or inner work.",
    positions: [
      { id: "ready", name: "Ready to grow", prompt: "What is already shifting or asking for attention." },
      { id: "holds", name: "What holds you", prompt: "The habit, fear, or story that keeps the old pattern." },
      { id: "direction", name: "Gentle direction", prompt: "A small, sustainable orientation to try." },
    ],
  },
  heal: {
    id: "heal",
    name: "Healing & Moving Forward",
    blurb: "What still hurts, what is already healing, and how to keep going.",
    when: "After a breakup, loss, disappointment, or emotional difficulty.",
    positions: [
      { id: "wound", name: "What still hurts", prompt: "The part that still needs acknowledgment." },
      { id: "healing", name: "What is healing", prompt: "Evidence that recovery is already underway." },
      { id: "path", name: "How to keep going", prompt: "A kind next step that does not force speed." },
    ],
  },
  path: {
    id: "path",
    name: "Relationship & Future Path",
    blurb: "The connection now, possible directions, and what supports both people.",
    when: "You are asking about a relationship's possible future or mutual readiness.",
    positions: [
      { id: "now", name: "The connection now", prompt: "How the bond feels and functions at present." },
      { id: "you_work", name: "What you can work on", prompt: "Your side of the dynamic — actions and attitude within your control." },
      { id: "space", name: "Space & respect", prompt: "How space, timing, and respect may matter." },
      { id: "possible", name: "A possible path", prompt: "One direction the relationship could take if both people are ready. Not a prediction." },
      { id: "support", name: "What supports both", prompt: "Habits or attitudes that would help whichever path unfolds." },
    ],
  },
  celtic: {
    id: "celtic",
    name: "Celtic Cross",
    blurb: "Ten cards: a cross for the situation, a staff for you.",
    when: "One layered question you can sit with. Too much for a yes or no.",
    positions: [
      { id: "heart", name: "Present", prompt: "The center of the situation right now." },
      { id: "cross", name: "Challenge", prompt: "The challenge or opposing force laid across the heart." },
      { id: "root", name: "Foundation", prompt: "What lies underneath — root, habit, or distant past." },
      { id: "recent", name: "Recent past", prompt: "What is passing out of the picture." },
      { id: "aim", name: "Aspiration", prompt: "What you are reaching for, consciously or not." },
      { id: "near", name: "Near future", prompt: "What is approaching if the current pattern holds." },
      { id: "self", name: "Self", prompt: "How you are meeting this — your stance." },
      { id: "house", name: "Environment", prompt: "Other people, place, and outside pressure." },
      { id: "hope", name: "Hopes and fears", prompt: "What you want and what you dread, often the same card." },
      { id: "outcome", name: "Outcome", prompt: "A likely landing if you keep the current course. You can still turn." },
    ],
  },
};

export const SPREAD_LIST = Object.values(SPREADS);
