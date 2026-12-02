import { SPREAD_LIST } from "../src/spreads.js";
import { drawSpread, buildCharts } from "../src/draw.js";
import { copyReport, downloadReportPdf, downloadReportText } from "./share.js";

const JOURNAL_KEY = "vellum-journal-v1";
const NOTICE_KEY = "vellum-notice-ok";

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&" + "amp;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;")
    .replace(/"/g, "&" + "quot;")
    .replace(/'/g, "&#" + "39;");
}

const state = {
  spreadId: "ppf",
  question: "",
  reading: null,
  journal: [],
  emailStatus: "",
  noticeOk: localStorage.getItem(NOTICE_KEY) === "1",
  spreadLocked: false,
  aiStatus: "",
  liveContext: {},
  stats: { totalVisits: 0, totalReadings: 0 },
};

const el = {
  question: document.getElementById("question"),
  spreads: document.getElementById("spreads"),
  draw: document.getElementById("draw"),
  table: document.getElementById("table"),
  reading: document.getElementById("reading"),
  journal: document.getElementById("journal"),
  notice: document.getElementById("content-notice"),
  mainApp: document.getElementById("main-app"),
};

function loadJournal() {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (raw) state.journal = JSON.parse(raw);
  } catch {
    state.journal = [];
  }
}

function saveJournal() {
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(state.journal.slice(0, 6)));
}

function renderSpreads() {
  el.spreads.innerHTML = SPREAD_LIST.map(
    (s) => `
    <button type="button" class="spread ${state.spreadId === s.id ? "is-on" : ""}" data-id="${s.id}">
      <span class="spread-name">${s.name} <em>${s.positions.length}</em></span>
      <span class="spread-when">${s.when}</span>
    </button>`,
  ).join("");
  el.spreads.querySelectorAll("[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.spreadId = btn.dataset.id;
      state.spreadLocked = true;
      renderSpreads();
      updateDrawLabel();
    });
  });
}

function updateDrawLabel() {
  const n = SPREAD_LIST.find((s) => s.id === state.spreadId)?.positions.length ?? 3;
  el.draw.textContent = n === 1 ? "Draw a card" : `Draw ${n} cards`;
}

function suggestSpread(question) {
  const q = question.toLowerCase().trim();
  if (!q) return "ppf";
  if (/\b(today|daily|this morning|right now)\b/.test(q) || q.length < 12) return "one";
  if (/\b(or\b|versus|\bvs\b|choose between|which (one|option|path))\b/.test(q)) return "choice";
  if (/\b(text|argument|fight|misunderstand|communicat|talk|silent|ghost)\b/.test(q)) return "voice";
  if (/\b(compatib|between us|our relationship|fit with|work out with)\b/.test(q)) return "bond";
  if (/\b(heal|move on|moving on|breakup|break-up|heartbroken|grief|loss|recover|let go)\b/.test(q)) return "heal";
  if (/\b(career|job|work|boss|interview|promotion|salary|office|studies|exam|school|college|university|study)\b/.test(q)) return "career";
  if (/\b(grow|growth|habit|self[-\s]?esteem|confidence|identity|who am i|inner work)\b/.test(q)) return "growth";
  if (/\b(future (of|with|for)|long[-\s]?term|together long|happy (relationship|future)|will we|could we)\b/.test(q)) return "path";
  if (/\b(love|crush|dating|relationship|partner|boyfriend|girlfriend|husband|wife|romance|marriage)\b/.test(q)) {
    return "heart";
  }
  if (/\b(should i|what do i do|advice|next step)\b/.test(q)) return "soa";
  if (q.length > 180 || /\b(celtic|full picture|everything)\b/.test(q)) return "celtic";
  return "ppf";
}

function suitClass(suit) {
  return `suit-${suit}`;
}

function cardHtml(draw, index) {
  const face = draw.reversed ? "Reversed" : "Upright";
  const src = `./public/cards/${encodeURIComponent(draw.card.id)}.jpg`;
  return `
    <figure class="card-wrap" style="animation-delay:${index * 80}ms">
      <div class="card has-art ${suitClass(draw.card.suit)} ${draw.reversed ? "is-reversed" : ""}" role="img" aria-label="${escapeHtml(draw.card.name)} tarot card, ${face}">
        <img class="card-art ${draw.reversed ? "is-rev" : ""}" src="${src}" alt="${escapeHtml(draw.card.name)}, ${face}" />
        <div class="card-fallback">
          <div class="card-meta"><span>${escapeHtml(face)}</span><span>${escapeHtml(draw.card.arcana)}</span></div>
          <h3 class="card-title">${escapeHtml(draw.card.name)}</h3>
          <p class="card-meaning">${escapeHtml(draw.meaning)}</p>
        </div>
      </div>
      <figcaption>${index + 1}. ${escapeHtml(draw.position)} · ${escapeHtml(draw.card.name)}</figcaption>
    </figure>`;
}

