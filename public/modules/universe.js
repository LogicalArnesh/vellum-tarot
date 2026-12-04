import { buildProfile } from "../../src/numerology.js";
import { moonSnapshot, monthPhases } from "../../src/moon.js";
import { searchCards, getCard } from "../../src/encyclopedia.js";
import { DECK } from "../../src/deck.js";

function esc(s) {
  const map = { "&": "&" + "amp;", "<": "&" + "lt;", ">": "&" + "gt;", '"': "&" + "quot;" };
  return String(s ?? "").replace(/[&<>"]/g, (ch) => map[ch]);
}

function sessionId() {
  let id = localStorage.getItem("vellum-session");
  if (!id) {
    id = "s_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("vellum-session", id);
  }
  return id;
}

const SECTIONS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "tarot", label: "Tarot Studio" },
  { id: "journal", label: "Journal" },
  { id: "encyclopedia", label: "Encyclopedia" },
  { id: "numerology", label: "Numerology" },
  { id: "moon", label: "Moon" },
  { id: "dreams", label: "Dreams" },
  { id: "daily", label: "Daily" },
];

export function initUniverse(root) {
  if (!root) return;
  const nav = root.querySelector("[data-universe-nav]");
  const panels = root.querySelector("[data-universe-panels]");
  if (!nav || !panels) return;

  nav.innerHTML = SECTIONS.map(
    (s) => `<button type="button" class="uni-nav-btn" data-section="${s.id}">${esc(s.label)}</button>`,
  ).join("");

  function show(id) {
    nav.querySelectorAll(".uni-nav-btn").forEach((b) => b.classList.toggle("is-on", b.dataset.section === id));
    panels.querySelectorAll("[data-panel]").forEach((p) => {
      p.hidden = p.dataset.panel !== id;
    });
    const tarotHost = document.getElementById("section-tarot-host");
    if (tarotHost) tarotHost.hidden = id !== "tarot";
    localStorage.setItem("vellum-section", id);
    if (id === "dashboard") renderDashboard(panels.querySelector('[data-panel="dashboard"]'));
    if (id === "journal") renderJournal(panels.querySelector('[data-panel="journal"]'));
    if (id === "encyclopedia") renderEncyclopedia(panels.querySelector('[data-panel="encyclopedia"]'));
    if (id === "numerology") renderNumerology(panels.querySelector('[data-panel="numerology"]'));
    if (id === "moon") renderMoon(panels.querySelector('[data-panel="moon"]'));
    if (id === "dreams") renderDreams(panels.querySelector('[data-panel="dreams"]'));
    if (id === "daily") renderDaily(panels.querySelector('[data-panel="daily"]'));
  }

  nav.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-section]");
    if (btn) show(btn.dataset.section);
  });

  const start = localStorage.getItem("vellum-section") || "tarot";
  show(SECTIONS.some((s) => s.id === start) ? start : "tarot");
}

function renderDashboard(el) {
  if (!el) return;
  const moon = moonSnapshot();
  const journal = safeParse(localStorage.getItem("vellum-journal-v1"), []);
  el.innerHTML = `
    <div class="uni-hero"><p class="kicker">YOUR TABLE</p><h2>Welcome back</h2>
    <p class="lede">A calm desk for tarot, numbers, dreams, and the moon — reflective tools, not forecasts.</p></div>
    <div class="uni-grid">
      <article class="uni-card"><h3>${moon.emoji} ${esc(moon.phase)}</h3><p>${moon.illumination}% lit · ${esc(moon.prompt)}</p></article>
      <article class="uni-card"><h3>Journal</h3><p>${journal.length} local reading${journal.length === 1 ? "" : "s"} saved in this browser.</p></article>
      <article class="uni-card"><h3>Quick paths</h3><p>Open Tarot Studio, Numerology, or Dreams from the navigation above.</p></article>
    </div>
    <p class="uni-note">Analytics only appear when you have saved data — nothing is fabricated.</p>`;
}

