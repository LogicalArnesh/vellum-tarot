import { SPREAD_LIST } from "../src/spreads.js";
import { drawSpread, buildCharts } from "../src/draw.js";
import { copyReport, downloadReportPdf, downloadReportText } from "./share.js";
import { initUniverse } from "./modules/universe.js";
import { apiFetch, bootAccess } from "./access-client.js";

const JOURNAL_KEY = "vellum-journal-v1";
const NOTICE_KEY = "vellum-notice-ok";

function escapeHtml(s) {
  const map = {
    "&": "&" + "amp;",
    "<": "&" + "lt;",
    ">": "&" + "gt;",
    '"': "&" + "quot;",
    "'": "&#39;",
  };
  return String(s).replace(/[&<>"']/g, (ch) => map[ch]);
}

const state = {
  spreadId: "ppf",
  reading: null,
  journal: [],
  aiStatus: "",
  liveContext: {},
  stats: {},
};

function $(id) {
  return document.getElementById(id);
}

const el = {
  get question() { return $("question"); },
  get spreads() { return $("spreads"); },
  get draw() { return $("draw"); },
  get table() { return $("table"); },
  get reading() { return $("reading"); },
  get journal() { return $("journal"); },
  get analyseHint() { return $("analyse-hint"); },
  get suggestSpread() { return $("suggest-spread"); },
};

function sessionId() {
  let id = localStorage.getItem("vellum-session");
  if (!id) {
    id = "s_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("vellum-session", id);
  }
  return id;
}

function bar(label, value, total, color) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return `<div class="bar-row"><span>${escapeHtml(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div><span>${value}</span></div>`;
}

function chartsHtml(charts) {
  if (!charts) return "";
  const total = charts.total || 1;
  const suits = charts.suits || {};
  const orient = charts.orientation || {};
  const arcana = charts.arcana || {};
  const themes = charts.themes || [];
  return `
    <div class="charts-box explain-box">
      <h3>Reading insights</h3>
      <p class="report-hint">Symbolic counts only — not success scores.</p>
      <div class="charts-grid">
        <div>
          <p class="chart-title">Suits</p>
          ${bar("Cups", suits.cups || 0, total, "#6b9bb8")}
          ${bar("Swords", suits.swords || 0, total, "#8a9bb0")}
          ${bar("Wands", suits.wands || 0, total, "#c4a35a")}
          ${bar("Pentacles", suits.pentacles || 0, total, "#7a9b6b")}
        </div>
        <div>
          <p class="chart-title">Orientation</p>
          ${bar("Upright", orient.upright || 0, total, "#a8c4a0")}
          ${bar("Reversed", orient.reversed || 0, total, "#c4a090")}
          <p class="chart-title" style="margin-top:0.8rem">Arcana</p>
          ${bar("Major", arcana.major || 0, total, "#b08968")}
          ${bar("Minor", arcana.minor || 0, total, "#b08968")}
        </div>
      </div>
      ${themes?.length ? `<p class="explain-pattern"><strong>Themes:</strong> ${escapeHtml(themes.join("; "))}</p>` : ""}
    </div>`;
}

function cardImageSrc(d) {
  const id = d.card?.id || d.cardId || "";
  if (id) return `./public/cards/${id}.jpg`;
  const name = d.card?.name || d.cardName || "";
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return slug ? `./public/cards/${slug}.jpg` : "";
}

function cardHtml(d) {
  const name = d.card?.name || d.cardName || "Card";
  const orient = d.reversed ? "Reversed" : "Upright";
  const src = cardImageSrc(d);
  const img = src
    ? `<img class="card-art ${d.reversed ? "is-rev" : ""}" src="${src}" alt="${escapeHtml(name)}" loading="lazy"
         onerror="this.closest('article')?.classList.add('art-missing')" />`
    : "";
  return `<article class="card has-art ${d.reversed ? "reversed" : ""}">
    ${img}
    <div class="card-fallback">
      <p class="card-pos">${escapeHtml(d.position)}</p>
      <h3 class="card-name">${escapeHtml(name)}</h3>
      <p class="card-orient">${orient}</p>
      <p class="card-meaning">${escapeHtml(d.meaning || "")}</p>
    </div>
    <div class="card-caption">
      <span class="card-pos">${escapeHtml(d.position)}</span>
      <strong class="card-name">${escapeHtml(name)}</strong>
      <span class="card-orient">${orient}</span>
    </div>
  </article>`;
}

function renderReading() {
  const r = state.reading;
  if (!r) {
    if (el.table) el.table.innerHTML = `
      <div class="empty">
        <p class="kicker">THE TABLE IS CLEAR</p>
        <p>Shuffle is Fisher–Yates. Readings are symbolic reflections, not forecasts.</p>
      </div>`;
    if (el.reading) el.reading.hidden = true;
    return;
  }
  const grid = r.spreadId === "celtic" ? "grid-celtic" : "grid-row";
  el.table.innerHTML = `
    <p class="kicker">${escapeHtml(r.spreadName)}</p>
    <div class="${grid}">${r.draws.map(cardHtml).join("")}</div>`;

  const summaryHtml = (r.summary || [])
    .map((s) => `<li><strong>${escapeHtml(s.position)}:</strong> ${escapeHtml(s.text)}</li>`)
    .join("");
  const warn = r.warning ? `<p class="warn-banner" role="alert">${escapeHtml(r.warning)}</p>` : "";
  const pos = Math.round(Number(r.positivity) || 0);
  const neg = Math.round(Number(r.negativity) || 0);
  const moodBlock =
    r.positivity != null || r.negativity != null
      ? `<div class="explain-box mood-box">
      <h2>Mood of the table</h2>
      <p class="report-hint">Relative energy in this spread only — not a life score.</p>
      <div class="mood-row"><span>Encouraging</span><div class="mood-track"><div class="mood-fill mood-pos" style="width:${pos}%"></div></div><span class="mood-pct">${pos}%</span></div>
      <div class="mood-row"><span>Caution</span><div class="mood-track"><div class="mood-fill mood-neg" style="width:${neg}%"></div></div><span class="mood-pct">${neg}%</span></div>
    </div>`
      : "";
  const aiBlock = r.aiInterpretation
    ? `<div class="explain-box"><h2>How the cards speak</h2><p class="report-hint">Position-aware reading of cards already drawn.</p>${String(r.aiInterpretation).split("\n\n").map((p) => `<p>${escapeHtml(p)}</p>`).join("")}</div>`
    : state.aiStatus
      ? `<p class="report-status">${escapeHtml(state.aiStatus)}</p>`
      : "";
  const conclusionBlock = r.conclusion
    ? `<div class="explain-box conclusion-box"><h2>In simple words</h2><p class="conclusion-text">${escapeHtml(r.conclusion)}</p></div>`
    : "";
  const futureBlock = r.futureOutlook
    ? `<div class="explain-box future-box"><h2>Looking ahead</h2><p class="report-hint">Tendencies if patterns continue — not fate.</p><p>${escapeHtml(r.futureOutlook)}</p></div>`
    : "";

  el.reading.hidden = false;
  el.reading.innerHTML = `
    ${warn}
    <div class="explain-box">
      <h2>What this means for you</h2>
      <p class="report-hint">Plain words. The cards were random; this only explains the ones that landed.</p>
      <ul class="summary-list">${summaryHtml}</ul>
    </div>
    ${moodBlock}
    ${chartsHtml(r.charts)}
    ${aiBlock}
    ${conclusionBlock}
    ${futureBlock}
    ${r.advice ? `<div class="explain-box"><h2>A possible next step</h2><p>${escapeHtml(r.advice)}</p></div>` : ""}
    <div class="explain-box ask-box">
      <h2>Ask about this reading</h2>
      <p class="report-hint">Plain-language follow-up. Does not redraw cards.</p>
      <div class="ask-row">
        <input class="field-input" id="ask-input" maxlength="2000" placeholder="e.g. Is this more positive or cautious for my question?" />
        <button type="button" class="btn btn-ghost" id="ask-btn">Ask AI</button>
      </div>
      <div class="ask-answer" id="ask-answer" hidden></div>
    </div>
    <div class="actions email-actions">
      <button type="button" class="btn btn-ghost" id="copy-report">Copy report</button>
      <button type="button" class="btn btn-ghost" id="dl-pdf">Download PDF</button>
      <button type="button" class="btn btn-ghost" id="dl-txt">Download text</button>
      <button type="button" class="btn btn-ghost" id="save-journal">Save to journal</button>
    </div>
    <div class="email-box explain-box">
      <h2>Email this reading</h2>
      <p class="report-hint">Sends a branded HTML email with a PDF attachment.</p>
      <div class="ask-row">
        <input class="field-input" id="email-to" type="email" maxlength="120" placeholder="you@example.com" />
        <button type="button" class="btn" id="email-report">Send email</button>
      </div>
      <p class="analyse-hint" id="email-status"></p>
    </div>`;

  $("copy-report")?.addEventListener("click", async () => {
    try {
      await copyReport(r);
      state.aiStatus = "Report copied.";
    } catch {
      state.aiStatus = "Could not copy.";
    }
  });
  $("dl-pdf")?.addEventListener("click", () => downloadReportPdf(r));
  $("dl-txt")?.addEventListener("click", () => downloadReportText(r));
  $("save-journal")?.addEventListener("click", async () => {
    state.journal.unshift({ ...r, savedAt: new Date().toISOString() });
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(state.journal.slice(0, 40)));
    renderJournal();
    try {
      await apiFetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          sessionId: sessionId(),
          kind: "tarot",
          title: r.spreadName || "Reading",
          question: r.question || "",
          payload: {
            spreadId: r.spreadId,
            draws: r.draws,
            conclusion: r.conclusion,
            positivity: r.positivity,
            negativity: r.negativity,
            futureOutlook: r.futureOutlook,
            aiInterpretation: r.aiInterpretation,
          },
        }),
      });
    } catch { /* optional */ }
  });
  $("email-report")?.addEventListener("click", async () => {
    const status = $("email-status");
    const email = ($("email-to")?.value || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (status) status.textContent = "Enter a valid email address.";
      return;
    }
    if (status) status.textContent = "Sending…";
    try {
      const res = await apiFetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          question: r.question,
          spreadName: r.spreadName,
          draws: r.draws,
          interpretation: r.aiInterpretation,
          conclusion: r.conclusion,
          positivity: r.positivity,
          negativity: r.negativity,
          futureOutlook: r.futureOutlook,
          advice: r.advice,
          charts: r.charts,
        }),
      });
      const data = await res.json();
      if (status) status.textContent = data.ok ? "Sent. Check inbox (and spam)." : (data.error || "Send failed.");
    } catch {
      if (status) status.textContent = "Could not reach the email service.";
    }
  });
  $("ask-btn")?.addEventListener("click", askAboutReading);
}

