export const ORACLE_DECK = [
  { id: "threshold", name: "Threshold", blurb: "A door is already ajar.", prompt: "What small step would count as walking through?" },
  { id: "ember", name: "Ember", blurb: "Warmth remains under ash.", prompt: "What still glows when the noise dies down?" },
  { id: "mist", name: "Mist", blurb: "Not everything needs to be sharp today.", prompt: "Where can you allow soft edges?" },
  { id: "root", name: "Root", blurb: "Quiet work underground.", prompt: "What are you feeding that no one sees?" },
  { id: "tide", name: "Tide", blurb: "Pull and return.", prompt: "What is arriving, and what is leaving on its own?" },
  { id: "mirror", name: "Mirror", blurb: "A familiar face, a new angle.", prompt: "What are you noticing about yourself right now?" },
  { id: "key", name: "Key", blurb: "Access, not force.", prompt: "What unlocks when you stop pushing?" },
  { id: "lantern", name: "Lantern", blurb: "Enough light for the next few steps.", prompt: "What is the next honest step — not the whole path?" },
  { id: "seed", name: "Seed", blurb: "Potential without performance.", prompt: "What deserves patience more than pressure?" },
  { id: "bridge", name: "Bridge", blurb: "Connection across a gap.", prompt: "Where is a small gesture of repair possible?" },
  { id: "stone", name: "Stone", blurb: "Weight that steadies.", prompt: "What boundary would make you kinder, not colder?" },
  { id: "wind", name: "Wind", blurb: "Movement you cannot hold.", prompt: "What are you being asked to release?" },
  { id: "harbor", name: "Harbor", blurb: "A place to rest the hull.", prompt: "Where can you safely dock for a while?" },
  { id: "spark", name: "Spark", blurb: "A beginning, not a blaze.", prompt: "What idea is asking for one concrete action?" },
  { id: "veil", name: "Veil", blurb: "Mystery without threat.", prompt: "What are you allowed not to know yet?" },
  { id: "path", name: "Path", blurb: "Worn by walking.", prompt: "Which ordinary habit is already shaping your future?" },
  { id: "well", name: "Well", blurb: "Depth available on request.", prompt: "What question deserves more silence than answer?" },
  { id: "feather", name: "Feather", blurb: "Lightness with intention.", prompt: "Where can effort become easier without becoming careless?" },
  { id: "compass", name: "Compass", blurb: "Orientation, not destination.", prompt: "What value do you want to face toward this week?" },
  { id: "garden", name: "Garden", blurb: "Tended over time.", prompt: "What are you growing that needs weeding?" },
  { id: "echo", name: "Echo", blurb: "Something returns differently.", prompt: "What old pattern is showing up in a new room?" },
  { id: "flame", name: "Flame", blurb: "Clarity that costs fuel.", prompt: "What truth is worth the warmth and the ash?" },
  { id: "river", name: "River", blurb: "Continues whether watched or not.", prompt: "Where is life already moving without your micromanagement?" },
  { id: "star", name: "Star", blurb: "A fixed point for navigation.", prompt: "What hope is quiet but consistent?" },
];
function shuffle(items, random = Math.random) {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
export function drawOracle(count = 1, random = Math.random) {
  const n = Math.min(Math.max(1, count), ORACLE_DECK.length);
  const order = shuffle(ORACLE_DECK, random);
  const positions = n === 1 ? ["Focus"] : n === 3 ? ["Situation", "Guidance", "Open door"] : Array.from({ length: n }, (_, i) => `Card ${i + 1}`);
  return order.slice(0, n).map((card, i) => ({ position: positions[i], ...card }));
}
export function dailyOracle(dayKey = new Date().toISOString().slice(0, 10)) {
  let seed = 0;
  for (let i = 0; i < dayKey.length; i++) seed = (seed * 33 + dayKey.charCodeAt(i)) >>> 0;
  return { dayKey, ...ORACLE_DECK[seed % ORACLE_DECK.length] };
}