async function renderJournal(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">TAROT JOURNAL</p><h2>Saved readings</h2><div id="journal-list">Loading…</div>`;
  const local = safeParse(localStorage.getItem("vellum-journal-v1"), []);
  let remote = [];
  try {
    const res = await fetch("/api/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list", sessionId: sessionId() }),
    });
    const data = await res.json();
    if (data.ok && Array.isArray(data.items)) remote = data.items;
  } catch { /* optional */ }
  const items = [
    ...remote.map((r) => ({ source: "cloud", title: r.title || r.question || "Reading", when: r.createdAt, question: r.question, favourite: r.favourite })),
    ...local.map((r) => ({ source: "local", title: r.spreadName || "Reading", when: r.savedAt, question: r.question, favourite: false })),
  ].slice(0, 40);
  const list = el.querySelector("#journal-list");
  if (!items.length) {
    list.innerHTML = `<div class="uni-empty">No saved readings yet. Complete a spread and press <strong>Save to journal</strong>.</div>`;
    return;
  }
  list.innerHTML = `<ul class="uni-list">${items.map((it) => `<li><strong>${esc(it.title)}</strong><span class="uni-meta">${esc(it.when || "")} · ${it.source}${it.favourite ? " · ★" : ""}</span><span class="uni-sub">${esc((it.question || "").slice(0, 120))}</span></li>`).join("")}</ul>`;
}

function renderEncyclopedia(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">78 CARDS</p><h2>Card encyclopedia</h2>
    <input class="field-input" id="enc-q" placeholder="Search name, suit, keyword…" />
    <div id="enc-results" class="uni-enc-grid"></div>`;
  const paint = () => {
    const q = el.querySelector("#enc-q")?.value || "";
    const rows = searchCards(q).slice(0, 78);
    el.querySelector("#enc-results").innerHTML = rows.map((c) => {
      const full = getCard(c.id) || c;
      return `<article class="uni-enc-card"><h3>${esc(full.name)}</h3>
        <p class="uni-meta">${esc(full.arcana || "")}${full.suit ? " · " + esc(full.suit) : ""}</p>
        <p><strong>Upright</strong> ${esc(full.upright || "")}</p>
        <p><strong>Reversed</strong> ${esc(full.reversed || "")}</p></article>`;
    }).join("");
  };
  el.querySelector("#enc-q")?.addEventListener("input", paint);
  paint();
}

function renderNumerology(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">PYTHAGOREAN</p><h2>Numerology studio</h2>
    <p class="lede">Master numbers 11, 22, 33 are preserved.</p>
    <div class="uni-form">
      <label>Full birth name<input class="field-input" id="num-name" placeholder="Name as on birth records" /></label>
      <label>Birth date<input class="field-input" id="num-date" type="date" /></label>
      <button type="button" class="btn" id="num-go">Reveal profile</button>
    </div><div id="num-out"></div>`;
  el.querySelector("#num-go")?.addEventListener("click", () => {
    const profile = buildProfile({
      fullName: el.querySelector("#num-name")?.value || "",
      birthDate: el.querySelector("#num-date")?.value || "",
    });
    const blocks = Object.values(profile.interpretations || {});
    const out = el.querySelector("#num-out");
    if (!blocks.length) { out.innerHTML = `<p class="uni-empty">Enter a name and/or birth date.</p>`; return; }
    out.innerHTML = `<p class="uni-note">${esc(profile.convention)}</p><div class="uni-grid">${blocks.map((b) =>
      `<article class="uni-card uni-num"><p class="kicker">${esc(b.label)}</p>
       <h3 class="uni-num-reveal">${b.number}</h3><h4>${esc(b.title)}</h4>
       <p>${esc(b.strengths)}</p>
       <p class="uni-sub"><strong>Watch for:</strong> ${esc(b.challenges)}</p>
       <p class="uni-sub"><strong>Work:</strong> ${esc(b.career)}</p></article>`).join("")}</div>`;
  });
}

