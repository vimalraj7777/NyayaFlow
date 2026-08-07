"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  Clock,
  FileText,
  Gavel,
  Landmark,
  Languages,
  Sparkles,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartLegend, DonutChart, TrendAreaChart, WorkloadBarChart } from "@/components/charts/charts";
import { useDashboardMetrics, useHearings } from "@/hooks/use-data";
import { useAuth } from "@/lib/auth-context";
import { formatTime, relativeTime } from "@/lib/utils";

const NAVY = "#0a1128";
const ROYAL = "#2749c9";
const ELECTRIC = "#3b82f6";
const BRIGHT = "#38bdf8";
const EMERALD = "#10b981";

export default function DashboardPage() {
  const { data, isLoading } = useDashboardMetrics();
  const { data: hearings } = useHearings();
  const { session } = useAuth();
  const role = session?.user.role;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session?.user.name.split(" ")[0]}`}
        description={
          role === "JUDGE"
            ? "Your bench has 6 hearings today across 2 courtrooms. 1 order summary awaits review."
            : role === "LAWYER"
              ? "You have 4 hearings today and 1 scheduling conflict to resolve."
              : role === "LITIGANT"
                ? "Your case WP(C) 4521/2025 is listed for hearing today at 11:30 AM."
                : "Live judicial operations across the High Court of Delhi."
        }
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Languages className="h-3.5 w-3.5" /> हिंदी
            </Button>
            <Button variant="primary" size="sm" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Auto-schedule
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[168px] rounded-2xl" />)
        ) : (
          <>
            <StatCard title="Pending Cases" value={data!.pendingCases} delta={data!.pendingDelta} icon={Scale} tone="royal" format="number" spark={[128, 130, 126, 131, 127, 129, 125, 124, 122, 121]} />
            <StatCard title="Today's Hearings" value={data!.todayHearings} delta={data!.todayHearingsDelta} icon={CalendarDays} tone="electric" format="number" spark={[2, 4, 3, 6, 5, 8, 9, 11, 13, 16]} />
            <StatCard title="Disposal Rate" value={data!.disposalRate} delta={data!.disposalDelta} icon={TrendingUp} tone="emerald" format="percent" spark={[68, 70, 72, 71, 74, 76, 75, 78, 80, 82]} />
            <StatCard title="Avg. Disposal Time" value={data!.avgDisposalDays} delta={data!.avgDisposalDelta} icon={Clock} tone="amber" format="number" hint="days" spark={[320, 310, 300, 295, 280, 272, 265, 258, 250, 241]} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Case Disposal Trend</CardTitle>
              <CardDescription>Filed vs disposed, trailing 12 months</CardDescription>
            </div>
            <ChartLegend
              items={[
                { name: "Filed", color: ROYAL },
                { name: "Disposed", color: EMERALD },
              ]}
            />
          </CardHeader>
          <CardContent className="h-[300px] pt-2">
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
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Case Mix</CardTitle>
              <CardDescription>Pending by category</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              {isLoading ? (
                <Skeleton className="h-full w-full rounded-xl" />
              ) : (
                <DonutChart
                  data={[
                    { name: "Criminal", value: 34, color: ROYAL },
                    { name: "Civil", value: 26, color: ELECTRIC },
                    { name: "Constitutional", value: 12, color: BRIGHT },
                    { name: "Commercial", value: 11, color: EMERALD },
                    { name: "Family", value: 8, color: "#f59e0b" },
                    { name: "Other", value: 9, color: "#94a3b8" },
                  ]}
                  centerValue="142K"
                  centerLabel="pending"
                />
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {data?.caseTypes.map((t) => (
                <div key={t.label} className="flex items-center justify-between rounded-lg bg-muted/50 px-2.5 py-1.5">
                  <span className="text-xs text-muted-foreground">{t.label}</span>
                  <span className="font-mono text-xs font-semibold">{t.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Judge Workload</CardTitle>
            <CardDescription>Pending cases per bench</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px] pt-2">
            {isLoading ? (
              <Skeleton className="h-full rounded-xl" />
            ) : (
              <WorkloadBarChart
                data={data!.judgeWorkload.map((j) => ({
                  name: j.judgeName.split(" ")[1] ?? j.judgeName,
                  value: j.pending,
                  fill: j.workloadIndex > 85 ? "#f43f5e" : j.workloadIndex > 70 ? "#f59e0b" : ROYAL,
                }))}
              />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Courtroom Utilisation</CardTitle>
              <CardDescription>Today's occupancy by courtroom</CardDescription>
            </div>
            <Badge variant="success">
              <TrendingUp className="h-3 w-3" /> 82% avg
            </Badge>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="space-y-3">
              {data?.courtUtilization.map((c, i) => (
                <div key={c.courtroom} className="group">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium">{c.courtroom}</span>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{c.hours}h</span>
                      <span className={c.utilization > 85 ? "text-rose-500" : c.utilization > 60 ? "text-amber-500" : "text-emerald-500"}>{c.utilization}%</span>
                    </span>
                  </div>
                  <Progress
                    value={c.utilization}
                    indicatorClassName={
                      c.utilization > 85
                        ? "bg-gradient-to-r from-rose-500 to-rose-400"
                        : c.utilization > 60
                          ? "bg-gradient-to-r from-amber-500 to-amber-400"
                          : "bg-gradient-to-r from-brand-royal to-brand-electric-bright"
                    }
                  />
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border/60 pt-3 text-center">
              <div>
                <p className="font-display text-lg font-bold">94%</p>
                <p className="text-[11px] text-muted-foreground">Citizen engagement</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold">36</p>
                <p className="text-[11px] text-muted-foreground">Translations today</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold">3</p>
                <p className="text-[11px] text-muted-foreground">Active conflicts</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Today's Hearings</CardTitle>
              <CardDescription>Live cause list — updates in real time</CardDescription>
            </div>
            <Tabs defaultValue="all" className="hidden sm:block">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
                <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="overflow-hidden rounded-xl border">
              <div className="flex items-center gap-3 border-b bg-muted/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <span className="flex-1">Case</span>
                <span className="hidden w-28 text-right sm:block">Bench</span>
                <span className="hidden w-28 text-right md:block">Time</span>
                <span className="hidden w-20 text-right sm:block">Status</span>
              </div>
              <div className="divide-y divide-border/60">
                {isLoading
                  ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="mx-4 my-3 h-12 rounded-lg" />)
                  : (hearings ?? data?.hearingsToday ?? []).slice(0, 6).map((h, i) => (
                      <motion.div
                        key={h.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-royal/10 text-brand-royal dark:text-brand-electric">
                          <Gavel className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{h.title}</p>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">{h.caseNumber} · {h.courtroom}</p>
                        </div>
                        <div className="hidden w-28 text-right sm:block">
                          <p className="truncate text-xs font-medium">{h.judgeName.replace("Justice ", "J. ")}</p>
                        </div>
                        <div className="hidden w-28 text-right md:block">
                          <p className="font-mono text-xs">{formatTime(h.time)}</p>
                          <p className="text-[10px] text-muted-foreground">{h.durationMins}m</p>
                        </div>
                        <div className="flex w-24 items-center justify-end gap-1.5">
                          {h.conflict && (
                            <Badge variant="destructive" className="px-1.5"><AlertTriangle className="h-3 w-3" /></Badge>
                          )}
                          <HearingStatus status={h.status} />
                        </div>
                      </motion.div>
                    ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Live · synced with registry
              </p>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/cause-list" className="gap-1 text-brand-electric">Open cause list <ArrowUpRight className="h-3.5 w-3.5" /></Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle>Conflict Alerts</CardTitle>
                <CardDescription>AI-detected scheduling clashes</CardDescription>
              </div>
              <Badge variant="destructive">{data?.conflicts.length ?? 0} active</Badge>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {data?.conflicts.map((c) => (
                <div key={c.id} className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/5 p-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium leading-snug">{c.description}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">→ {c.suggestion}</p>
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/cause-list/scheduler">Resolve in Scheduler</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>AI summaries awaiting publishing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {data?.recentOrders.slice(0, 3).map((o) => (
                <div key={o.id} className="flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors hover:bg-accent/40">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{o.caseNumber}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{o.type} · {relativeTime(o.date)}</p>
                  </div>
                  <Badge variant={o.status === "REVIEW" ? "warning" : "success"} className="capitalize">{o.status.toLowerCase()}</Badge>
                </div>
              ))}
              <Button variant="ghost" size="sm" className="w-full text-brand-electric" asChild>
                <Link href="/orders">View all orders</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activity Feed</CardTitle>
            <CardDescription>Audit-grade trail across the platform</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <ol className="relative ml-3 space-y-5 border-l border-border/70 pl-6">
              {data?.activities.map((a, i) => (
                <motion.li
                  key={a.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="relative"
                >
                  <span className="absolute -left-[30px] top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-brand-electric" />
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm leading-snug">
                      <span className="font-semibold">{a.actor}</span>{" "}
                      <span className="text-muted-foreground">{a.action}</span>{" "}
                      <span className="font-medium text-brand-electric">{a.target}</span>
                    </p>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{relativeTime(a.timestamp)}</span>
                  </div>
                </motion.li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Court Snapshot</CardTitle>
            <CardDescription>High Court of Delhi</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="rounded-xl bg-gradient-to-br from-brand-navy via-brand-navy-light to-brand-royal p-4 text-white">
              <div className="flex items-center gap-2">
                <Landmark className="h-5 w-5 text-brand-electric-bright" />
                <p className="font-display text-sm font-semibold">Live court operations</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="font-display text-2xl font-bold">{data?.activeJudges ?? 0}</p>
                  <p className="text-[11px] text-white/60">Active judges</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold">{data?.todayHearings ?? 0}</p>
                  <p className="text-[11px] text-white/60">Hearings today</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold">6</p>
                  <p className="text-[11px] text-white/60">Courtrooms live</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold">82%</p>
                  <p className="text-[11px] text-white/60">Utilisation</p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {["Filing counter", "Registry sync", "Digital signatures", "Video conferencing"].map((s) => (
                <div key={s} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                  <span className="text-muted-foreground">{s}</span>
                  <Badge variant="success" className="gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Operational</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function HearingStatus({ status }: { status: string }) {
  const map = {
    SCHEDULED: { label: "Scheduled", cls: "secondary" },
    IN_PROGRESS: { label: "Ongoing", cls: "success" },
    COMPLETED: { label: "Done", cls: "secondary" },
    ADJOURNED: { label: "Adjourned", cls: "warning" },
  } as const;
  const s = map[status as keyof typeof map] ?? { label: status, cls: "secondary" };
  return <Badge variant={s.cls as "secondary" | "success" | "warning"}>{s.label}</Badge>;
}