async function askAboutReading() {
  const input = $("ask-input");
  const out = $("ask-answer");
  if (!input || !out || !state.reading) return;
  const q = input.value.trim();
  if (!q) return;
  out.hidden = false;
  out.textContent = "Thinking…";
  try {
    const res = await apiFetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: q,
        reading: {
          spreadName: state.reading.spreadName,
          question: state.reading.question,
          draws: state.reading.draws,
          conclusion: state.reading.conclusion,
          positivity: state.reading.positivity,
          negativity: state.reading.negativity,
        },
        context: state.liveContext || {},
      }),
    });
    const data = await res.json();
    out.textContent = data.answer || data.error || "No answer returned.";
  } catch (e) {
    out.textContent = "Could not reach the ask endpoint.";
  }
}

function renderSpreads() {
  if (!el.spreads) return;
  el.spreads.innerHTML = SPREAD_LIST.map(
    (s) => `
    <label class="spread-option ${state.spreadId === s.id ? "active" : ""}">
      <input type="radio" name="spread" value="${s.id}" ${state.spreadId === s.id ? "checked" : ""} />
      <span><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.blurb)}</small></span>
    </label>`,
  ).join("");
  el.spreads.querySelectorAll('input[name="spread"]').forEach((inp) => {
    inp.addEventListener("change", () => {
      state.spreadId = inp.value;
      renderSpreads();
      updateDrawLabel();
    });
  });
}

