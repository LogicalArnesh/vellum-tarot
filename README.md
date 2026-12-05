# ORACLYS

**Professional mystical & self-discovery platform** — tarot, numerology, astrology (sun), oracle, dreams, moon, compatibility, journal, AI chat.

**Not medical/legal/financial advice. Not a scientific predictor.**

Live: https://vellum-tarot.vercel.app/

## How it works

1. **Tarot Studio** — open question → choose orspread → Fisher–Yates draw (no duplicate cards) → upright/reversed → AI interpretation (`/api/interpret`) with conclusion, mood bars, outlook.
2. **Reports** — Download PDF, copy text, or **email** with PDF attachment (`/api/send-report`).
3. **Journal** — save locally and optionally to Turso.
4. **Other modules** — Numerology, Sun astrology, Oracle, Compatibility, Moon, Dreams, Daily card, AI Chat.

AI never chooses the cards. Astrology does not invent Moon/Rising without time + place + ephemeris.

## Email setup (Vercel env)

```
SMTP_USER=your@gmail.com
SMTP_PASS=your_gmail_app_password
SMTP_FROM=your@gmail.com
OPENAI_API_KEY=...
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

## Rename repo to oraclys

GitHub → Settings → General → Repository name → `oraclys`.
Also rename the Vercel project for a matching URL.

Companion repo: https://github.com/LogicalArnesh/oraclys

## License

MIT
