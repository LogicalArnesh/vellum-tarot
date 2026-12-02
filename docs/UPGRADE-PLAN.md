# Vellum Upgrade Plan — AI-Assisted Tarot Reflection Platform

This document captures the recommended evolution of Vellum.  
**Source**: Detailed product review of the main-branch repository.  
**Goal**: Evolve into an AI-assisted interpretation and reflection platform without rebuilding the card engine from scratch.

## Current state (as of review)

| Area              | Current implementation                          |
|-------------------|-------------------------------------------------|
| Tarot deck        | 78 cards with upright/reversed meanings         |
| Card drawing      | Fisher–Yates shuffle, without replacement       |
| Spread detection  | Basic keyword/regex matching (`suggestSpread`)  |
| Spreads           | 8 existing spreads                              |
| Interpretation    | Rule-based JavaScript                           |
| Reading history   | Local storage, last 6 readings                  |
| PDF               | Basic, text-based PDF generator                 |
| Email             | SMTP endpoint with PDF attachment               |
| AI                | No actual AI model integration found            |

Relevant files: `public/app.js`, `src/draw.js`, `src/spreads.js`, `public/share.js`, `api/send-report.js`.

## Priority order for implementation

| Priority | Upgrade                                      | Status / Notes |
|----------|----------------------------------------------|----------------|
| 1        | Proper AI question detection                 | Requires server-side API key |
| 2        | Correct spread selection and card count      | Partially improved |
| 3        | AI interpretation + personalised suggestions | Requires server-side API key |
| 4        | Possible-outcome analysis                    | After AI interpretation |
| 5        | Graphs and visual reading insights           | Client-side charts |
| 6        | Professional PDF redesign                    | Unified report generator |
| 7        | Share links, email improvements, history     | Needs storage layer for links |
| 8        | Animations and premium UI                    | Progressive enhancement |

## 1. Automatic question intelligence

Upgrade `suggestSpread()` (and later replace with AI) to detect:

- **Category**: Love, friendship, career, studies, personal growth, decisions
- **Question intent**: Advice, future possibilities, timing, compatibility, explanation
- **Question tone**: Positive, negative, neutral, mixed
- **Reading tone**: Encouraging, challenging, mixed, uncertain
- **People involved**: Asking person, partner, friend, family member
- **Timeframe**: Today, near future, long-term, unspecified
- **Complexity**: Simple vs multiple connected questions

Example detection for a relationship question should surface a “Relationship & Future Path” style spread.

**Important**: AI must interpret the cards that were already drawn by the fair Fisher–Yates engine. The model never chooses the cards.

## 2. Expanded intelligent spreads

Keep existing spreads and add:

- Daily Reflection (already present as “Card of the day”)
- Past, Present, Future
- Situation, Obstacle, Advice
- Love & Relationship
- Compatibility
- Communication
- Choice A vs Choice B
- Career & Studies
- Personal Growth
- Healing & Moving Forward
- Relationship & Future Path
- Celtic Cross

**Rule**: Number of cards, position names, and interpretation must always match the selected spread definition. The engine already enforces this via `SPREADS[spreadId].positions`.

## 3. Hybrid AI architecture (recommended)

```
User enters question
        ↓
AI question analyser  →  Category · Intent · Tone · People · Timeframe
        ↓
Spread selection (or user override)
        ↓
Existing Vellum card engine  →  Fisher–Yates · Draw · Orientation
        ↓
AI interpretation engine  →  Connects drawn cards + positions + question
        ↓
Complete reading  →  Summary · Possible paths · Advice · Charts · Export
```

- Model API key stays on the server only.
- Never expose keys in browser JavaScript.

## 4. Graphs and visual analytics

Show (never as fake success percentages):

- Suit distribution (Cups / Swords / Wands / Pentacles)
- Card orientation (Upright vs Reversed)
- Major vs Minor Arcana
- Theme analysis (repeated themes)

Qualitative labels only: Encouraging themes · Mixed/conditional · Challenging · Areas needing reflection.

## 5. Professional PDF report

One consistent branded multi-page report used for download and email:

1. Vellum logo, title, date
2. Original question + detected category
3. Selected spread + all positions
4. Card images + orientation + meanings
5. Overall interpretation
6. Possible outcomes & conditions
7. Personalised suggestions / next steps
8. Charts / theme analysis
9. Reflection questions
10. Disclaimer, page numbers, branding

## 6. Sharing & history

| Feature          | Suggested implementation                  |
|------------------|-------------------------------------------|
| Download PDF     | Branded multi-page report                 |
| Download TXT     | Complete reading                          |
| Share            | Native device sharing                     |
| Copy             | Formatted reading                         |
| Shareable link   | Private reading URL (requires storage)    |
| Email            | Professional HTML + PDF                   |
| Reading history  | Reopen / download / share old readings    |
| Delete history   | User-controlled                           |

Current `/api/send-report.js` already supports email + PDF. Improve generation, add rate limiting, validation, and origin checks.

## 7. Personalised suggestions (AI)

When the question involves named people, produce a dedicated section focused on what the *asker* can work on (communication, space, mutual readiness, healthy habits). Never claim to know another person’s private thoughts or diagnose their emotional state.

## 8. Age / content notice

Replace the hard 18+ age gate with a clear content notice. The app is non-explicit reflection material.

## What you (the repo owner) still need to provide

1. **AI provider choice** and API key  
   - Recommended: xAI Grok, OpenAI, or Anthropic.  
   - Add as environment variable on the server (e.g. `XAI_API_KEY` or `OPENAI_API_KEY`). Never commit the key.

2. **Backend hosting**  
   - Current `api/send-report.js` is serverless-friendly (Vercel/Netlify).  
   - Same place can host the new `/api/interpret` and `/api/analyse-question` endpoints.

3. **Storage for shareable links** (optional but recommended)  
   - Vercel KV, Upstash Redis, Supabase, or a simple database.  
   - Without it, shareable links cannot be permanent.

4. **Card art licensing**  
   - Confirm you have rights to the images in `public/cards/`.  
   - Prefer public-domain or properly licensed Rider–Waite style art.

5. **Branding assets**  
   - Logo / wordmark for the professional PDF.

6. **Decision on age gate**  
   - Soft content notice vs keep hard gate.

## Implementation notes

- Expanded spread list and improved keyword heuristics are the next code changes.
- Clear separation between the fair card engine and any future AI interpretation layer must be maintained.
- Documentation of the hybrid architecture is the source of truth for contributors.

**This plan does not change the core guarantee**: cards are drawn fairly by Fisher–Yates; AI only interprets what landed.

---

*Generated from the product review. The original reviewer did not alter any repository files.*