function updateDrawLabel() {
  const s = SPREAD_LIST.find((x) => x.id === state.spreadId);
  const n = s?.positions?.length || 3;
  if (el.draw) el.draw.textContent = `Draw ${n} card${n === 1 ? "" : "s"}`;
}

async function doDraw() {
  const question = (el.question?.value || "").trim();
  const spread = SPREAD_LIST.find((x) => x.id === state.spreadId);
  if (!spread) return;
  if (el.draw) el.draw.disabled = true;
  state.aiStatus = "Drawing…";
  try {
    const drawn = drawSpread(spread.id);
    const charts = buildCharts(drawn.draws);
    state.reading = {
      spreadId: spread.id,
      spreadName: spread.name,
      question,
      draws: drawn.draws,
      summary: drawn.summary,
      charts,
      advice: drawn.advice || "",
      warning: drawn.warning || "",
    };
    renderReading();
    state.aiStatus = "Interpreting…";
    renderReading();
    const res = await apiFetch("/api/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        spreadId: spread.id,
        spreadName: spread.name,
        draws: drawn.draws.map((d) => ({
          position: d.position,
          cardName: d.card?.name || d.cardName,
          cardId: d.card?.id,
          reversed: !!d.reversed,
          meaning: d.meaning,
        })),
        context: state.liveContext || undefined,
      }),
    });
    const data = await res.json();
    if (data) {
      state.reading.aiInterpretation = data.narrative || data.interpretation || "";
      state.reading.conclusion = data.conclusion || "";
      state.reading.positivity = data.positivity;
      state.reading.negativity = data.negativity;
      state.reading.futureOutlook = data.futureOutlook || "";
      state.reading.advice = data.advice || state.reading.advice;
      if (Array.isArray(data.cardNotes)) state.reading.cardNotes = data.cardNotes;
      state.aiStatus = "";
      renderReading();
    }
    try {
      await apiFetch("/api/save-reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId(),
          spreadId: spread.id,
          question,
          positivity: state.reading.positivity,
          negativity: state.reading.negativity,
        }),
      });
    } catch { /* optional */ }
  } catch (e) {
    state.aiStatus = "Draw failed.";
    renderReading();
  } finally {
    if (el.draw) el.draw.disabled = false;
  }
}

