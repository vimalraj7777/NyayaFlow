"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { BarChart3, CalendarRange, Download, FileBarChart, FileSpreadsheet, FileText, Loader2, Printer } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDashboardMetrics } from "@/hooks/use-data";
import { downloadCsv, downloadPdf } from "@/lib/download";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminReportsPage() {
  const { data, isLoading } = useDashboardMetrics();
  const [generating, setGenerating] = React.useState<string | null>(null);

  const run = (id: string, label: string) => {
    setGenerating(id);
    setTimeout(() => {
      setGenerating(null);
      const slug = id === "all" ? "full-report-pack" : id;
      downloadPdf(`${slug}.pdf`, [
        `NYAYAFLOW — ${label.toUpperCase()}`,
        `Generated: ${new Date().toLocaleString("en-IN")}`,
        "",
        `Pending cases: ${data?.pendingCases.toLocaleString("en-IN") ?? "—"}`,
        `Disposal rate: ${data?.disposalRate ?? "—"}%`,
        `Avg. disposal days: ${data?.avgDisposalDays ?? "—"}`,
        `Hearings today: ${data?.todayHearings ?? "—"}`,
        `Translations today: ${data?.translationsToday ?? "—"}`,
        ...(data?.judgeWorkload
          ? [
              "",
              "BENCH PRODUCTIVITY",
              ...data.judgeWorkload.map((j) => `${j.judgeName} — disposed ${j.disposed30}, pending ${j.pending}, workload ${j.workloadIndex}`),
            ]
          : []),
        ...(data?.courtUtilization
          ? ["", "COURTROOM UTILISATION", ...data.courtUtilization.map((c) => `${c.courtroom} — ${c.utilization}%`)]
          : []),
      ]);
      downloadCsv(`${slug}.csv`, [
        ["Pending cases", "Disposal rate %", "Avg disposal days", "Hearings today", "Translations today"],
        [data?.pendingCases ?? "", data?.disposalRate ?? "", data?.avgDisposalDays ?? "", data?.todayHearings ?? "", data?.translationsToday ?? ""],
      ]);
      toast.success(`${label} generated and downloaded`);
    }, 1200);
  };

  const reports = [
    {
      id: "pendency",
      name: "Pendency & Backlog Report",
      desc: "Age-wise pendency, court-wise backlog and clearance rates. Recommended monthly.",
      icon: BarChart3,
      period: "Monthly",
      format: "PDF + XLSX",
      accent: "from-brand-royal to-brand-electric",
    },
    {
      id: "disposal",
      name: "Disposal Performance",
      desc: "Bench productivity, disposal trends and average disposal time by case type.",
      icon: FileBarChart,
      period: "Quarterly",
      format: "PDF + XLSX",
      accent: "from-emerald-500 to-teal-500",
    },
    {
      id: "language",
      name: "Citizen Language Reach",
      desc: "Translation volumes, delivery channels and engagement by language.",
      icon: FileText,
      period: "Weekly",
      format: "PDF",
      accent: "from-violet-500 to-fuchsia-500",
    },
    {
      id: "utilization",
      name: "Courtroom Utilisation",
      desc: "Seated hours, capacity and scheduling efficiency per courtroom.",
      icon: CalendarRange,
      period: "Monthly",
      format: "XLSX",
      accent: "from-amber-500 to-orange-500",
    },
    {
      id: "risk",
      name: "Case Risk Segmentation",
      desc: "High-risk case inventory, ageing analysis and AI-flagged review queues.",
      icon: FileSpreadsheet,
      period: "Quarterly",
      format: "PDF + XLSX",
      accent: "from-rose-500 to-red-500",
    },
    {
      id: "court",
      name: "Court-Wide Operational Summary",
      desc: "Single digest of filings, disposals, listings and staffing across courts.",
      icon: Printer,
      period: "Annual",
      format: "PDF",
      accent: "from-sky-500 to-cyan-500",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Scheduled and on-demand reports for stakeholders and the public dashboard."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Reports" }]}
        actions={
          <Button variant="primary" size="sm" className="gap-1.5" onClick={() => run("all", "Full report pack")}>
            {generating === "all" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Download all
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Pending cases" value={data ? data.pendingCases.toLocaleString("en-IN") : "—"} sub="in the registry today" />
        <MiniStat label="Disposal rate" value={data ? `${data.disposalRate}%` : "—"} sub="all benches, trailing period" />
        <MiniStat label="Hearings today" value={data ? String(data.todayHearings) : "—"} sub="across all courtrooms" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileBarChart className="h-4 w-4 text-brand-electric" /> Available reports</CardTitle>
          <CardDescription>Data cut-offs at 23:59 IST · reports are signed and timestamped</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {reports.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex h-full flex-col rounded-2xl border p-4 transition-shadow hover:shadow-lift"
              >
                <div className="flex items-start justify-between">
                  <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-glow", r.accent)}>
                    <r.icon className="h-4.5 w-4.5" />
                  </div>
                  <Badge variant="secondary" className="capitalize">{r.period.toLowerCase()}</Badge>
                </div>
                <h3 className="mt-3 text-sm font-semibold">{r.name}</h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{r.desc}</p>
                <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
                  <span className="text-[11px] text-muted-foreground">{r.format}</span>
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => run(r.id, r.name)} disabled={generating !== null}>
                    {generating === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    Generate
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-brand-electric" /> Latest figures</CardTitle>
          <CardDescription>Snapshot used in the most recent generated reports</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />)
              : data
                ? [
                    { label: "Pending cases", value: data.pendingCases.toLocaleString("en-IN") },
                    { label: "Disposal rate", value: `${data.disposalRate}%` },
                    { label: "Avg. disposal days", value: String(data.avgDisposalDays) },
                    { label: "Hearings today", value: String(data.todayHearings) },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl border p-4">
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                      <p className="mt-1 font-display text-xl font-bold">{s.value}</p>
                    </div>
                  ))
                : Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="rounded-2xl border p-4">
                      <p className="text-xs text-muted-foreground">Unavailable</p>
                      <p className="mt-1 font-display text-xl font-bold text-muted-foreground">—</p>
                    </div>
                  ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="font-display text-xl font-bold">{value}</p>
        <p className="mt-0.5 text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}
