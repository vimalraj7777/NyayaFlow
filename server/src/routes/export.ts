import { Router } from "express";
import PDFDocument from "pdfkit";
import { repo } from "../data/repo.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

function csv(rows: string[][]): string {
  return rows
    .map((cells) => cells.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

function sendCsv(res: import("express").Response, filename: string, content: string): void {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(content);
}

function sendPdf(res: import("express").Response, filename: string, build: (doc: PDFKit.PDFDocument) => void): void {
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Cache-Control", "no-store");
  build(doc);
  doc.end();
  doc.pipe(res);
}

router.get("/cause-list.csv", ah(async (_req, res) => {
  const hearings = await repo.listHearings();
  const rows = [
    ["Case Number", "Title", "Courtroom", "Time", "Judge", "Type", "Priority", "Status", "Conflict"],
    ...hearings.map((h) => [h.caseNumber, h.title, h.courtroom, h.time, h.judgeName, h.type, h.priority, h.status, h.conflict ? "YES" : "NO"]),
  ];
  sendCsv(res, "cause-list.csv", csv(rows));
}));

router.get("/cause-list.pdf", ah(async (_req, res) => {
  const hearings = await repo.listHearings();
  sendPdf(res, "cause-list.pdf", (doc) => {
    doc.fontSize(18).text("NyayaFlow — Cause List", { align: "center" });
    doc.moveDown();
    doc.fontSize(10).fillColor("#666").text(`Generated ${new Date().toLocaleString()} · ${hearings.length} hearings`).fillColor("#000");
    doc.moveDown(0.5);
    hearings.forEach((h, i) => {
      doc.fontSize(10).text(
        `${i + 1}. ${h.caseNumber} — ${h.title}`,
        { continued: false },
      );
      doc.fontSize(8).fillColor("#666").text(`   ${h.time} · ${h.courtroom} · ${h.judgeName} · ${h.type} [${h.status}]`).fillColor("#000");
    });
  });
}));

router.get("/orders.csv", ah(async (_req, res) => {
  const orders = await repo.listOrders();
  const rows = [
    ["Case Number", "Case Title", "Judge", "Date", "Type", "Risk", "Status", "Summary"],
    ...orders.map((o) => [o.caseNumber, o.caseTitle, o.judgeName, new Date(o.date).toLocaleDateString(), o.type, o.risk.level, o.status, o.aiSummary]),
  ];
  sendCsv(res, "orders.csv", csv(rows));
}));

router.get("/orders.pdf", ah(async (_req, res) => {
  const orders = await repo.listOrders();
  sendPdf(res, "orders.pdf", (doc) => {
    doc.fontSize(18).text("NyayaFlow — Order Summaries", { align: "center" });
    doc.moveDown();
    doc.fontSize(10).fillColor("#666").text(`Generated ${new Date().toLocaleString()} · ${orders.length} orders`).fillColor("#000");
    doc.moveDown(0.5);
    orders.forEach((o, i) => {
      doc.fontSize(10).text(`${i + 1}. ${o.caseNumber} — ${o.caseTitle}`);
      doc.fontSize(8).fillColor("#666").text(`   ${o.judgeName} · ${o.type} · risk ${o.risk.level} [${o.status}]`).fillColor("#000");
      doc.fontSize(8).fillColor("#444").text(`   ${o.aiSummary}`);
      doc.moveDown(0.3);
    });
  });
}));

router.get("/analytics.csv", ah(async (_req, res) => {
  const dash = await repo.getDashboard();
  const rows = [
    ["Metric", "Value"],
    ["Pending cases", String(dash.pendingCases)],
    ["Disposal rate", `${dash.disposalRate}%`],
    ["Average disposal time", `${dash.avgDisposalDays} days`],
    ["Hearings today", String(dash.hearingsToday.length)],
    ["Conflicts", String(dash.conflicts.length)],
  ];
  sendCsv(res, "analytics.csv", csv(rows));
}));

router.get("/analytics.pdf", ah(async (_req, res) => {
  const dash = await repo.getDashboard();
  sendPdf(res, "analytics.pdf", (doc) => {
    doc.fontSize(18).text("NyayaFlow — Analytics Report", { align: "center" });
    doc.moveDown(1);
    const rows = [
      ["Pending cases", String(dash.pendingCases)],
      ["Disposal rate", `${dash.disposalRate}%`],
      ["Average disposal time", `${dash.avgDisposalDays} days`],
      ["Hearings today", String(dash.hearingsToday.length)],
      ["Conflicts", String(dash.conflicts.length)],
    ];
    rows.forEach(([k, v], i) => {
      doc.fontSize(11).text(`${k}`);
      doc.fontSize(14).fillColor("#134b8a").text(v).fillColor("#000");
      if (i < rows.length - 1) doc.moveDown(0.6);
    });
  });
}));

export default router;