async function suggestFromQuestion() {
  const q = (el.question?.value || "").trim();
  if (!q) {
    if (el.analyseHint) el.analyseHint.textContent = "Write a question first.";
    return;
  }
  if (el.analyseHint) el.analyseHint.textContent = "Analysing…";
  try {
    const res = await apiFetch("/api/analyse-question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q }),
    });
    const data = await res.json();
    if (data?.suggestedSpreadId) {
      state.spreadId = data.suggestedSpreadId;
      renderSpreads();
      updateDrawLabel();
      if (el.analyseHint) el.analyseHint.textContent = data.reason || `Suggested: ${data.suggestedSpreadId}`;
    } else if (el.analyseHint) {
      el.analyseHint.textContent = "Could not suggest a spread.";
    }
  } catch {
    if (el.analyseHint) el.analyseHint.textContent = "Analyse endpoint unavailable.";
  }
}

function loadJournal() {
  try {
    state.journal = JSON.parse(localStorage.getItem(JOURNAL_KEY) || "[]");
  } catch {
    state.journal = [];
  }
}

function renderJournal() {
  if (!el.journal) return;
  if (!state.journal.length) {
    el.journal.innerHTML = "";
    return;
  }
  el.journal.innerHTML = `
    <h2>Journal</h2>
    <ul class="journal-list">
      ${state.journal
        .slice(0, 12)
        .map(
          (j) =>
            `<li><strong>${escapeHtml(j.spreadName || "")}</strong> — ${escapeHtml((j.question || "").slice(0, 80))}<br/><small>${escapeHtml(j.savedAt || "")}</small></li>`,
        )
        .join("")}
    </ul>`;
}

function bindNotice() {
  const gate = $("content-notice");
  const main = $("main-app");
  const btn = $("notice-continue");
  if (localStorage.getItem(NOTICE_KEY) === "1") {
    if (gate) gate.hidden = true;
    if (main) main.hidden = false;
  }
  btn?.addEventListener("click", () => {
    localStorage.setItem(NOTICE_KEY, "1");
    if (gate) gate.hidden = true;
    if (main) main.hidden = false;
  });
}

async function measureNetSpeed() {
  const t0 = performance.now();
  try {
    await fetch("/api/visit", { method: "OPTIONS" });
    const ms = Math.round(performance.now() - t0);
    return { latencyMs: ms, label: ms < 200 ? "fast" : ms < 500 ? "ok" : "slow" };
  } catch {
    return { latencyMs: null, label: "offline" };
  }
}

