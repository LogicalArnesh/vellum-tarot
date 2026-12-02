import { SPREAD_LIST } from "../src/spreads.js";
import { drawSpread } from "../src/draw.js";

const JOURNAL_KEY = "vellum-journal-v1";

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """)
    .replace(/'/g, "&#39;");
}

const state = {
  spreadId: "ppf",
  question: "",
  reading: null,
  journal: [],
  emailStatus: "",
};

const el = {
  question: document.getElementById("question"),
  spreads: document.getElementById("spreads"),
  draw: document.getElementById("draw"),
  table: document.getElementById("table"),
  reading: document.getElementById("reading"),
  journal: document.getElementById("journal"),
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
      renderSpreads();
      updateDrawLabel();
    });
  });
}

function updateDrawLabel() {
  const n = SPREAD_LIST.find((s) => s.id === state.spreadId)?.positions.length ?? 3;
  el.draw.textContent = n === 1 ? "Draw a card" : `Draw ${n} cards`;
}

function suitClass(suit) {
  return `suit-${suit}`;
}

function cardHtml(draw, index) {
  const face = draw.reversed ? "Reversed" : "Upright";
  return `
    <figure class="card-wrap" style="animation-delay:${index * 80}ms">
      <div class="card ${suitClass(draw.card.suit)} ${draw.reversed ? "is-reversed" : ""}">
        <div class="card-meta"><span>${escapeHtml(face)}</span><span>${escapeHtml(draw.card.arcana)}</span></div>
        <h3 class="card-title">${escapeHtml(draw.card.name)}</h3>
        <p class="card-meaning">${escapeHtml(draw.meaning)}</p>
      </div>
      <figcaption>${index + 1}. ${escapeHtml(draw.position)}</figcaption>
    </figure>`;
}

function renderReading() {
  if (!state.reading) {
    el.table.innerHTML = `
      <div class="empty">
        <p class="kicker">THE TABLE IS CLEAR</p>
        <p>Shuffle is Fisher–Yates: every remaining card is equally likely, none repeats, and each card is reversed on a fair coin flip.</p>
      </div>`;
    el.reading.hidden = true;
    return;
  }

  const grid = state.reading.spreadId === "celtic" ? "grid-celtic" : "grid-row";
  el.table.innerHTML = `
    <p class="kicker">${escapeHtml(state.reading.spreadName)}</p>
    <div class="${grid}">
      ${state.reading.draws.map(cardHtml).join("")}
    </div>`;

  el.reading.hidden = false;
  el.reading.innerHTML = `
    <h2>Reading</h2>
    ${state.reading.narrative
      .split("\n\n")
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("")}
    <p class="disclaimer">Symbolic and subjective — a reflective tool, not a scientific predictor. Not for medical, legal, financial, academic, or high-stakes decisions.</p>
    <div class="report-box">
      <h3>Email this report</h3>
      <p class="report-hint">We send a professional copy (with PDF) from Nexus AI to your inbox. Optional name appears in the greeting and on the PDF.</p>
      <div class="report-fields">
        <input type="text" id="report-name" class="field-input" placeholder="Your name (optional)" maxlength="80" />
        <input type="email" id="report-email" class="field-input" placeholder="you@email.com" required />
        <button type="button" class="btn" id="send-report">Send report</button>
      </div>
      <p class="report-status" id="report-status" role="status">${escapeHtml(state.emailStatus)}</p>
    </div>`;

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
          question: state.reading.question,
          spreadName: state.reading.spreadName,
          draws: state.reading.draws.map((d) => ({
            position: d.position,
            cardName: d.card.name,
            reversed: d.reversed,
            meaning: d.meaning,
          })),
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

el.question.addEventListener("input", () => {
  state.question = el.question.value;
});

el.draw.addEventListener("click", () => {
  state.reading = drawSpread(state.spreadId, state.question);
  state.emailStatus = "";
  state.journal = [state.reading, ...state.journal].slice(0, 6);
  saveJournal();
  renderReading();
  renderJournal();
});

loadJournal();
renderSpreads();
updateDrawLabel();
renderReading();
renderJournal();
