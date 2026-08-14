"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Award, BarChart3, Download, Globe2, Landmark, Scale, Sparkles, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartLegend, DonutChart, TrendAreaChart, WorkloadBarChart } from "@/components/charts/charts";
import { useDashboardMetrics, useCases } from "@/hooks/use-data";
import { downloadCsv, downloadPdf } from "@/lib/download";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ROYAL = "#2749c9";
const ELECTRIC = "#3b82f6";
const BRIGHT = "#38bdf8";
const EMERALD = "#10b981";
const AMBER = "#f59e0b";
const ROSE = "#f43f5e";
const SLATE = "#94a3b8";

export default function AnalyticsPage() {
  const { data, isLoading, isError, refetch } = useDashboardMetrics();
  const { data: allCases } = useCases();
  const [range, setRange] = React.useState("12M");

  if (isError || (!isLoading && !data)) {
    return (
      <div className="space-y-6">
        <PageHeader title="Judicial Analytics" description="Institutional performance, workload balancing and impact across courts — refreshed daily." />
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-base font-semibold">Couldn't load analytics data</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                The registry API didn't respond. Check that the backend is running and signed in, then try again.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>Retry</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPending = allCases?.length ?? 0;
  const riskData = (data?.riskBreakdown ?? []).map((r, i) => ({
    name: r.label,
    value: r.value,
    color: [ROSE, AMBER, ELECTRIC][i] ?? SLATE,
  }));

  const courtData = (data?.judgeWorkload ?? []).map((j) => ({
    name: j.judgeName.split(" ")[1] ?? j.judgeName,
    value: j.pending,
    fill: j.workloadIndex > 85 ? ROSE : j.workloadIndex > 70 ? AMBER : ROYAL,
  }));

  const productivity = [...(data?.judgeWorkload ?? [])].sort((a, b) => b.disposed30 - a.disposed30);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Judicial Analytics"
        description="Institutional performance, workload balancing and impact across courts — refreshed daily."
        actions={
          <>
            <div className="flex rounded-lg border p-0.5">
              {["6M", "12M", "2Y"].map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                    range === r ? "bg-brand-electric/15 text-brand-electric" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={isLoading || !data}
              onClick={() => {
                const rows: (string | number)[][] = [
                  ["Bench", "Disposed (30d)", "Pending", "Workload index", "Avg hearing (min)", "Utilisation %"],
                  ...productivity.map((j) => [j.judgeName, j.disposed30, j.pending, j.workloadIndex, j.avgTimeMins, j.utilization]),
                ];
                downloadCsv("judicial-analytics.csv", rows);
                downloadPdf("judicial-analytics.pdf", [
                  "NYAYAFLOW — JUDICIAL ANALYTICS",
                  `Disposal rate: ${data?.disposalRate}%`,
                  `Pending cases: ${totalPending}`,
                  `Avg disposal days: ${data?.avgDisposalDays}`,
                  `Translations today: ${data?.translationsToday}`,
                  "",
                  "BENCH PRODUCTIVITY (30 DAYS)",
                  ...productivity.map((j) => `${j.judgeName} — disposed ${j.disposed30}, pending ${j.pending}, workload ${j.workloadIndex}, utilisation ${j.utilization}%`),
                ]);
                toast.success("Analytics exported (CSV + PDF)");
              }}
            >
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat value={isLoading ? "—" : `${data!.disposalRate}%`} delta={data?.disposalDelta} label="Disposal rate" sub="vs previous period" tint="from-emerald-500 to-teal-500" positive />
        <Stat value={String(totalPending)} delta={data?.pendingDelta} label="Pending cases" sub="across all courts" tint="from-brand-royal to-brand-electric" positive />
        <Stat value={isLoading ? "—" : String(data!.avgDisposalDays)} delta={data?.avgDisposalDelta} label="Avg. disposal days" sub="first filing to disposal" tint="from-violet-500 to-fuchsia-500" positive={data?.avgDisposalDelta ? data.avgDisposalDelta < 0 : true} />
        <Stat value={isLoading ? "—" : String(data!.translationsToday)} label="Translations today" sub="across 12 languages" tint="from-sky-500 to-cyan-500" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-brand-electric" /> Case Disposal Trend</CardTitle>
              <CardDescription>Filed vs disposed · {range} view</CardDescription>
            </div>
            <ChartLegend items={[{ name: "Filed", color: ROYAL }, { name: "Disposed", color: EMERALD }]} />
          </CardHeader>
          <CardContent className="h-[320px] pt-2">
            {isLoading ? (
              <Skeleton className="h-full rounded-xl" />
            ) : (
              <TrendAreaChart
                data={data!.disposalTrend}
                series={[
                  { key: "filed", name: "Filed", color: ROYAL, gradientFrom: ROYAL },
                  { key: "disposed", name: "Disposed", color: EMERALD, gradientFrom: EMERALD },
                ]}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Activity className="h-4 w-4 text-brand-electric" /> Pendency by risk</CardTitle>
            <CardDescription>Case backlog segmentation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              {isLoading ? <Skeleton className="h-full rounded-xl" /> : (
                <DonutChart data={riskData} centerLabel="risk cases" centerValue={String(riskData.reduce((a, r) => a + r.value, 0))} />
              )}
            </div>
            <div className="mt-2 space-y-1.5">
              {riskData.map((r) => (
                <div key={r.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-muted-foreground"><span className="h-2 w-2 rounded-full" style={{ background: r.color }} />{r.name} risk</span>
                  <span className="font-mono font-semibold">{r.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Scale className="h-4 w-4 text-brand-electric" /> Pending cases by bench</CardTitle>
            <CardDescription>Colour indicates workload pressure index</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] pt-2">
            {isLoading ? <Skeleton className="h-full rounded-xl" /> : <WorkloadBarChart data={courtData} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Landmark className="h-4 w-4 text-brand-electric" /> Courtroom utilisation</CardTitle>
            <CardDescription>Seated hours vs capacity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)
              : data!.courtUtilization.map((c) => (
                  <div key={c.courtroom}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{c.courtroom}</span>
                      <span className="font-semibold">{c.utilization}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full rounded-full bg-gradient-to-r", c.utilization > 85 ? "from-emerald-500 to-teal-400" : c.utilization > 60 ? "from-brand-royal to-brand-electric" : "from-amber-500 to-orange-400")}
                        style={{ width: `${c.utilization}%` }}
                      />
                    </div>
                  </div>
                ))}
            <div className="flex items-center gap-2 rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">
              <Sparkles className="h-4 w-4 shrink-0 text-brand-electric" />
              Courtroom 6 runs 38% under capacity — AI suggests scheduling short civil motions there.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2"><Award className="h-4 w-4 text-brand-electric" /> Judicial productivity</CardTitle>
            <CardDescription>Disposals and workload per bench, last 30 days</CardDescription>
          </div>
          <Badge variant="success" className="gap-1"><ArrowUpRight className="h-3 w-3" /> 3.2% better than target</Badge>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 font-semibold">Bench</th>
                  <th className="pb-3 font-semibold">Specialisation</th>
                  <th className="pb-3 text-right font-semibold">Disposed (30d)</th>
                  <th className="pb-3 text-right font-semibold">Pending</th>
                  <th className="pb-3 text-right font-semibold">Workload index</th>
                  <th className="pb-3 text-right font-semibold">Avg. hearing time</th>
                  <th className="pb-3 text-right font-semibold">Utilisation</th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={7} className="py-2"><Skeleton className="h-10 rounded-xl" /></td>
                      </tr>
                    ))
                  : productivity.map((j) => (
                      <tr key={j.judgeId} className="border-b border-border/40 last:border-0">
                        <td className="py-3 font-medium">{j.judgeName}</td>
                        <td className="py-3 text-xs text-muted-foreground">{["Constitutional & Civil", "Criminal & Commercial", "Family & Civil", "Tax & Commercial", "Criminal", "Labour & Civil", "Constitutional"][productivity.indexOf(j) % 7]}</td>
                        <td className="py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">{j.disposed30}</td>
                        <td className="py-3 text-right font-mono">{j.pending}</td>
                        <td className="py-3">
                          <div className="flex items-center justify-end gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                              <div className={cn("h-full rounded-full", j.workloadIndex > 85 ? "bg-rose-500" : j.workloadIndex > 70 ? "bg-amber-500" : "bg-brand-electric")} style={{ width: `${Math.min(j.workloadIndex, 100)}%` }} />
                            </div>
                            <span className="w-8 text-right font-mono text-xs">{j.workloadIndex}</span>
                          </div>
                        </td>
                        <td className="py-3 text-right font-mono">{j.avgTimeMins}m</td>
                        <td className="py-3 text-right font-mono">{j.utilization}%</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <InsightCard icon={<Globe2 className="h-4 w-4" />} title="Language reach" value="1.2M citizens" desc="received order updates in their native language this quarter" tint="text-brand-electric" />
        <InsightCard icon={<BarChart3 className="h-4 w-4" />} title="e-filing adoption" value="+18%" desc="of new matters now filed digitally across covered courts" tint="text-emerald-500" />
        <InsightCard icon={<ArrowDownRight className="h-4 w-4" />} title="Pendency velocity" value="-4.6%" desc="net pending cases reduced year-on-year" tint="text-amber-500" />
      </div>
    </div>
  );
}

function Stat({ value, delta, label, sub, tint, positive }: { value: string; delta?: number; label: string; sub: string; tint: string; positive?: boolean }) {
  const down = typeof delta === "number" && delta < 0;
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="font-display text-2xl font-bold">{value}</p>
          {typeof delta === "number" && (
            <Badge variant={positive ? "success" : "warning"} className="gap-0.5">
              {down ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
              {Math.abs(delta)}%
            </Badge>
          )}
        </div>
        <p className="mt-1 text-sm font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
        <div className={cn("mt-3 h-1 w-full rounded-full bg-gradient-to-r", tint)} />
      </CardContent>
    </Card>
  );
}

function InsightCard({ icon, title, value, desc, tint }: { icon: React.ReactNode; title: string; value: string; desc: string; tint: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="h-full">
        <CardContent className="p-5">
          <div className={cn("mb-2 flex items-center gap-2 text-xs font-semibold", tint)}>{icon}{title}</div>
          <p className="font-display text-xl font-bold">{value}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{desc}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