function chartsHtml(charts) {
  if (!charts) return "";
  const { suits, orientation, arcana, themes } = charts;
  const bar = (label, count, total, color) => {
    const pct = total ? Math.round((count / total) * 100) : 0;
    return `<div class="chart-row"><span class="chart-label">${escapeHtml(label)}</span><div class="chart-track"><div class="chart-fill" style="width:${pct}%;background:${color}"></div></div><span class="chart-count">${count}</span></div>`;
  };
  const total = charts.total || 1;
  return `
    <div class="charts-box explain-box">
      <h3>Reading insights</h3>
      <p class="report-hint">Visual summary of the cards that landed. Symbolic only — not success scores.</p>
      <div class="charts-grid">
        <div>
          <p class="chart-title">Suits</p>
          ${bar("Cups", suits.cups || 0, total, "#3d6b8c")}
          ${bar("Swords", suits.swords || 0, total, "#4e5560")}
          ${bar("Wands", suits.wands || 0, total, "#c45c26")}
          ${bar("Pentacles", suits.pentacles || 0, total, "#5d7a40")}
          ${bar("Major", suits.major || 0, total, "#8a6239")}
        </div>
        <div>
          <p class="chart-title">Orientation</p>
          ${bar("Upright", orientation.upright || 0, total, "#a8c4a0")}
          ${bar("Reversed", orientation.reversed || 0, total, "#c4a090")}
          <p class="chart-title" style="margin-top:0.75rem">Arcana</p>
          ${bar("Major", arcana.major || 0, total, "#8a6239")}
          ${bar("Minor", arcana.minor || 0, total, "#b08968")}
        </div>
      </div>
      ${themes && themes.length ? `<p class="explain-pattern"><strong>Themes:</strong> ${escapeHtml(themes.join("; "))}</p>` : ""}
    </div>`;
}