function renderMoon(el) {
  if (!el) return;
  const now = new Date();
  const snap = moonSnapshot(now);
  const days = monthPhases(now.getFullYear(), now.getMonth());
  el.innerHTML = `<p class="kicker">LUNAR SKY</p><h2>${snap.emoji} ${esc(snap.phase)}</h2>
    <p class="lede">${snap.illumination}% illumination · day ${snap.ageDays} of the mean cycle.</p>
    <p>${esc(snap.prompt)}</p><p class="uni-note">${esc(snap.note)}</p>
    <div class="uni-moon-grid">${days.map((d) => `<div class="uni-moon-day" title="${esc(d.phase)}"><span>${d.day}</span><span>${d.emoji}</span></div>`).join("")}</div>`;
}

function renderDreams(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">NIGHT IMAGES</p><h2>Dream interpreter</h2>
    <p class="lede">Symbolic reflection only — not diagnosis or prophecy.</p>
    <textarea id="dream-text" class="field" rows="6" placeholder="Describe the dream…"></textarea>
    <input class="field-input" id="dream-ctx" placeholder="Optional waking context" style="margin-top:0.5rem" />
    <button type="button" class="btn" id="dream-go">Reflect</button><div id="dream-out"></div>`;
  el.querySelector("#dream-go")?.addEventListener("click", async () => {
    const out = el.querySelector("#dream-out");
    out.innerHTML = `<p class="report-status">Listening…</p>`;
    try {
      const res = await fetch("/api/dream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dreamText: el.querySelector("#dream-text")?.value || "",
          context: el.querySelector("#dream-ctx")?.value || "",
          sessionId: sessionId(),
        }),
      });
      const data = await res.json();
      const symbols = (data.symbols || []).map((s) => `<li><strong>${esc(s.symbol)}</strong> — ${esc((s.meanings || []).join("; "))}</li>`).join("");
      out.innerHTML = `<article class="uni-card"><h3>Reflection</h3>${String(data.interpretation || "").split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}${symbols ? `<ul class="summary-list">${symbols}</ul>` : ""}</article>`;
    } catch {
      out.innerHTML = `<p class="uni-empty">Could not reach the dream service.</p>`;
    }
  });
}

function renderDaily(el) {
  if (!el) return;
  const dayKey = new Date().toISOString().slice(0, 10);
  const cacheKey = "vellum-daily-" + dayKey;
  let payload = safeParse(localStorage.getItem(cacheKey), null);
  if (!payload) {
    let seed = 0;
    for (let i = 0; i < dayKey.length; i++) seed = (seed * 31 + dayKey.charCodeAt(i)) >>> 0;
    const card = DECK[seed % DECK.length];
    const reversed = seed % 2 === 1;
    const moon = moonSnapshot();
    payload = { dayKey, cardName: card.name, reversed, meaning: reversed ? card.reversed : card.upright, moon, prompt: moon.prompt };
    localStorage.setItem(cacheKey, JSON.stringify(payload));
  }
  el.innerHTML = `<p class="kicker">TODAY · ${esc(dayKey)}</p><h2>Daily experiences</h2>
    <div class="uni-grid">
      <article class="uni-card"><h3>Daily card</h3><p class="uni-num-reveal" style="font-size:1.4rem">${esc(payload.cardName)}</p>
        <p class="uni-meta">${payload.reversed ? "Reversed" : "Upright"}</p><p>${esc(payload.meaning)}</p></article>
      <article class="uni-card"><h3>${payload.moon?.emoji || "🌙"} Moon</h3>
        <p>${esc(payload.moon?.phase || "")} · ${payload.moon?.illumination ?? ""}% lit</p><p>${esc(payload.prompt || "")}</p></article>
      <article class="uni-card"><h3>Journal prompt</h3><p>What felt unfinished yesterday — and what is one honest sentence about it?</p></article>
    </div>
    <p class="uni-note">Daily card is stable for this calendar day in this browser (not reshuffled on refresh).</p>`;
}

function safeParse(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
