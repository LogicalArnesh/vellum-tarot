import { buildProfile } from "../../src/numerology.js";
import { moonSnapshot, monthPhases } from "../../src/moon.js";
import { searchCards, getCard } from "../../src/encyclopedia.js";
import { DECK } from "../../src/deck.js";
import { buildSunProfile } from "../../src/astrology.js";
import { drawOracle, dailyOracle, ORACLE_DECK } from "../../src/oracle.js";
import { compareProfiles } from "../../src/compatibility.js";

function esc(s) {
  const map = { "&": "&" + "amp;", "<": "&" + "lt;", ">": "&" + "gt;", '"': "&" + "quot;" };
  return String(s ?? "").replace(/[&<>"]/g, (ch) => map[ch]);
}
function sessionId() {
  let id = localStorage.getItem("vellum-session");
  if (!id) { id = "s_" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("vellum-session", id); }
  return id;
}
function safeParse(raw, fallback) { try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } }

const SECTIONS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "tarot", label: "Tarot Studio" },
  { id: "journal", label: "Journal" },
  { id: "encyclopedia", label: "Encyclopedia" },
  { id: "numerology", label: "Numerology" },
  { id: "astrology", label: "Astrology" },
  { id: "oracle", label: "Oracle" },
  { id: "compatibility", label: "Compatibility" },
  { id: "moon", label: "Moon" },
  { id: "dreams", label: "Dreams" },
  { id: "daily", label: "Daily" },
  { id: "chat", label: "AI Chat" },
];

export function initUniverse(root) {
  if (!root) return;
  const nav = root.querySelector("[data-universe-nav]");
  const panels = root.querySelector("[data-universe-panels]");
  if (!nav || !panels) return;
  nav.innerHTML = SECTIONS.map((s) => `<button type="button" class="uni-nav-btn" data-section="${s.id}">${esc(s.label)}</button>`).join("");
  function show(id) {
    nav.querySelectorAll(".uni-nav-btn").forEach((b) => b.classList.toggle("is-on", b.dataset.section === id));
    panels.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== id; });
    const tarotHost = document.getElementById("section-tarot-host");
    if (tarotHost) tarotHost.hidden = id !== "tarot";
    localStorage.setItem("vellum-section", id);
    const map = {
      dashboard: renderDashboard, journal: renderJournal, encyclopedia: renderEncyclopedia,
      numerology: renderNumerology, astrology: renderAstrology, oracle: renderOracle,
      compatibility: renderCompatibility, moon: renderMoon, dreams: renderDreams,
      daily: renderDaily, chat: renderChat,
    };
    if (map[id]) map[id](panels.querySelector(`[data-panel="${id}"]`));
  }
  nav.addEventListener("click", (e) => { const btn = e.target.closest("[data-section]"); if (btn) show(btn.dataset.section); });
  const start = localStorage.getItem("vellum-section") || "tarot";
  show(SECTIONS.some((s) => s.id === start) ? start : "tarot");
}

