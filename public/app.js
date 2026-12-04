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
  if (/\b(or\b|versus|\bvs\b|choose between|which (one|option|path)|option a|option b b)\b/.test(q)) return "choice";
  if (/\b(heal|move on|moving on|breakup|break-up|heartbroken|grief|loss|recover|let go|closure)\b/.test(q)) return "heal";
  if (/\b(love|crush|dating|relationship|partner|boyfriend|girlfriend|husband|wife|romance|marriage|soulmate|feelings for)\b/.test(q)) {
    if (/\b(future|long[-\s]?term|will we|could we|path|develop|together)\b/.test(q)) return "path";
    if (/\b(compatib|between us|fit with|work out)\b/.test(q)) return "bond";
    if (/\b(text|talk|communicat|argument|silent|ghost)\b/.test(q)) return "voice";
    return "heart";
  }
  if (/\b(compatib|between us|our relationship|fit with|work out with)\b/.test(q)) return "bond";
  if (/\b(text|argument|fight|misunderstand|communicat|talk|silent|ghost)\b/.test(q)) return "voice";
  if (/\b(career|job|work|boss|interview|promotion|salary|office|studies|exam|school|college|university|study)\b/.test(q)) return "career";
  if (/\b(grow|growth|habit|self[-\s]?esteem|confidence|identity|who am i|inner work)\b/.test(q)) return "growth";
  if (/\b(should i|what do i do|advice|next step|how do i)\b/.test(q)) return "soa";
  if (/\b(today|daily|this morning|right now|card of the day)\b/.test(q)) return "one";
  if (q.length > 180 || /\b(celtic|full picture|everything)\b/.test(q)) return "celtic";
  if (q.length < 10) return "one";
  return "ppf";
}

// NOTE: truncated in intermediate attempt - will fix
console.error("Vellum app.js incomplete - redeploy pending");
