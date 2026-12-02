function ascii(s) {
  return String(s)
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u2014|\u2013/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\n\x20-\x7E]/g, "");
}

export function formatReport(reading) {
  const lines = [];
  lines.push("VELLUM TAROT REPORT");
  lines.push("A mirror, not a forecast. Powered by Nexus AI.");
  lines.push(`Date: ${new Date().toISOString().slice(0, 10)}`);
  lines.push("");
  lines.push(`Spread: ${reading.spreadName}`);
  lines.push(`Question: ${reading.question || "(none written)"}`);
  lines.push("");
  lines.push("WHAT THIS MEANS FOR YOU");
  lines.push(reading.plain || "");
  if (reading.positivity != null || reading.negativity != null) {
    lines.push("");
    lines.push(`Mood of the table — Encouraging: ${reading.positivity ?? "—"}% · Caution: ${reading.negativity ?? "—"}%`);
  }
  if (reading.aiInterpretation) {
    lines.push("");
    lines.push("HOW THE CARDS SPEAK");
    lines.push(reading.aiInterpretation);
  }
  if (reading.conclusion) {
    lines.push("");
    lines.push("IN SIMPLE WORDS");
    lines.push(reading.conclusion);
  }
  if (reading.futureOutlook) {
    lines.push("");
    lines.push("LOOKING AHEAD (TENDENCIES, NOT FATE)");
    lines.push(reading.futureOutlook);
  }
  lines.push("");
  lines.push("THE CARDS");
  (reading.draws || []).forEach((d, i) => {
    lines.push("");
    lines.push(
      `${i + 1}. ${d.position} - ${d.card.name} (${d.reversed ? "reversed" : "upright"})`,
    );
    lines.push(d.meaning);
  });
  if (reading.charts) {
    const c = reading.charts;
    lines.push("");
    lines.push("READING INSIGHTS (symbolic counts only)");
    lines.push(
      `Suits — Cups: ${c.suits?.cups || 0}, Swords: ${c.suits?.swords || 0}, Wands: ${c.suits?.wands || 0}, Pentacles: ${c.suits?.pentacles || 0}, Major: ${c.suits?.major || 0}`,
    );
    lines.push(
      `Orientation — Upright: ${c.orientation?.upright || 0}, Reversed: ${c.orientation?.reversed || 0}`,
    );
    lines.push(`Arcana — Major: ${c.arcana?.major || 0}, Minor: ${c.arcana?.minor || 0}`);
    if (c.themes?.length) lines.push(`Themes: ${c.themes.join("; ")}`);
  } else if (reading.suitPattern) {
    lines.push("");
    lines.push(`Pattern: ${reading.suitPattern}`);
  }
  lines.push("");
  lines.push("A POSSIBLE NEXT STEP");
  lines.push(reading.advice || "");
  if (reading.warning) {
    lines.push("");
    lines.push(reading.warning);
  }
  lines.push("");
  lines.push("Disclaimer: Symbolic and subjective. Not medical, legal, academic, or financial advice.");
  lines.push("Future-leaning positions are possibilities if nothing important changes — not guarantees.");
  lines.push("https://vellum-tarot.vercel.app");
  return lines.join("\n");
}

export async function copyReport(reading) {
  const text = formatReport(reading);
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

function wrap(text, width) {
  const out = [];
  for (const raw of ascii(text).split("\n")) {
    if (!raw.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of raw.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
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

function buildPdf(reading) {
  const pages = wrap(formatReport(reading), 88);
  const linesPerPage = 46;
  const chunks = [];
  for (let i = 0; i < pages.length; i += linesPerPage) chunks.push(pages.slice(i, i + linesPerPage));
  if (!chunks.length) chunks.push(["Vellum"]);

  const enc = (t) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objects = [];
  const pageCount = chunks.length;
  const fontId = 3 + pageCount * 2;
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const kids = chunks.map((_, i) => `${3 + i * 2} 0 R`).join(" ");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>\nendobj\n`);
  chunks.forEach((chunk, i) => {
    const pageId = 3 + i * 2;
    const contentId = pageId + 1;
    const body = ["BT", "/F1 11 Tf", "48 760 Td", "14 TL"];
    chunk.forEach((line, idx) => {
      const op = `(${enc(line)}) Tj`;
      body.push(idx === 0 ? op : `T* ${op}`);
    });
    body.push("ET");
    const stream = body.join("\n");
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>\nendobj\n`,
    );
    objects.push(`${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`);
  });
  objects.push(`${fontId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

function saveBlob(bytes, name, type) {
  const blob = new Blob([bytes], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadReportPdf(reading) {
  const bytes = buildPdf(reading);
  saveBlob(bytes, `vellum-${reading.spreadId || "reading"}.pdf`, "application/pdf");
}

export function downloadReportText(reading) {
  saveBlob(new TextEncoder().encode(formatReport(reading)), `vellum-${reading.spreadId || "reading"}.txt`, "text/plain");
}
