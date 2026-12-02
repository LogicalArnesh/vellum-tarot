/**
 * Vercel serverless: professional tarot report email + PDF attachment.
 * SMTP credentials only in env (SMTP_USER, SMTP_PASS).
 */

import tls from "node:tls";

const FROM = process.env.SMTP_USER || "nexusai.production@gmail.com";
const PASS = process.env.SMTP_PASS || "";

function b64(s) {
  return Buffer.from(s, typeof s === "string" ? "utf8" : undefined).toString("base64");
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function ascii(s) {
  return String(s)
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u2014|\u2013/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\n\x20-\x7E]/g, "");
}

function wrapLines(text, width) {
  const out = [];
  for (const raw of ascii(text).split("\n")) {
    if (!raw.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of raw.split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (next.length > width) {
        if (line) out.push(line);
        line = word.length > width ? word.slice(0, width) : word;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/** Multi-page PDF, ASCII only, so a long reading cannot crash the mailer. */
function buildPdf(payload) {
  const { name, question, spreadName, draws, plain, advice } = payload;
  const lines = [];
  lines.push("VELLUM - TAROT READING REPORT");
  lines.push("Powered by Nexus AI");
  lines.push("");
  if (name) lines.push("Prepared for: " + name);
  lines.push("Date: " + new Date().toISOString().slice(0, 10));
  lines.push("");
  lines.push("Question: " + (question || "(none written)"));
  lines.push("Spread: " + (spreadName || ""));
  lines.push("");
  if (plain) {
    lines.push("WHAT THIS MEANS FOR YOU");
    lines.push(plain);
    lines.push("");
  }
  lines.push("CARDS");
  (draws || []).forEach((d, i) => {
    lines.push("");
    lines.push((i + 1) + ". " + d.position);
    lines.push("   " + d.cardName + (d.reversed ? " (Reversed)" : " (Upright)"));
    lines.push("   " + (d.meaning || ""));
  });
  if (advice) {
    lines.push("");
    lines.push("A POSSIBLE NEXT STEP");
    lines.push(advice);
  }
  lines.push("");
  lines.push("Symbolic and subjective. A mirror for reflection, not a forecast.");
  lines.push("Not medical, legal, academic, or financial advice.");
  lines.push("https://vellum-tarot.vercel.app");

  const wrapped = wrapLines(lines.join("\n"), 90);
  const perPage = 46;
  const chunks = [];
  for (let i = 0; i < wrapped.length; i += perPage) chunks.push(wrapped.slice(i, i + perPage));
  if (!chunks.length) chunks.push(["Vellum"]);

  const enc = (t) => String(t).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objects = [];
  const fontId = 3 + chunks.length * 2;
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const kids = chunks.map((_, i) => (3 + i * 2) + " 0 R").join(" ");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [" + kids + "] /Count " + chunks.length + " >>\nendobj\n");
  chunks.forEach((chunk, i) => {
    const pageId = 3 + i * 2;
    const contentId = pageId + 1;
    const body = ["BT", "/F1 11 Tf", "48 760 Td", "14 TL"];
    chunk.forEach((line, idx) => {
      const op = "(" + enc(line) + ") Tj";
      body.push(idx === 0 ? op : "T* " + op);
    });
    body.push("ET");
    const stream = body.join("\n");
    objects.push(
      pageId + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents " +
      contentId + " 0 R /Resources << /Font << /F1 " + fontId + " 0 R >> >> >>\nendobj\n",
    );
    objects.push(contentId + " 0 obj\n<< /Length " + Buffer.byteLength(stream, "utf8") + " >>\nstream\n" + stream + "\nendstream\nendobj\n");
  });
  objects.push(fontId + " 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xref = Buffer.byteLength(pdf, "utf8");
  pdf += "xref\n0 " + (objects.length + 1) + "\n";
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  return Buffer.from(pdf, "utf8");
}

function buildBodies(payload) {
  const { question, spreadName, draws, name } = payload;
  const greeting = name ? `Hello ${escapeHtml(name)},` : "Hello,";
  const rows = (draws || [])
    .map(
      (d, i) => `
      <tr>
        <td style="padding:12px 14px;border-bottom:1px solid #3a3128;vertical-align:top;color:#d7c4a3;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;">${i + 1}. ${escapeHtml(d.position)}</td>
        <td style="padding:12px 14px;border-bottom:1px solid #3a3128;">
          <div style="font-family:Georgia,serif;font-size:16px;color:#f3eadf;margin-bottom:4px;">${escapeHtml(d.cardName)}${d.reversed ? " <span style='color:#c4a090'>(Reversed)</span>" : " <span style='color:#a8c4a0'>(Upright)</span>"}</div>
          <div style="font-size:13px;color:#b3a394;line-height:1.45;">${escapeHtml(d.meaning)}</div>
        </td>
      </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#14110e;color:#f3eadf;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#14110e;padding:28px 12px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#1e1914;border:1px solid #3a3128;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:28px 28px 12px;">
          <div style="font-size:11px;letter-spacing:0.22em;color:#d7c4a3;text-transform:uppercase;">A mirror, not a forecast</div>
          <h1 style="margin:10px 0 0;font-family:Georgia,serif;font-weight:500;font-size:28px;color:#f3eadf;">Vellum reading report</h1>
          <p style="margin:8px 0 0;color:#b3a394;font-size:14px;">Powered by Nexus AI${name ? ` · Prepared for ${escapeHtml(name)}` : ""}</p>
        </td></tr>
        <tr><td style="padding:8px 28px 20px;color:#f3eadf;font-size:15px;line-height:1.55;">
          <p style="margin:0 0 12px;">${greeting}</p>
          <p style="margin:0 0 12px;">Here is your reflective tarot report, with a PDF attached for your records. This is symbolic guidance for thinking — not medical, legal, or academic advice, and not a guaranteed outcome.</p>
          <p style="margin:0;padding:12px 14px;background:#14110e;border-radius:10px;border:1px solid #3a3128;">
            <span style="color:#d7c4a3;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;">Your question</span><br/>
            <span style="font-family:Georgia,serif;font-size:16px;">${escapeHtml(question || "(no question written)")}</span>
          </p>
          <p style="margin:16px 0 8px;color:#b3a394;font-size:13px;">Spread: <strong style="color:#f3eadf;">${escapeHtml(spreadName || "")}</strong></p>
          ${payload.plain ? `<div style="margin-top:14px;white-space:pre-wrap;font-size:14px;line-height:1.5;">${escapeHtml(payload.plain)}</div>` : ""}
        </td></tr>
        <tr><td style="padding:0 16px 8px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>
        </td></tr>
        <tr><td style="padding:16px 28px 28px;color:#b3a394;font-size:12px;line-height:1.5;">
          <p style="margin:0 0 10px;">Read position first, then the card, then the whole line as one story. A PDF copy is attached to this email.</p>
          <p style="margin:0;">— Nexus AI · Vellum<br/><a href="https://vellum-tarot.vercel.app" style="color:#b08968;">vellum-tarot.vercel.app</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const textLines = [
    "Vellum reading report · Powered by Nexus AI",
    name ? `Prepared for: ${name}` : "",
    "",
    name ? `Hello ${name},` : "Hello,",
    "",
    `Question: ${question || "(none)"}`,
    `Spread: ${spreadName || ""}`,
    "",
    payload.plain ? `What this means for you:\n${payload.plain}` : "",
    payload.advice ? `A possible next step: ${payload.advice}` : "",
    "",
    ...(draws || []).map(
      (d, i) =>
        `${i + 1}. ${d.position} — ${d.cardName}${d.reversed ? " (Reversed)" : " (Upright)"}\n   ${d.meaning}`,
    ),
    "",
    "A PDF is attached. Symbolic and subjective. Not a forecast.",
    "— Nexus AI · https://vellum-tarot.vercel.app",
  ].filter((x) => x !== undefined);

  return { html, text: textLines.join("\n") };
}

function smtpSend({ to, subject, html, text, pdfBuffer, pdfName }) {
  return new Promise((resolve, reject) => {
    if (!PASS) {
      reject(new Error("Email is not configured on the server."));
      return;
    }
    const socket = tls.connect(
      { host: "smtp.gmail.com", port: 465, servername: "smtp.gmail.com" },
      () => {
        let step = 0;
        let buf = "";
        const mix = `mix_${Date.now()}`;
        const alt = `alt_${Date.now()}`;
        const pdfB64 = pdfBuffer.toString("base64").replace(/(.{76})/g, "$1\r\n");

        const mime = [
          `From: Nexus AI <${FROM}>`,
          `To: ${to}`,
          `Subject: ${subject}`,
          "MIME-Version: 1.0",
          `Content-Type: multipart/mixed; boundary="${mix}"`,
          "",
          `--${mix}`,
          `Content-Type: multipart/alternative; boundary="${alt}"`,
          "",
          `--${alt}`,
          "Content-Type: text/plain; charset=utf-8",
          "Content-Transfer-Encoding: 8bit",
          "",
          text,
          "",
          `--${alt}`,
          "Content-Type: text/html; charset=utf-8",
          "Content-Transfer-Encoding: 8bit",
          "",
          html,
          "",
          `--${alt}--`,
          "",
          `--${mix}`,
          `Content-Type: application/pdf; name="${pdfName}"`,
          "Content-Transfer-Encoding: base64",
          `Content-Disposition: attachment; filename="${pdfName}"`,
          "",
          pdfB64,
          "",
          `--${mix}--`,
          "",
        ].join("\r\n");

        const write = (cmd) => socket.write(cmd + "\r\n");

        socket.on("data", (chunk) => {
          buf += chunk.toString();
          const lines = buf.split(/\r?\n/);
          buf = lines.pop() || "";
          for (const line of lines) {
            if (!/^\d{3}/.test(line)) continue;
            const code = Number(line.slice(0, 3));
            try {
              if (step === 0 && code === 220) {
                write("EHLO vellum.nexus");
                step = 1;
              } else if (step === 1 && code === 250) {
                if (line.startsWith("250 ")) {
                  write("AUTH LOGIN");
                  step = 2;
                }
              } else if (step === 2 && code === 334) {
                write(b64(FROM));
                step = 3;
              } else if (step === 3 && code === 334) {
                write(b64(PASS));
                step = 4;
              } else if (step === 4 && code === 235) {
                write(`MAIL FROM:<${FROM}>`);
                step = 5;
              } else if (step === 5 && code === 250) {
                write(`RCPT TO:<${to}>`);
                step = 6;
              } else if (step === 6 && (code === 250 || code === 251)) {
                write("DATA");
                step = 7;
              } else if (step === 7 && code === 354) {
                socket.write(mime.replace(/\n\./g, "\n..") + "\r\n.\r\n");
                step = 8;
              } else if (step === 8 && code === 250) {
                write("QUIT");
                step = 9;
                resolve({ ok: true });
              } else if (code >= 400) {
                reject(new Error(line));
                socket.end();
              }
            } catch (err) {
              reject(err);
              socket.end();
            }
          }
        });
        socket.on("error", reject);
      },
    );
    socket.setTimeout(30000, () => {
      socket.destroy();
      reject(new Error("SMTP timeout"));
    });
  });
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const name = String(body.name || "").trim().slice(0, 80);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!Array.isArray(body.draws) || body.draws.length < 1) {
      return res.status(400).json({ error: "Draw a reading before sending a report." });
    }

    const payload = {
      question: String(body.question || "").slice(0, 500),
      spreadName: String(body.spreadName || "").slice(0, 80),
      draws: body.draws.slice(0, 12).map((d) => ({
        position: String(d.position || "").slice(0, 80),
        cardName: String(d.cardName || "").slice(0, 80),
        reversed: Boolean(d.reversed),
        meaning: String(d.meaning || "").slice(0, 500),
      })),
      name,
      plain: String(body.plain || "").slice(0, 8000),
      advice: String(body.advice || "").slice(0, 800),
    };
    const { html, text } = buildBodies(payload);
    const pdfBuffer = buildPdf(payload);
    const safe = (name || "reader").replace(/[^a-zA-Z0-9-_ ]/g, "").trim() || "reader";
    const pdfName = `Vellum-Report-${safe.replace(/\s+/g, "-")}.pdf`;
    const subject = name
      ? `Your Vellum tarot report, ${name}`
      : `Your Vellum tarot report · ${body.spreadName || "Reading"}`;

    await smtpSend({ to: email, subject, html, text, pdfBuffer, pdfName });
    return res.status(200).json({
      ok: true,
      message: "Report sent with PDF attached. Check inbox and spam.",
    });
  } catch (err) {
    console.error("send-report", err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Could not send email.",
    });
  }
}
