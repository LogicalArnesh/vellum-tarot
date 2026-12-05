# ORACLYS

Professional mystical & self-discovery web app: tarot, numerology, sun astrology, oracle, dreams, moon calendar, compatibility, journal, and AI follow-up.

Reflective tools for insight and entertainment. **Not medical, legal, financial, or crisis advice. Not a scientific predictor.**

**Live:** https://vellum-tarot.vercel.app/

---

## Features

| Area | What it does |
|------|----------------|
| **Tarot Studio** | 78-card deck, Fisher–Yates shuffle, upright/reversed, classic spreads |
| **AI interpretation** | Position-aware narrative, conclusion, mood %, outlook (`/api/interpret`) |
| **Reports** | Download PDF, copy text, **email with PDF** (`/api/send-report`) |
| **Journal** | Save readings locally and optionally to Turso |
| **Encyclopedia** | Searchable 78-card meanings |
| **Numerology** | Life Path, Expression, Soul Urge, Personality, Birthday, Personal Year (11 / 22 / 33) |
| **Astrology** | Tropical Sun sign only — does not invent Moon/Rising without time + place + ephemeris |
| **Oracle** | Original 24-card reflective deck |
| **Compatibility** | Symbolic sun + life-path notes (not a score) |
| **Moon / Daily / Dreams / AI Chat** | Phase calendar, daily card, dream reflection, follow-up chat |

AI **never** chooses the cards. It only interprets cards already drawn.

---

## Stack

- Static frontend: `index.html`, `public/`, `src/`
- Vercel serverless APIs: `api/`
- Optional DB: Turso (libSQL over HTTPS)
- Optional email: SMTP (Gmail app password supported)

---

## Environment variables (Vercel)

```text
OPENAI_API_KEY=
XAI_API_KEY=              # optional fallback
SMTP_USER=                # or GMAIL_USER
SMTP_PASS=                # or GMAIL_APP_PASSWORD
SMTP_FROM=                # optional
TURSO_DATABASE_URL=       # libsql://...
TURSO_AUTH_TOKEN=
```

Without SMTP, the rest of the app still works; email returns a clear configuration error.

---

## Local development

```bash
npm test
npx serve -l 4173 .
```

API routes (`/api/*`) run on Vercel. For full AI/email locally, use `vercel dev` with the env vars above.

---

## How a tarot reading works

1. Enter an open question  
2. Choose a spread (or use **Suggest a spread**)  
3. Draw — unique cards, random orientation  
4. Server interprets positions (`/api/interpret`)  
5. Optional: Ask AI · Download PDF · Email PDF · Save to journal  

---

## Project layout

```text
index.html
public/app.js          # tarot UI, ambient bar, email send
public/share.js        # client PDF / text export
public/styles.css
public/modules/universe.js
src/deck.js draw.js spreads.js
src/numerology.js astrology.js oracle.js moon.js …
api/interpret.js analyse-question.js ask.js
api/send-report.js journal.js dream.js db.js visit.js
tests/draw.test.js
vercel.json
```

---

## Deploy

Already configured for Vercel (`vercel.json` → output `.`).

1. Push to `main`  
2. Set env vars in the Vercel project  
3. Redeploy  

To rename this GitHub repo: **Settings → General → Repository name** (e.g. `oraclys`).

---

## Tests

```bash
npm test
```

Covers deck size, uniqueness, orientation mapping, and repeated three-card draws.

---

## License

MIT — see `LICENSE`.

© ORACLYS · Reflective tools only
