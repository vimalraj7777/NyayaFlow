import { buildPdfBlob } from "./pdf";

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadText(filename: string, text: string, mime = "text/plain;charset=utf-8"): void {
  downloadBlob(filename, new Blob([text], { type: mime }));
}

export function toCsv(rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  downloadText(filename, toCsv(rows), "text/csv;charset=utf-8");
}

export function downloadJson(filename: string, value: unknown): void {
  downloadText(filename, JSON.stringify(value, null, 2), "application/json;charset=utf-8");
}

export interface CalendarEvent {
  summary: string;
  description?: string;
  location?: string;
  start: string;
  end?: string;
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function downloadIcs(filename: string, events: CalendarEvent[]): void {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NyayaFlow//Court Calendar//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const e of events) {
    const start = new Date(e.start).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = e.end ? new Date(e.end).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "") : start;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}@nyayaflow.in`,
      `DTSTAMP:${start}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${icsEscape(e.summary)}`,
      ...(e.description ? [`DESCRIPTION:${icsEscape(e.description)}`] : []),
      ...(e.location ? [`LOCATION:${icsEscape(e.location)}`] : []),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  downloadText(filename, lines.join("\r\n"), "text/calendar;charset=utf-8");
}

export function openAssistant(): void {
  window.dispatchEvent(new CustomEvent("nyayaflow:open-assistant"));
}

export function shareWhatsApp(text: string): void {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function downloadPdf(filename: string, lines: string[]): void {
  downloadBlob(filename, buildPdfBlob(lines));
}
