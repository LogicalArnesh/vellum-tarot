import assert from "node:assert/strict";
import test from "node:test";
import { DECK } from "../src/deck.js";
import { drawSpread, mulberry32, shuffle } from "../src/draw.js";
import { SPREADS } from "../src/spreads.js";

test("deck is the classic 78, each id unique, both meanings present", () => {
  assert.equal(DECK.length, 78);
  assert.equal(new Set(DECK.map((c) => c.id)).size, 78);
  assert.equal(DECK.filter((c) => c.arcana === "major").length, 22);
  assert.equal(DECK.filter((c) => c.arcana === "minor").length, 56);
  for (const card of DECK) {
    assert.ok(card.upright.length > 12, card.name);
    assert.ok(card.reversed.length > 12, card.name);
    assert.notEqual(card.upright, card.reversed);
  }
});

test("shuffle is a permutation and uses the injected random source", () => {
  const once = shuffle(DECK, mulberry32(7)).map((c) => c.id);
  const twice = shuffle(DECK, mulberry32(7)).map((c) => c.id);
  assert.deepEqual(once, twice);
  assert.equal(new Set(once).size, 78);
  assert.notDeepEqual(
    once,
    DECK.map((c) => c.id),
  );
});

test("a spread never repeats a card and maps orientation to the matching meaning", () => {
  for (const spread of Object.values(SPREADS)) {
    const reading = drawSpread(spread.id, "What should I notice?", mulberry32(42));
    assert.equal(reading.draws.length, spread.positions.length);
    const ids = reading.draws.map((d) => d.card.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const draw of reading.draws) {
      assert.equal(draw.meaning, draw.reversed ? draw.card.reversed : draw.card.upright);
      assert.ok(reading.narrative.includes(draw.card.name));
      assert.ok(reading.narrative.includes(draw.position));
    }
  }
});

test("one thousand three-card draws stay unique", () => {
  for (let i = 0; i < 1000; i++) {
    const reading = drawSpread("ppf", "", mulberry32(i + 1));
    const ids = reading.draws.map((d) => d.card.id);
    assert.equal(new Set(ids).size, 3);
  }
});
