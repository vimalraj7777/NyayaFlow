function escapeText(s: string): string {
  let out = "";
  for (const ch of s) {
    if (ch === "(" || ch === ")" || ch === "\\") {
      out += "\\" + ch;
    } else {
      const code = ch.codePointAt(0) ?? 0;
      out += code <= 0xff ? ch : "?";
    }
  }
  return out;
}

function pageContentStream(lines: string[]): string {
  const yStart = 748;
  const lineHeight = 14;
  const parts = ["BT", "/F1 10 Tf", `/F2 14 Tf`, "0 0 0 rg"];
  lines.forEach((line, i) => {
    const y = yStart - i * lineHeight;
    if (i === 0) parts.push("/F2 14 Tf");
    else parts.push("/F1 10 Tf");
    parts.push(`1 0 0 1 48 ${y} Tm`, `(${escapeText(line)}) Tj`);
  });
  parts.push("ET");
  return parts.join("\n");
}

export function buildPdfBlob(lines: string[]): Blob {
  const margin = 48;
  const pageHeight = 792;
  const lineHeight = 14;
  const headerLines = 1;
  const maxLines = Math.max(1, Math.floor((pageHeight - margin * 2) / lineHeight));

  const pages: string[][] = [];
  const available = maxLines - headerLines;
  let cursor = 0;
  if (lines.length === 0) lines = [""];
  while (cursor < lines.length) {
    const chunk = lines.slice(cursor, cursor + available);
    pages.push(chunk);
    cursor += available;
  }

  const objects: string[] = [];
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  const pageObjRefs = pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ");
  objects.push(`<< /Type /Pages /Kids [${pageObjRefs}] /Count ${pages.length} >>`);

  let fontObjNum = 4 + pages.length * 2;
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`);

  pages.forEach((page, i) => {
    const pageObj = 3 + i * 2;
    const streamObj = 4 + i * 2;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontObjNum} 0 R /F2 ${fontObjNum + 1} 0 R >> >> /Contents ${streamObj} 0 R >>`);
    objects.push(`<< /Length ${pageContentStream(page).length} >>\nstream\n${pageContentStream(page)}\nendstream`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((off) => {
    pdf += `${off.toString().padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}