function renderDashboard(el) {
  if (!el) return;
  const moon = moonSnapshot();
  const journal = safeParse(localStorage.getItem("vellum-journal-v1"), []);
  el.innerHTML = `<div class="uni-hero"><p class="kicker">YOUR TABLE</p><h2>Welcome back</h2>
    <p class="lede">Tarot, numbers, stars, dreams, and the moon — reflective tools, not forecasts.</p></div>
    <div class="uni-grid">
      <article class="uni-card"><h3>${moon.emoji} ${esc(moon.phase)}</h3><p>${moon.illumination}% lit · ${esc(moon.prompt)}</p></article>
      <article class="uni-card"><h3>Journal</h3><p>${journal.length} local reading(s) saved.</p></article>
      <article class="uni-card"><h3>Modules</h3><p>Use the nav for Tarot, Numerology, Astrology, Oracle, Compatibility, Dreams, Daily, and AI Chat.</p></article>
    </div>`;
}
async function renderJournal(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">JOURNAL</p><h2>Saved readings</h2><div id="journal-list">Loading…</div>`;
  const local = safeParse(localStorage.getItem("vellum-journal-v1"), []);
  let remote = [];
  try {
    const res = await fetch("/api/journal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "list", sessionId: sessionId() }) });
    const data = await res.json();
    if (data.ok && Array.isArray(data.items)) remote = data.items;
  } catch {}
  const items = [...remote.map((r) => ({ title: r.title || r.question || "Reading", when: r.createdAt, question: r.question, source: "cloud" })),
    ...local.map((r) => ({ title: r.spreadName || "Reading", when: r.savedAt, question: r.question, source: "local" }))].slice(0, 40);
  const list = el.querySelector("#journal-list");
  list.innerHTML = items.length ? `<ul class="uni-list">${items.map((it) => `<li><strong>${esc(it.title)}</strong><span class="uni-meta">${esc(it.when || "")} · ${it.source}</span><span class="uni-sub">${esc((it.question || "").slice(0, 120))}</span></li>`).join("")}</ul>`
    : `<div class="uni-empty">No saved readings yet.</div>`;
}
function renderEncyclopedia(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">78 CARDS</p><h2>Encyclopedia</h2><input class="field-input" id="enc-q" placeholder="Search…" /><div id="enc-results" class="uni-enc-grid"></div>`;
  const paint = () => {
    el.querySelector("#enc-results").innerHTML = searchCards(el.querySelector("#enc-q")?.value || "").slice(0, 78).map((c) => {
      const full = getCard(c.id) || c;
      return `<article class="uni-enc-card"><h3>${esc(full.name)}</h3><p class="uni-meta">${esc(full.arcana || "")}${full.suit ? " · " + esc(full.suit) : ""}</p>
        <p><strong>Upright</strong> ${esc(full.upright || "")}</p><p><strong>Reversed</strong> ${esc(full.reversed || "")}</p></article>`;
    }).join("");
  };
  el.querySelector("#enc-q")?.addEventListener("input", paint); paint();
}
function renderNumerology(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">PYTHAGOREAN</p><h2>Numerology</h2>
    <div class="uni-form"><label>Full name<input class="field-input" id="num-name" /></label>
    <label>Birth date<input class="field-input" id="num-date" type="date" /></label>
    <button type="button" class="btn" id="num-go">Reveal</button></div><div id="num-out"></div>`;
  el.querySelector("#num-go")?.addEventListener("click", () => {
    const profile = buildProfile({ fullName: el.querySelector("#num-name")?.value || "", birthDate: el.querySelector("#num-date")?.value || "" });
    const blocks = Object.values(profile.interpretations || {});
    el.querySelector("#num-out").innerHTML = blocks.length
      ? `<p class="uni-note">${esc(profile.convention)}</p><div class="uni-grid">${blocks.map((b) => `<article class="uni-card"><p class="kicker">${esc(b.label)}</p><h3 class="uni-num-reveal">${b.number}</h3><h4>${esc(b.title)}</h4><p>${esc(b.strengths)}</p></article>`).join("")}</div>`
      : `<p class="uni-empty">Enter a name and/or birth date.</p>`;
  });
}
function renderAstrology(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">TROPICAL SUN</p><h2>Astrology</h2>
    <p class="lede">Sun sign only unless time+place+ephemeris are available — we never invent Moon/Rising.</p>
    <div class="uni-form"><label>Birth date<input class="field-input" id="ast-date" type="date" /></label>
    <label>Birth time (optional)<input class="field-input" id="ast-time" type="time" /></label>
    <label>Place (optional)<input class="field-input" id="ast-place" /></label>
    <button type="button" class="btn" id="ast-go">Build profile</button></div><div id="ast-out"></div>`;
  el.querySelector("#ast-go")?.addEventListener("click", () => {
    const p = buildSunProfile({ birthDate: el.querySelector("#ast-date")?.value, birthTime: el.querySelector("#ast-time")?.value, birthPlace: el.querySelector("#ast-place")?.value });
    if (!p.sun) { el.querySelector("#ast-out").innerHTML = `<p class="uni-empty">Enter a birth date.</p>`; return; }
    const s = p.sun;
    el.querySelector("#ast-out").innerHTML = `<div class="uni-grid"><article class="uni-card"><h3 class="uni-num-reveal" style="font-size:1.5rem">${esc(s.name)}</h3>
      <p class="uni-meta">${esc(s.dates)} · ${esc(s.element)} · ${esc(s.modality)}</p><p>${esc(s.style)}</p>
      <p class="uni-sub"><strong>Strengths:</strong> ${esc(s.strengths)}</p></article>
      <article class="uni-card"><h3>Limits</h3><ul class="summary-list">${p.limitations.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></article></div>`;
  });
}
function renderOracle(el) {
  if (!el) return;
  const d = dailyOracle();
  el.innerHTML = `<p class="kicker">ORACLE · ${ORACLE_DECK.length}</p><h2>Oracle studio</h2>
    <article class="uni-card"><h3>Daily · ${esc(d.name)}</h3><p>${esc(d.blurb)}</p><p class="uni-sub">${esc(d.prompt)}</p></article>
    <div class="actions" style="margin-top:1rem"><button type="button" class="btn" id="or-1">Draw 1</button>
    <button type="button" class="btn btn-ghost" id="or-3">Draw 3</button></div><div id="or-out" style="margin-top:1rem"></div>`;
  const paint = (n) => {
    el.querySelector("#or-out").innerHTML = `<div class="uni-grid">${drawOracle(n).map((c) => `<article class="uni-card"><p class="kicker">${esc(c.position)}</p><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><p class="uni-sub">${esc(c.prompt)}</p></article>`).join("")}</div>`;
  };
  el.querySelector("#or-1")?.addEventListener("click", () => paint(1));
  el.querySelector("#or-3")?.addEventListener("click", () => paint(3));
}
function renderCompatibility(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">REFLECTIVE</p><h2>Compatibility</h2>
    <div class="uni-form"><label>Name A<input class="field-input" id="c-na" /></label><label>Birth A<input class="field-input" id="c-da" type="date" /></label>
    <label>Name B<input class="field-input" id="c-nb" /></label><label>Birth B<input class="field-input" id="c-db" type="date" /></label>
    <button type="button" class="btn" id="c-go">Compare</button></div><div id="c-out"></div>`;
  el.querySelector("#c-go")?.addEventListener("click", () => {
    const r = compareProfiles({ nameA: el.querySelector("#c-na")?.value || "A", nameB: el.querySelector("#c-nb")?.value || "B", birthDateA: el.querySelector("#c-da")?.value, birthDateB: el.querySelector("#c-db")?.value });
    el.querySelector("#c-out").innerHTML = `<article class="uni-card"><h3>${esc(r.nameA)} · ${esc(r.nameB)}</h3>
      ${r.sun ? `<p><strong>Sun:</strong> ${esc(r.sun.a)} & ${esc(r.sun.b)}</p><p>${esc(r.sun.elements)}</p>` : ""}
      ${r.numerology ? `<p><strong>Life Path:</strong> ${r.numerology.a.number} · ${r.numerology.b.number}</p><p>${esc(r.numerology.reflection)}</p>` : ""}
      <ul class="summary-list">${r.prompts.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
      <p class="uni-note">${esc(r.disclaimer)}</p></article>`;
  });
}
function renderMoon(el) {
  if (!el) return;
  const now = new Date(); const snap = moonSnapshot(now); const days = monthPhases(now.getFullYear(), now.getMonth());
  el.innerHTML = `<p class="kicker">LUNAR</p><h2>${snap.emoji} ${esc(snap.phase)}</h2>
    <p>${snap.illumination}% · day ${snap.ageDays}</p><p>${esc(snap.prompt)}</p><p class="uni-note">${esc(snap.note)}</p>
    <div class="uni-moon-grid">${days.map((d) => `<div class="uni-moon-day" title="${esc(d.phase)}"><span>${d.day}</span><span>${d.emoji}</span></div>`).join("")}</div>`;
}
function renderDreams(el) {
  if (!el) return;
  el.innerHTML = `<p class="kicker">DREAMS</p><h2>Dream interpreter</h2>
    <textarea id="dream-text" class="field" rows="5" placeholder="Describe the dream…"></textarea>
    <input class="field-input" id="dream-ctx" placeholder="Optional context" style="margin-top:0.5rem" />
    <button type="button" class="btn" id="dream-go">Reflect</button><div id="dream-out"></div>`;
  el.querySelector("#dream-go")?.addEventListener("click", async () => {
    const out = el.querySelector("#dream-out"); out.innerHTML = `<p class="report-status">Listening…</p>`;
    try {
      const res = await fetch("/api/dream", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dreamText: el.querySelector("#dream-text")?.value || "", context: el.querySelector("#dream-ctx")?.value || "", sessionId: sessionId() }) });
      const data = await res.json();
      const paras = String(data.interpretation || "").split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("");
      out.innerHTML = `<article class="uni-card"><h3>Reflection</h3>${paras}</article>`;
    } catch { out.innerHTML = `<p class="uni-empty">Service unavailable.</p>`; }
  });
}
function renderDaily(el) {
  if (!el) return;
  const dayKey = new Date().toISOString().slice(0, 10);
  const cacheKey = "vellum-daily-" + dayKey;
  let payload = safeParse(localStorage.getItem(cacheKey), null);
  if (!payload) {
    let seed = 0; for (let i = 0; i < dayKey.length; i++) seed = (seed * 31 + dayKey.charCodeAt(i)) >>> 0;
    const card = DECK[seed % DECK.length]; const reversed = seed % 2 === 1; const moon = moonSnapshot();
    payload = { dayKey, cardName: card.name, reversed, meaning: reversed ? card.reversed : card.upright, moon, prompt: moon.prompt };
    localStorage.setItem(cacheKey, JSON.stringify(payload));
  }
  el.innerHTML = `<p class="kicker">TODAY · ${esc(dayKey)}</p><h2>Daily</h2>
    <div class="uni-grid"><article class="uni-card"><h3>${esc(payload.cardName)}</h3><p class="uni-meta">${payload.reversed ? "Reversed" : "Upright"}</p><p>${esc(payload.meaning)}</p></article>
    <article class="uni-card"><h3>${payload.moon?.emoji || "🌙"} ${esc(payload.moon?.phase || "")}</h3><p>${esc(payload.prompt || "")}</p></article></div>
    <p class="uni-note">Stable for this calendar day in this browser.</p>`;
}
function renderChat(el) {
  if (!el) return;
  const key = "vellum-chat-v1";
  let messages = safeParse(localStorage.getItem(key), []);
  const paint = () => {
    el.querySelector("#chat-log").innerHTML = messages.length
      ? messages.map((m) => `<div class="uni-card" style="margin-bottom:0.5rem"><p class="kicker">${esc(m.role)}</p><p>${esc(m.content)}</p></div>`).join("")
      : `<div class="uni-empty">Ask about cards, spreads, or themes.</div>`;
  };
  el.innerHTML = `<p class="kicker">AI</p><h2>Mystic chat</h2><div id="chat-log"></div>
    <div class="uni-form" style="margin-top:1rem"><textarea id="chat-in" class="field" rows="3"></textarea>
    <button type="button" class="btn" id="chat-send">Send</button></div>`;
  paint();
  el.querySelector("#chat-send")?.addEventListener("click", async () => {
    const q = (el.querySelector("#chat-in")?.value || "").trim(); if (!q) return;
    messages.push({ role: "you", content: q }); el.querySelector("#chat-in").value = ""; paint();
    messages.push({ role: "assistant", content: "Thinking…" }); paint();
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, reading: { spreadName: "Open chat", question: q, draws: [] }, context: {} }) });
      const data = await res.json();
      messages = messages.filter((m) => m.content !== "Thinking…");
      messages.push({ role: "assistant", content: data.answer || data.error || "No reply." });
    } catch {
      messages = messages.filter((m) => m.content !== "Thinking…");
      messages.push({ role: "assistant", content: "Could not reach the assistant." });
    }
    messages = messages.slice(-40); localStorage.setItem(key, JSON.stringify(messages)); paint();
  });
}