function weatherLabel(code, tempC) {
  const map = { 0: "clear", 1: "mainly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 61: "rain", 71: "snow", 95: "storm" };
  const w = map[code] || "mixed sky";
  return tempC != null ? `${Math.round(tempC)}°C · ${w}` : w;
}

async function loadLiveContext() {
  const net = await measureNetSpeed();
  let place = {};
  try {
    const geo = await fetch("https://ipapi.co/json/", { cache: "no-store" });
    if (geo.ok) {
      const g = await geo.json();
      place = { city: g.city, region: g.region, country: g.country_name, latitude: g.latitude, longitude: g.longitude };
    }
  } catch { /* optional */ }
  let weather = {};
  try {
    if (place.latitude != null) {
      const wurl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code`;
      const wr = await fetch(wurl, { cache: "no-store" });
      if (wr.ok) {
        const w = await wr.json();
        weather = { temperatureC: w.current?.temperature_2m, weatherCode: w.current?.weather_code };
      }
    }
  } catch { /* optional */ }
  const hour = new Date().getHours();
  const mood = hour < 6 ? "quiet night" : hour < 12 ? "morning light" : hour < 18 ? "daylight focus" : "evening wind-down";
  state.liveContext = {
    place: [place.city, place.region, place.country].filter(Boolean).join(", "),
    city: place.city,
    country: place.country,
    weather: weather.temperatureC != null ? weatherLabel(weather.weatherCode, weather.temperatureC) : "",
    temperatureC: weather.temperatureC,
    mood,
    net,
  };
  try {
    const res = await fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sessionId(), country: place.country, city: place.city }),
    });
    const data = await res.json();
    if (data) state.stats = { totalVisits: data.totalVisits || 0, totalReadings: data.totalReadings || 0, configured: data.configured };
  } catch { /* optional */ }
  renderAmbientBar();
}

function renderAmbientBar() {
  const barEl = document.getElementById("ambient-bar");
  if (!barEl) return;
  const c = state.liveContext || {};
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const chips = [];
  chips.push(`<span class="chip chip-time" title="Local device time (live)">${escapeHtml(time)}</span>`);
  if (c.place) chips.push(`<span class="chip chip-place" title="Approximate location from IP">${escapeHtml(c.place)}</span>`);
  if (c.weather) chips.push(`<span class="chip chip-weather" title="Open-Meteo current temperature">${escapeHtml(c.weather)}</span>`);
  if (c.mood) chips.push(`<span class="chip chip-mood" title="Time-of-day mood cue">${escapeHtml(c.mood)}</span>`);
  if (c.net?.latencyMs != null) {
    const ok = c.net.latencyMs < 400;
    chips.push(`<span class="chip ${ok ? "chip-ok" : "chip-warn"}" title="API round-trip latency">${c.net.latencyMs} ms · ${escapeHtml(c.net.label)}</span>`);
  }
  if (state.stats?.configured === false) {
    chips.push(`<span class="chip chip-warn" title="Turso env not set on server">DB offline</span>`);
  } else if (state.stats?.totalVisits != null) {
    chips.push(`<span class="chip chip-ok" title="Turso visitor counter · live">${state.stats.totalVisits} visits · linked</span>`);
  } else {
    chips.push(`<span class="chip chip-ok" title="Database reachable">DB live</span>`);
  }
  barEl.innerHTML = `<div class="chip-row">${chips.join("")}</div>`;
}

setInterval(() => {
  if (document.getElementById("ambient-bar")) renderAmbientBar();
}, 1000);

document.documentElement.classList.add("has-pulse");
loadLiveContext();

function startStudio() {
  try {
    initUniverse(document.getElementById("universe-root"));
  } catch (e) {
    console.warn("universe", e);
  }
  loadJournal();
  renderSpreads();
  updateDrawLabel();
  renderReading();
  renderJournal();
}

bindNotice();
(async () => {
  const unlocked = await bootAccess(NOTICE_KEY, startStudio);
  if (unlocked) startStudio();
})();

el.draw?.addEventListener("click", doDraw);
el.suggestSpread?.addEventListener("click", suggestFromQuestion);