function renderReading() {
  if (!state.reading) {
    el.table.innerHTML = `
      <div class="empty">
        <p class="kicker">THE TABLE IS CLEAR</p>
        <p>Shuffle is Fisher–Yates: every remaining card is equally likely, none repeats, and each card is reversed on a fair coin flip. Readings are symbolic reflections, not scientific forecasts.</p>
      </div>`;
    el.reading.hidden = true;
    return;
  }

  const r = state.reading;
  if (!r.charts) r.charts = buildCharts(r.draws);
  const grid = r.spreadId === "celtic" ? "grid-celtic" : "grid-row";
  el.table.innerHTML = `
    <p class="kicker">${escapeHtml(r.spreadName)}</p>
    <div class="${grid}">
      ${r.draws.map(cardHtml).join("")}
    </div>`;

  const summaryHtml = (r.summary || [])
    .map(
      (s) =>
        `<li><strong>${escapeHtml(s.position)}:</strong> ${escapeHtml(s.text)}</li>`,
    )
    .join("");

  const warn = r.warning
    ? `<p class="warn-banner" role="alert">${escapeHtml(r.warning)}</p>`
    : "";

  const pos = Math.round(Number(r.positivity) || 0);
  const neg = Math.round(Number(r.negativity) || 0);
  const moodBlock =
    r.positivity != null || r.negativity != null
      ? `<div class="explain-box mood-box">
      <h2>Mood of the table</h2>
      <p class="report-hint">Relative energy in this spread only — not a life score or prediction.</p>
      <div class="mood-row"><span>Encouraging</span><div class="mood-track"><div class="mood-fill mood-pos" style="width:${pos}%"></div></div><span class="mood-pct">${pos}%</span></div>
      <div class="mood-row"><span>Caution</span><div class="mood-track"><div class="mood-fill mood-neg" style="width:${neg}%"></div></div><span class="mood-pct">${neg}%</span></div>
    </div>`
      : "";

  const aiBlock = r.aiInterpretation
    ? `<div class="explain-box"><h2>How the cards speak</h2><p class="report-hint">A human reading of the cards already drawn. The model never chooses the cards.</p>${String(r.aiInterpretation)
        .split("\n\n")
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join("")}</div>`
    : state.aiStatus
      ? `<p class="report-status">${escapeHtml(state.aiStatus)}</p>`
      : "";

  const conclusionBlock = r.conclusion
    ? `<div class="explain-box conclusion-box">
      <h2>In simple words</h2>
      <p class="report-hint">The plain takeaway — no jargon.</p>
      <p class="conclusion-text">${escapeHtml(r.conclusion)}</p>
    </div>`
    : "";

  const futureBlock = r.futureOutlook
    ? `<div class="explain-box future-box">
      <h2>Looking ahead</h2>
      <p class="report-hint">Tendencies if patterns continue — not fate. You can still change the path.</p>
      <p>${escapeHtml(r.futureOutlook)}</p>
    </div>`
    : "";

  el.reading.hidden = false;
  el.reading.innerHTML = `
    ${warn}
    <div class="explain-box">
      <h2>What this means for you</h2>
      <p class="report-hint">Plain words. Not a prediction. The cards were random; this only explains the ones that landed.</p>
      ${(r.plain || "")
        .split("\n\n")
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join("")}
    </div>
    ${moodBlock}
    ${aiBlock}
    ${conclusionBlock}
    ${futureBlock}
    <h2>How the cards sit together</h2>
    ${r.narrative
      .split("\n\n")
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("")}
    ${chartsHtml(r.charts)}
    <div class="explain-box">
      <h3>Card by card</h3>
      <ul class="explain-list">${summaryHtml}</ul>
      ${
        r.suitPattern
          ? `<p class="explain-pattern"><strong>Pattern:</strong> ${escapeHtml(r.suitPattern)}</p>`
          : ""
      }
      <p class="explain-advice"><strong>A possible next step:</strong> ${escapeHtml(r.advice || "")}</p>
    </div>
    <p class="disclaimer">Tarot readings are subjective guidance only. They are not 100% accurate and do not replace professional medical, legal, financial, or academic advice. Use words like may / suggests / consider — not fate.</p>
    <div class="report-box">
      <h3>Keep this reading</h3>
      <p class="report-hint">Copy it, download it, or email a PDF. Copy and download work even if email is unavailable.</p>
      <div class="share-actions">
        <button type="button" class="btn btn-ghost" id="copy-report">Copy</button>
        <button type="button" class="btn btn-ghost" id="download-pdf">Download PDF</button>
        <button type="button" class="btn btn-ghost" id="download-txt">Download text</button>
      </div>
      <h3 class="email-title">Email this report</h3>
      <div class="report-fields">
        <input type="text" id="report-name" class="field-input" placeholder="Your name (optional)" maxlength="80" autocomplete="name" />
        <input type="email" id="report-email" class="field-input" placeholder="you@email.com" autocomplete="email" />
        <button type="button" class="btn" id="send-report">Send report</button>
      </div>
      <p class="report-status" id="report-status" role="status">${escapeHtml(state.emailStatus)}</p>
    </div>`;

  el.table.querySelectorAll(".card-art").forEach((img) => {
    img.addEventListener("error", () => {
      img.hidden = true;
      const card = img.closest(".card");
      if (card) card.classList.add("art-missing");
    });
  });

  document.getElementById("copy-report")?.addEventListener("click", async () => {
    try {
      await copyReport(r);
      state.emailStatus = "Copied. You can paste it anywhere.";
    } catch {
      state.emailStatus = "Could not copy. Download the text file instead.";
    }
    const statusEl = document.getElementById("report-status");
    if (statusEl) statusEl.textContent = state.emailStatus;
  });
  document.getElementById("download-pdf")?.addEventListener("click", () => {
    downloadReportPdf(r);
    state.emailStatus = "PDF downloaded.";
    const statusEl = document.getElementById("report-status");
    if (statusEl) statusEl.textContent = state.emailStatus;
  });
  document.getElementById("download-txt")?.addEventListener("click", () => {
    downloadReportText(r);
    state.emailStatus = "Text file downloaded.";
    const statusEl = document.getElementById("report-status");
    if (statusEl) statusEl.textContent = state.emailStatus;
  });

  const sendBtn = document.getElementById("send-report");
  const statusEl = document.getElementById("report-status");
  sendBtn?.addEventListener("click", async () => {
    const email = document.getElementById("report-email")?.value?.trim() || "";
    const name = document.getElementById("report-name")?.value?.trim() || "";
    if (!email) {
      state.emailStatus = "Please enter your email.";
      if (statusEl) statusEl.textContent = state.emailStatus;
      return;
    }
    sendBtn.disabled = true;
    state.emailStatus = "Sending…";
    if (statusEl) statusEl.textContent = state.emailStatus;
    try {
      const res = await fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          question: r.question,
          spreadName: r.spreadName,
          draws: r.draws.map((d) => ({
            position: d.position,
            cardName: d.card.name,
            reversed: d.reversed,
            meaning: d.meaning,
          })),
          summary: r.summary,
          advice: r.advice,
          plain: r.plain,
          charts: r.charts,
          aiInterpretation: r.aiInterpretation || "",
          interpretation: r.aiInterpretation || r.narrative || "",
          conclusion: r.conclusion || "",
          positivity: r.positivity ?? 50,
          negativity: r.negativity ?? 50,
          futureOutlook: r.futureOutlook || "",
          advice: r.advice || "",
          charts: r.charts || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send.");
      state.emailStatus = data.message || "Sent. Check inbox and spam.";
    } catch (err) {
      state.emailStatus = err instanceof Error ? err.message : "Could not send.";
    }
    if (statusEl) statusEl.textContent = state.emailStatus;
    sendBtn.disabled = false;
  });
}

