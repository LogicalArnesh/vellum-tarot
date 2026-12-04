import { DECK } from "./deck.js";

export function allCards() {
  return DECK.map((c) => ({
    id: c.id, name: c.name, arcana: c.arcana, suit: c.suit || null,
    upright: c.upright, reversed: c.reversed, keywords: c.keywords || [],
  }));
}

export function getCard(idOrName) {
  const q = String(idOrName || "").toLowerCase().trim();
  return DECK.find((c) => c.id === q) || DECK.find((c) => c.name.toLowerCase() === q) || DECK.find((c) => c.name.toLowerCase().includes(q)) || null;
}

export function searchCards(query) {
  const q = String(query || "").toLowerCase().trim();
  if (!q) return allCards();
  return DECK.filter((c) => {
    const hay = [c.name, c.arcana, c.suit, c.upright, c.reversed, ...(c.keywords || [])].filter(Boolean).join(" ").toLowerCase();
    return hay.includes(q);
  }).map((c) => ({ id: c.id, name: c.name, arcana: c.arcana, suit: c.suit || null, upright: c.upright, reversed: c.reversed }));
}

export function byArcana(kind) {
  return DECK.filter((c) => String(c.arcana).toLowerCase() === String(kind || "").toLowerCase());
}

export function bySuit(suit) {
  return DECK.filter((c) => String(c.suit || "").toLowerCase() === String(suit || "").toLowerCase());
}
