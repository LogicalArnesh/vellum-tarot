/**
 * Vercel serverless: send a professional tarot report email via Gmail SMTP.
 * Credentials must live in env only — never in the client bundle.
 */

import tls from "node:tls";

const FROM = process.env.SMTP_USER || "nexusai.production@gmail.com";
const PASS = process.env.SMTP_PASS || "";

function b64(s) {
  return Buffer.from(s).toString("base64");
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
          <div style="font-family:Georgia,serif;font-size:16px;color:#f3eadf;margin-bottom:4px;">${escapeHtml(d.cardName)}${d.reversed ? " <span style='color:#c4a090'>(Reversed)</span>" : ""}</div>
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
          <p style="margin:8px 0 0;color:#b3a394;font-size:14px;">Powered by Nexus AI</p>
        </td></tr>
        <tr><td style="padding:8px 28px 20px;color:#f3eadf;font-size:15px;line-height:1.55;">
          <p style="margin:0 0 12px;">${greeting}</p>
          <p style="margin:0 0 12px;">Here is your reflective tarot report. This is symbolic guidance for thinking — not medical, legal, or academic advice, and not a guaranteed outcome.</p>
          <p style="margin:0;padding:12px 14px;background:#14110e;border-radius:10px;border:1px solid #3a3128;">
            <span style="color:#d7c4a3;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;">Your question</span><br/>
            <span style="font-family:Georgia,serif;font-size:16px;">${escapeHtml(question || "(no question written)")}</span>
          </p>
          <p style="margin:16px 0 8px;color:#b3a394;font-size:13px;">Spread: <strong style="color:#f3eadf;">${escapeHtml(spreadName || "")}</strong></p>
        </td></tr>
        <tr><td style="padding:0 16px 8px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${rows}</table>
        </td></tr>
        <tr><td style="padding:16px 28px 28px;color:#b3a394;font-size:12px;line-height:1.5;">
          <p style="margin:0 0 10px;">Read position first, then the card, then the whole line as one story. Redrawing until it “feels nicer” teaches the deck to flatter you.</p>
          <p style="margin:0;">— Nexus AI · Vellum<br/><a href="https://vellum-tarot.vercel.app" style="color:#b08968;">vellum-tarot.vercel.app</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const textLines = [
    "Vellum reading report · Powered by Nexus AI",
    "",
    name ? `Hello ${name},` : "Hello,",
    "",
    `Question: ${question || "(none)"}`,
    `Spread: ${spreadName || ""}`,
    "",
    ...(draws || []).map(
      (d, i) =>
        `${i + 1}. ${d.position} — ${d.cardName}${d.reversed ? " (Reversed)" : ""}\n   ${d.meaning}`,
    ),
    "",
    "Symbolic and subjective. Not a forecast.",
    "— Nexus AI · https://vellum-tarot.vercel.app",
  ];

  return { html, text: textLines.join("\n") };
}

function smtpSend({ to, subject, html, text }) {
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
        const boundary = `vellum_${Date.now()}`;
        const mime = [
          `From: Nexus AI <${FROM}>`,
          `To: ${to}`,
          `Subject: ${subject}`,
          "MIME-Version: 1.0",
          `Content-Type: multipart/alternative; boundary="${boundary}"`,
          "",
          `--${boundary}`,
          "Content-Type: text/plain; charset=utf-8",
          "Content-Transfer-Encoding: 8bit",
          "",
          text,
          "",
          `--${boundary}`,
          "Content-Type: text/html; charset=utf-8",
          "Content-Transfer-Encoding: 8bit",
          "",
          html,
          "",
          `--${boundary}--`,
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
                write(`EHLO vellum.nexus`);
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
    socket.setTimeout(25000, () => {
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!Array.isArray(body.draws) || body.draws.length < 1) {
      return res.status(400).json({ error: "Draw a reading before sending a report." });
    }

    const { html, text } = buildBodies({
      question: body.question,
      spreadName: body.spreadName,
      draws: body.draws,
      name: body.name,
    });

    const subject = `Your Vellum tarot report · ${body.spreadName || "Reading"}`;
    await smtpSend({ to: email, subject, html, text });
    return res.status(200).json({ ok: true, message: "Report sent. Check your inbox (and spam)." });
  } catch (err) {
    console.error("send-report", err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : "Could not send email.",
    });
  }
}
