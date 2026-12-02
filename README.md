# Vellum — a reflective tarot table

Interactive **Rider–Waite–Smith style** 78-card reader for reflection and entertainment.
**Not a scientific predictor.** Popularity is not evidence of validity.

**Repo:** [github.com/LogicalArnesh/vellum-tarot](https://github.com/LogicalArnesh/vellum-tarot)

## What works

| Rule | Implementation |
|------|----------------|
| Full deck | 22 Major + 56 Minor = **78** unique cards |
| Fair shuffle | **Fisher–Yates** on a deck copy each draw |
| No duplicates | Cards drawn without replacement |
| Orientation | Each card upright/reversed with **p = 0.5** |
| Meanings | Orientation selects upright or reversed text |
| Spreads | Daily · PPF · Situation/Obstacle/Advice · Love · Compatibility · Communication · Choice · Career · Growth · Healing · Relationship Path · Celtic Cross |
| Insights | Suit, orientation, and Major/Minor charts (symbolic counts only) |
| AI | Optional server-side interpretation (`/api/interpret`) — model never chooses cards |
| Reports | Copy, TXT, multi-page PDF, email with PDF attachment |

Automated tests in `tests/draw.test.js` cover uniqueness, orientation mapping, and 1 000 three-card draws.

## How tarot is used (practice, not prediction)

1. **Frame an open question** — “What do I need to understand about X?” works better than yes/no.
2. **Pick a spread that matches depth** — three cards for a situation; Celtic Cross for one layered question you will sit with.
3. **Shuffle and deal** — in this app, Fisher–Yates does the shuffle; each seat gets one unique card.
4. **Read position first, then the card** — the same card means different things as “Past” vs “Advice”.
5. **Read the line as one sentence** — shared suits (Cups = feeling, Swords = thought, Wands = will, Pentacles = material) are a thread.
6. **Reversals** — often read as blocked, delayed, inward, or excessive versions of the upright theme — not automatic “bad”.

This app is a **mirror for reflection**. It is not medical, legal, or financial advice.

## Run locally

```bash
# logic tests
npm test

# static server (any static host works)
npx serve -l 4173 .
# open http://localhost:4173
```

No build step. Open `index.html` via a local static server (ES modules need HTTP).

## API endpoints (serverless)

| Path | Purpose |
|------|---------|
| `POST /api/send-report` | Email HTML + PDF (needs `SMTP_USER`, `SMTP_PASS`) |
| `POST /api/interpret` | AI or fallback interpretation of drawn cards (`XAI_API_KEY` or `OPENAI_API_KEY`) |
| `POST /api/analyse-question` | Category / intent / suggested spread (rule-based; AI-ready) |

Keys stay on the server only. Without AI keys, interpretation falls back to structured plain-language text.

## Project layout

```
src/deck.js      # 78 cards, upright + reversed
src/spreads.js   # position templates + prompts
src/draw.js      # Fisher–Yates + drawSpread + charts + narrative
public/app.js    # UI, notice, charts, AI hooks
public/share.js  # copy / PDF / text reports
public/styles.css
api/send-report.js
api/interpret.js
api/analyse-question.js
tests/draw.test.js
index.html
```

## License

MIT. Card **names** and deck **structure** follow the classic 1909 Rider–Waite tradition (public domain in many jurisdictions). Meanings in this repo are **original short reflections**, not a copy of a modern guidebook. Do not use copyrighted modern card art without a license.