function renderJournal() {
  if (!state.journal.length) {
    el.journal.innerHTML = "";
    return;
  }
  el.journal.innerHTML = `
    <h2>Kept on this device</h2>
    <ul>
      ${state.journal
        .map(
          (item, i) => `
        <li>
          <button type="button" data-j="${i}">
            <strong>${escapeHtml(item.spreadName)}</strong>
            <span>${escapeHtml(item.question || item.draws.map((d) => d.card.name).join(" · "))}</span>
          </button>
        </li>`,
        )
        .join("")}
    </ul>`;
  el.journal.querySelectorAll("[data-j]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.reading = state.journal[Number(btn.dataset.j)];
      state.emailStatus = "";
      renderReading();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function showApp() {
  if (el.notice) el.notice.hidden = true;
  if (el.mainApp) el.mainApp.hidden = false;
}

function bindNotice() {
  if (state.noticeOk) {
    showApp();
    return;
  }
  if (el.notice) el.notice.hidden = false;
  if (el.mainApp) el.mainApp.hidden = true;
  document.getElementById("notice-continue")?.addEventListener("click", () => {
    localStorage.setItem(NOTICE_KEY, "1");
    state.noticeOk = true;
    showApp();
  });
}

async function tryAiInterpretation(reading) {
  state.aiStatus = "Listening to the cards…";
  renderReading();
  try {
    const res = await fetch("/api/interpret", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: reading.question,
        spreadName: reading.spreadName,
        draws: (reading.draws || []).map((d) => ({
          position: d.position,
          cardName: d.card?.name || d.cardName,
          reversed: d.reversed,
          meaning: d.meaning,
        })),
        context: state.liveContext || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Interpretation failed");
    reading.aiInterpretation = data.narrative || data.interpretation || "";
    reading.conclusion = data.conclusion || reading.conclusion || "";
    reading.positivity = data.positivity ?? reading.positivity;
    reading.negativity = data.negativity ?? reading.negativity;
    reading.futureOutlook = data.futureOutlook || "";
    if (data.advice) reading.advice = data.advice;
    state.aiStatus = "";
    // persist for share when DB is configured
    try {
      const saveRes = await fetch("/api/save-reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: reading.question,
          spreadName: reading.spreadName,
          draws: reading.draws,
          interpretation: reading.aiInterpretation,
          conclusion: reading.conclusion,
          positivity: reading.positivity,
          negativity: reading.negativity,
          futureOutlook: reading.futureOutlook,
          advice: reading.advice,
          charts: reading.charts,
          context: state.liveContext || {},
        }),
      });
      const saveData = await saveRes.json();
      if (saveData?.shareToken) {
        reading.shareToken = saveData.shareToken;
        reading.sharePath = saveData.sharePath;
      }
    } catch {
      /* optional */
    }
    renderReading();
  } catch (e) {
    state.aiStatus = "Could not reach the interpretation service. Local reading still stands.";
    renderReading();
  }
}

