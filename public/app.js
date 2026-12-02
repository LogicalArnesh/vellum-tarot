import { SPREAD_LIST } from "../src/spreads.js";
import { drawSpread } from "../src/draw.js";
import { copyReport, downloadReportPdf, downloadReportText } from "./share.js";

const JOURNAL_KEY = "vellum-journal-v1";
const AGE_KEY = "vellum-age-ok";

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
  ageOk: localStorage.getItem(AGE_KEY) === "1",
  spreadLocked: false,
};

const el = {
  question: document.getElementById("question"),
  spreads: document.getElementById("spreads"),
  draw: document.getElementById("draw"),
  table: document.getElementById("table"),
  reading: document.getElementById("reading"),
  journal: document.getElementById("journal"),
  ageGate: document.getElementById("age-gate"),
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
    <h2>How the cards sit together</h2>
    ${r.narrative
      .split("\n\n")
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("")}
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
  if (el.ageGate) el.ageGate.hidden = true;
  if (el.mainApp) el.mainApp.hidden = false;
}

function bindAgeGate() {
  if (state.ageOk) {
    showApp();
    return;
  }
  if (el.ageGate) el.ageGate.hidden = false;
  if (el.mainApp) el.mainApp.hidden = true;
  document.getElementById("age-yes")?.addEventListener("click", () => {
    localStorage.setItem(AGE_KEY, "1");
    state.ageOk = true;
    showApp();
  });
  document.getElementById("age-no")?.addEventListener("click", () => {
    if (el.ageGate) {
      el.ageGate.innerHTML = `<p class="lede">Vellum is for adults (18+). Please come back when you are older, or explore with a trusted adult.</p>`;
    }
  });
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

el.draw?.addEventListener("click", () => {
  state.reading = drawSpread(state.spreadId, state.question);
  state.emailStatus = "";
  state.journal = [state.reading, ...state.journal].slice(0, 6);
  saveJournal();
  renderReading();
  renderJournal();
});

bindAgeGate();
loadJournal();
renderSpreads();
updateDrawLabel();
renderReading();
renderJournal();
