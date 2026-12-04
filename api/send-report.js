/**
 * Professional Vellum tarot report email + themed multi-section PDF.
 * Env: SMTP_USER, SMTP_PASS (Gmail app password), optional SMTP_FROM
 */
import tls from "tls";

const USER = process.env.SMTP_USER || process.env.GMAIL_USER || "";
const PASS = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "";
const FROM = process.env.SMTP_FROM || USER || "vellum@nexus.ai";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pdfEscape(s) {
  return String(s || "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "?");
}

function wrapLines(text, max = 78) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

function buildThemedPdf(payload) {
  const {
    question, spreadName, draws = [], name, interpretation, conclusion,
    positivity = 50, negativity = 50, futureOutlook, advice, charts,
  } = payload;

  const pageW = 612, pageH = 792, margin = 40;
  const contentW = pageW - margin * 2;
  const rgb = (r, g, b) => `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
  const C = {
    bg: rgb(20, 17, 14), surface: rgb(30, 25, 20), surface2: rgb(42, 35, 28),
    border: rgb(58, 49, 40), primary: rgb(176, 137, 104), accent: rgb(215, 196, 163),
    fg: rgb(243, 234, 223), muted: rgb(179, 163, 148),
    pos: rgb(120, 160, 120), neg: rgb(180, 110, 90),
  };
  const rect = (x, y, w, h, fill) => `${fill} rg ${x} ${y} ${w} ${h} re f`;
  const textAt = (x, y, size, color, str) =>
    `BT /F1 ${size} Tf ${color} rg ${x} ${y} Td (${pdfEscape(str)}) Tj ET`;
  const multi = (x, y, size, color, lines, leading = 13) => {
    if (!lines.length) return "";
    const p = [`BT /F1 ${size} Tf ${color} rg ${x} ${y} Td ${leading} TL`];
    lines.forEach((line, i) => p.push(i === 0 ? `(${pdfEscape(line)}) Tj` : `T* (${pdfEscape(line)}) Tj`));
    p.push("ET");
    return p.join("\n");
  };
  const moodBar = (x, y, w, h, pct, fill) => {
    const p = Math.min(100, Math.max(0, Number(pct) || 0));
    const filled = (p / 100) * w;
    return [rect(x, y, w, h, C.surface2), filled > 0 ? rect(x, y, filled, h, fill) : ""].filter(Boolean).join("\n");
  };

  const blocks = [];
  blocks.push({ type: "header" });
  blocks.push({ type: "meta", name: name || "", date: new Date().toUTCString(), spread: spreadName || "Custom", question: question || "" });
  blocks.push({ type: "mood", pos: Math.round(Number(positivity) || 0), neg: Math.round(Number(negativity) || 0) });
  blocks.push({ type: "section", title: "THE CARDS" });
  draws.forEach((d, i) => {
    blocks.push({
      type: "card", index: i + 1, position: d.position || `Seat ${i + 1}`,
      name: d.cardName || "Card", orient: d.reversed ? "Reversed" : "Upright",
      meaningLines: wrapLines(d.meaning || "", 78),
    });
  });
  if (interpretation) {
    blocks.push({ type: "section", title: "HOW THE CARDS SPEAK" });
    blocks.push({ type: "body", lines: wrapLines(interpretation, 82) });
  }
  if (conclusion) {
    blocks.push({ type: "section", title: "IN SIMPLE WORDS" });
    blocks.push({ type: "highlight", lines: wrapLines(conclusion, 78) });
  }
  if (futureOutlook) {
    blocks.push({ type: "section", title: "LOOKING AHEAD" });
    blocks.push({ type: "body", lines: wrapLines(futureOutlook, 82) });
  }
  if (advice) {
    blocks.push({ type: "section", title: "A POSSIBLE NEXT STEP" });
    blocks.push({ type: "body", lines: wrapLines(advice, 82) });
  }
  blocks.push({ type: "footer" });

  const pages = [];
  let ops = [];
  let y = pageH - margin;
  const flush = () => { if (ops.length) pages.push(ops.join("\n")); ops = []; y = pageH - margin; };
  const need = (space) => {
    if (y - space < margin + 36) {
      flush();
      ops.push(rect(margin, pageH - 28, contentW, 2, C.primary));
      y = pageH - 48;
    }
  };

  for (const b of blocks) {
    if (b.type === "header") {
      need(70);
      ops.push(rect(0, pageH - 64, pageW, 64, C.surface));
      ops.push(rect(0, pageH - 66, pageW, 3, C.primary));
      ops.push(textAt(margin, pageH - 32, 18, C.accent, "VELLUM"));
      ops.push(textAt(margin + 90, pageH - 30, 10, C.muted, "TAROT REFLECTION REPORT"));
      ops.push(textAt(pageW - margin - 140, pageH - 30, 9, C.muted, "Nexus AI · Symbolic guidance"));
      y = pageH - 80;
    } else if (b.type === "meta") {
      need(80);
      if (b.name) { ops.push(textAt(margin, y, 10, C.fg, `For  ${b.name}`)); y -= 14; }
      ops.push(textAt(margin, y, 9, C.muted, `Date  ${b.date}`)); y -= 14;
      ops.push(textAt(margin, y, 9, C.muted, `Spread  ${b.spread}`)); y -= 16;
      if (b.question) {
        ops.push(textAt(margin, y, 9, C.primary, "Question")); y -= 13;
        const qLines = wrapLines(b.question, 82);
        ops.push(multi(margin, y, 10, C.fg, qLines, 13));
        y -= qLines.length * 13 + 14;
      } else y -= 8;
    } else if (b.type === "mood") {
      need(78);
      ops.push(rect(margin, y - 62, contentW, 70, C.surface));
      ops.push(textAt(margin + 12, y - 14, 11, C.accent, "Mood of the table"));
      ops.push(textAt(margin + 12, y - 28, 8, C.muted, "Relative energy in this spread only"));
      ops.push(textAt(margin + 12, y - 44, 9, C.fg, "Encouraging"));
      ops.push(moodBar(margin + 100, y - 50, 280, 10, b.pos, C.pos));
      ops.push(textAt(margin + 390, y - 44, 9, C.fg, `${b.pos}%`));
      ops.push(textAt(margin + 12, y - 60, 9, C.fg, "Caution"));
      ops.push(moodBar(margin + 100, y - 66, 280, 10, b.neg, C.neg));
      ops.push(textAt(margin + 390, y - 60, 9, C.fg, `${b.neg}%`));
      y -= 80;
    } else if (b.type === "section") {
      need(28);
      ops.push(rect(margin, y - 4, contentW, 1.2, C.border)); y -= 18;
      ops.push(textAt(margin, y, 10, C.primary, b.title)); y -= 16;
    } else if (b.type === "card") {
      const boxH = 28 + b.meaningLines.length * 12 + 10;
      need(boxH + 8);
      ops.push(rect(margin, y - boxH, contentW, boxH, C.surface));
      ops.push(rect(margin, y - boxH, 4, boxH, C.primary));
      ops.push(textAt(margin + 14, y - 14, 9, C.primary, `${b.index}. ${b.position}`));
      ops.push(textAt(margin + 14, y - 28, 11, C.fg, `${b.name}  ·  ${b.orient}`));
      if (b.meaningLines.length) ops.push(multi(margin + 14, y - 42, 9, C.muted, b.meaningLines, 12));
      y -= boxH + 10;
    } else if (b.type === "highlight") {
      const boxH = 16 + b.lines.length * 13 + 12;
      need(boxH + 6);
      ops.push(rect(margin, y - boxH, contentW, boxH, C.surface2));
      ops.push(multi(margin + 14, y - 18, 10, C.fg, b.lines, 13));
      y -= boxH + 12;
    } else if (b.type === "body") {
      const h = b.lines.length * 13 + 8;
      need(h);
      ops.push(multi(margin, y, 10, C.fg, b.lines, 13));
      y -= h;
    } else if (b.type === "footer") {
      need(50);
      ops.push(rect(margin, y - 4, contentW, 1, C.border)); y -= 18;
      ops.push(multi(margin, y, 8, C.muted, [
        "Disclaimer: Symbolic and subjective. Not medical, legal, or financial advice.",
        "Generated by Vellum · Nexus AI · https://vellum-tarot.vercel.app",
        "For reflection and entertainment only.",
      ], 11));
      y -= 40;
    }
  }
  flush();
  if (!pages.length) pages.push(textAt(margin, pageH / 2, 12, C.fg, "(empty report)"));

  const objects = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const fontId = 3 + pages.length * 2;
  const kids = pages.map((_, i) => 3 + i * 2 + " 0 R").join(" ");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>\nendobj\n`);
  pages.forEach((content, i) => {
    const pageId = 3 + i * 2;
    const contentId = pageId + 1;
    const full = `${rect(0, 0, pageW, pageH, C.bg)}\n${content}`;
    objects.push(`${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>\nendobj\n`);
    objects.push(`${contentId} 0 obj\n<< /Length ${Buffer.byteLength(full, "utf8")} >>\nstream\n${full}\nendstream\nendobj\n`);
  });
  objects.push(`${fontId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xref = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function moodBarHtml(label, pct, color) {
  const p = Math.min(100, Math.max(0, Number(pct) || 0));
  return `<div style="margin:8px 0 12px;">
      <div style="display:flex;justify-content:space-between;font-size:12px;color:#d7c4a3;margin-bottom:4px;">
        <span>${escapeHtml(label)}</span><span>${p}%</span>
      </div>
      <div style="height:10px;background:#2a221c;border-radius:999px;overflow:hidden;">
        <div style="height:100%;width:${p}%;background:${color};border-radius:999px;"></div>
      </div>
    </div>`;
}

function buildBodies(payload) {
  const { question, spreadName, draws = [], name, interpretation, conclusion, positivity = 50, negativity = 50, futureOutlook, advice } = payload;
  const greeting = name ? `Hello ${escapeHtml(name)},` : "Hello,";
  const cardRows = draws.map((d, i) => `
      <tr>
        <td style="padding:14px;border-bottom:1px solid #3a3128;width:28%;vertical-align:top;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#c4a882;">${i + 1}. ${escapeHtml(d.position)}</div>
        </td>
        <td style="padding:14px;border-bottom:1px solid #3a3128;">
          <div style="font-family:Georgia,serif;font-size:17px;color:#f3eadf;">${escapeHtml(d.cardName)}
            <span style="font-size:12px;color:${d.reversed ? "#c4a090" : "#a8c4a0"};"> · ${d.reversed ? "Reversed" : "Upright"}</span>
          </div>
          <div style="font-size:13px;color:#b3a394;line-height:1.5;margin-top:6px;">${escapeHtml(d.meaning)}</div>
        </td>
      </tr>`).join("");

  const html = `<!DOCTYPE html><html><body style="margin:0;background:#140f0c;color:#f3eadf;font-family:Georgia,serif;">
  <div style="max-width:640px;margin:0 auto;padding:28px 20px;">
    <div style="border:1px solid #5c4a38;border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#1c1510 0%,#140f0c 100%);">
      <div style="padding:22px 24px;background:#1a120e;border-bottom:1px solid #3a3128;">
        <div style="font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#c4a882;">Vellum · Nexus AI</div>
        <div style="font-size:26px;margin-top:6px;color:#f6efe6;">Your tarot reflection</div>
        <div style="font-size:13px;color:#a89880;margin-top:6px;">${escapeHtml(spreadName || "Reading")} · symbolic guidance only</div>
      </div>
      <div style="padding:22px 24px;">
        <p style="font-size:15px;line-height:1.55;color:#e8dcc8;">${greeting}</p>
        ${question ? `<p style="font-size:14px;color:#c4b8a4;"><strong style="color:#f3eadf;">Question:</strong> ${escapeHtml(question)}</p>` : ""}
        <h3 style="font-size:13px;letter-spacing:0.14em;text-transform:uppercase;color:#c4a882;margin:22px 0 8px;">Mood of the table</h3>
        ${moodBarHtml("Encouraging energy", positivity, "linear-gradient(90deg,#5a8f6a,#a8c4a0)")}
        ${moodBarHtml("Caution / tension", negativity, "linear-gradient(90deg,#8a4a3a,#c4a090)")}
        <h3 style="font-size:13px;letter-spacing:0.14em;text-transform:uppercase;color:#c4a882;margin:22px 0 8px;">Cards</h3>
        <table style="width:100%;border-collapse:collapse;">${cardRows}</table>
        <h3 style="font-size:13px;letter-spacing:0.14em;text-transform:uppercase;color:#c4a882;margin:22px 0 8px;">Reading</h3>
        <div style="font-size:14px;line-height:1.65;color:#e6d9c6;white-space:pre-wrap;">${escapeHtml(interpretation || "")}</div>
        <div style="margin-top:20px;padding:16px;border-radius:12px;background:#1f1813;border:1px solid #3a3128;">
          <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#c4a882;margin-bottom:8px;">In simple words</div>
          <div style="font-size:15px;line-height:1.55;color:#f3eadf;">${escapeHtml(conclusion || "")}</div>
        </div>
        <div style="margin-top:14px;padding:16px;border-radius:12px;background:#181410;border:1px solid #3a3128;">
          <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#c4a882;margin-bottom:8px;">Looking ahead</div>
          <div style="font-size:14px;line-height:1.55;color:#d7c4a3;">${escapeHtml(futureOutlook || "")}</div>
        </div>
        ${advice ? `<p style="margin-top:16px;font-size:14px;color:#e8dcc8;"><strong>A possible next step:</strong> ${escapeHtml(advice)}</p>` : ""}
        <p style="margin-top:28px;font-size:11px;color:#8a7a68;line-height:1.45;">
          Symbolic and subjective. Not medical, legal, or financial advice. A PDF is attached.
          <br/>© Vellum Tarot · Nexus AI · vellum-tarot.vercel.app
        </p>
      </div>
    </div>
  </div>
</body></html>`;

  const text = [
    "VELLUM · Tarot reflection", greeting.replace(/<[^>]+>/g, ""),
    question ? `Question: ${question}` : "",
    `Encouraging: ${positivity}% · Caution: ${negativity}%`, "",
    interpretation || "", "", "Conclusion: " + (conclusion || ""),
    "Looking ahead: " + (futureOutlook || ""),
    advice ? "Next step: " + advice : "", "",
    "PDF attached. Symbolic only — not a forecast.", "— Vellum · Nexus AI",
  ].filter(Boolean).join("\n");

  return { html, text };
}

function smtpSend({ to, subject, html, text, pdfBuffer, pdfName }) {
  return new Promise((resolve, reject) => {
    if (!PASS || !USER) {
      reject(new Error("Email is not configured on the server (SMTP_USER / SMTP_PASS)."));
      return;
    }
    const socket = tls.connect({ host: "smtp.gmail.com", port: 465, servername: "smtp.gmail.com" }, () => {
      let step = 0;
      let buf = "";
      const mix = `mix_${Date.now()}`;
      const b64pdf = pdfBuffer.toString("base64").replace(/.{76}/g, (m) => m + "\r\n");
      const auth = Buffer.from(`\0${USER}\0${PASS}`).toString("base64");
      const boundary = `----=_Vellum_${Date.now()}`;
      const msg = [
        `From: ${FROM}`, `To: ${to}`, `Subject: ${subject}`,
        "MIME-Version: 1.0",
        `Content-Type: multipart/mixed; boundary="${boundary}"`, "",
        `--${boundary}`,
        "Content-Type: multipart/alternative; boundary=\"alt_" + mix + "\"", "",
        `--alt_${mix}`,
        "Content-Type: text/plain; charset=utf-8", "", text, "",
        `--alt_${mix}`,
        "Content-Type: text/html; charset=utf-8", "", html, "",
        `--alt_${mix}--`, "",
        `--${boundary}`,
        `Content-Type: application/pdf; name="${pdfName}"`,
        "Content-Transfer-Encoding: base64",
        `Content-Disposition: attachment; filename="${pdfName}"`, "",
        b64pdf, "",
        `--${boundary}--`, "",
      ].join("\r\n");

      const cmds = [
        null,
        `EHLO vellum.local\r\n`,
        `AUTH PLAIN ${auth}\r\n`,
        `MAIL FROM:<${USER}>\r\n`,
        `RCPT TO:<${to}>\r\n`,
        `DATA\r\n`,
        msg + "\r\n.\r\n",
        `QUIT\r\n`,
      ];

      socket.on("data", (chunk) => {
        buf += chunk.toString();
        if (buf.includes("\n")) {
          const lines = buf.split("\n");
          buf = lines.pop() || "";
          const last = lines[lines.length - 1] || "";
          const code = parseInt(last.slice(0, 3), 10);
          if (step === 0 && code >= 200) { step = 1; socket.write(cmds[1]); }
          else if (step === 1 && code >= 200) { step = 2; socket.write(cmds[2]); }
          else if (step === 2 && code >= 200) { step = 3; socket.write(cmds[3]); }
          else if (step === 3 && code >= 200) { step = 4; socket.write(cmds[4]); }
          else if (step === 4 && code >= 200) { step = 5; socket.write(cmds[5]); }
          else if (step === 5 && code >= 300) { step = 6; socket.write(cmds[6]); }
          else if (step === 6 && code >= 200) { step = 7; socket.write(cmds[7]); resolve(); socket.end(); }
          else if (code >= 400) { reject(new Error(last)); socket.end(); }
        }
      });
      socket.on("error", reject);
    });
    socket.on("error", reject);
  });
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const to = String(body.email || "").trim();
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({ error: "Valid email required." });
    }
    const draws = Array.isArray(body.draws) ? body.draws.slice(0, 12) : [];
    if (!draws.length) return res.status(400).json({ error: "No cards to report." });
    const payload = {
      question: body.question, spreadName: body.spreadName, draws, name: body.name,
      interpretation: body.interpretation || body.narrative || "",
      conclusion: body.conclusion || "", positivity: body.positivity ?? 50,
      negativity: body.negativity ?? 50, futureOutlook: body.futureOutlook || "",
      advice: body.advice || "", charts: body.charts || null,
    };
    const pdfBuffer = buildThemedPdf(payload);
    const { html, text } = buildBodies(payload);
    const pdfName = `Vellum_Reading_${Date.now()}.pdf`;
    await smtpSend({ to, subject: `Your Vellum reading${payload.spreadName ? ` · ${payload.spreadName}` : ""}`, html, text, pdfBuffer, pdfName });
    return res.status(200).json({ ok: true, message: "Report sent with PDF attachment." });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e).slice(0, 200) });
  }
}