el.question?.addEventListener("input", () => {
  state.question = el.question.value;
  if (!state.spreadLocked) {
    state.spreadId = suggestSpread(state.question);
    renderSpreads();
    updateDrawLabel();
  }
});

document.getElementById("suggest-spread")?.addEventListener("click", () => {
  state.spreadLocked = false;
  state.spreadId = suggestSpread(state.question);
  renderSpreads();
  updateDrawLabel();
});

el.draw?.addEventListener("click", async () => {
  state.reading = drawSpread(state.spreadId, state.question);
  // provisional mood until /api/interpret returns
  {
    const draws = state.reading.draws || [];
    let pos = 0, neg = 0;
    for (const d of draws) {
      if (d.reversed) { neg += 1.1; pos += 0.35; }
      else { pos += 1; neg += 0.25; }
    }
    const tot = pos + neg || 1;
    state.reading.positivity = Math.round((pos / tot) * 100);
    state.reading.negativity = Math.round((neg / tot) * 100);
    state.reading.conclusion = state.reading.conclusion || "";
    state.reading.futureOutlook = state.reading.futureOutlook || "";
  }
  state.emailStatus = "";
  state.aiStatus = "";
  state.journal = [state.reading, ...state.journal].slice(0, 6);
  saveJournal();
  renderReading();
  renderJournal();
  tryAiInterpretation(state.reading);
});

bindNotice();
loadJournal();
renderSpreads();
updateDrawLabel();
renderReading();
renderJournal();

/* Live ambient context + visitor pulse */
function sessionId() {
  let id = localStorage.getItem("vellum-sid");
  if (!id) {
    id = "s_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("vellum-sid", id);
  }
  return id;
}

async function measureNetSpeed() {
  const t0 = performance.now();
  try {
    await fetch("/api/visit", { method: "GET", cache: "no-store" });
    const ms = Math.max(1, performance.now() - t0);
    return { latencyMs: Math.round(ms), label: ms < 120 ? "swift" : ms < 350 ? "steady" : "slow" };
  } catch {
    return { latencyMs: null, label: "unknown" };
  }
}

async function loadLiveContext() {
  const net = await measureNetSpeed();
  let place = {};
  try {
    const geo = await fetch("https://ipapi.co/json/", { cache: "no-store" });
    if (geo.ok) {
      const g = await geo.json();
      place = {
        city: g.city,
        region: g.region,
        country: g.country_name,
        latitude: g.latitude,
        longitude: g.longitude,
      };
    }
  } catch { /* optional */ }

  let weather = {};
  try {
    if (place.latitude != null) {
      const wurl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code`;
      const wr = await fetch(wurl, { cache: "no-store" });
      if (wr.ok) {
        const w = await wr.json();
        weather = {
          temperatureC: w.current?.temperature_2m,
          weatherCode: w.current?.weather_code,
        };
      }
    }
  } catch { /* optional */ }

  const hour = new Date().getHours();
  const mood =
    hour < 6 ? "quiet night" : hour < 12 ? "morning light" : hour < 18 ? "daylight focus" : "evening wind-down";

  state.liveContext = {
    place: [place.city, place.region, place.country].filter(Boolean).join(", "),
    city: place.city,
    country: place.country,
    weather: weather.temperatureC != null ? `${weather.temperatureC}°C` : "",
    temperatureC: weather.temperatureC,
    mood,
    net: net,
  };

  // record visit
  try {
    const res = await fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: sessionId(),
        country: place.country,
        city: place.city,
      }),
    });
    const data = await res.json();
    if (data) state.stats = { totalVisits: data.totalVisits || 0, totalReadings: data.totalReadings || 0 };
  } catch { /* optional */ }

  renderAmbientBar();
}

function renderAmbientBar() {
  const bar = document.getElementById("ambient-bar");
  if (!bar) return;
  const c = state.liveContext || {};
  const parts = [];
  if (c.place) parts.push(c.place);
  if (c.weather) parts.push(c.weather);
  if (c.mood) parts.push(c.mood);
  if (c.net?.latencyMs != null) parts.push(`${c.net.latencyMs} ms · ${c.net.label}`);
  if (state.stats?.totalVisits) parts.push(`${state.stats.totalVisits} visits`);
  bar.textContent = parts.join("  ·  ");
}

document.documentElement.classList.add("has-pulse");
loadLiveContext();

