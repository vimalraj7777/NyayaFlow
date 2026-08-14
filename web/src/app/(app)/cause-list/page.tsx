"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, CheckCircle2, Download, Filter, MapPin, Search, Timer, Zap } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHearings, useConflicts } from "@/hooks/use-data";
import { PriorityBadge } from "@/components/shared/status";
import { formatDate, formatTime } from "@/lib/utils";
import { CUSTOM_COURTROOMS } from "@/lib/mock/data";
import { cn } from "@/lib/utils";
import { downloadPdf } from "@/lib/download";
import { toast } from "sonner";

export default function CauseListPage() {
  const { data: hearings, isLoading } = useHearings();
  const { data: conflicts } = useConflicts();
  const [query, setQuery] = React.useState("");
  const [courtroom, setCourtroom] = React.useState<string>("all");
  const [tab, setTab] = React.useState("all");

  const filtered = React.useMemo(() => {
    return (hearings ?? []).filter((h) => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        h.caseNumber.toLowerCase().includes(q) ||
        h.title.toLowerCase().includes(q) ||
        h.judgeName.toLowerCase().includes(q) ||
        h.involvedParties.some((p) => p.toLowerCase().includes(q));
      const matchesRoom = courtroom === "all" || h.courtroom === courtroom;
      const matchesTab =
        tab === "all" || (tab === "conflicts" && h.conflict) || (tab === "ongoing" && h.status === "IN_PROGRESS");
      return matchesQuery && matchesRoom && matchesTab;
    });
  }, [hearings, query, courtroom, tab]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Today's Cause List"
        description="Certified cause list for all benches — synchronised with the registry in real time."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                const rows = [
                  "Today's Cause List - High Court of Delhi",
                  `Date: ${formatDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`,
                  `Listings: ${filtered.length}`,
                  "",
                  ...filtered.map(
                    (h) =>
                      `${h.caseNumber} | ${h.title} | ${h.judgeName} | ${formatTime(h.time)} (${h.durationMins}m) | ${h.courtroom} | ${h.priority}${h.conflict ? " | CONFLICT" : ""}`,
                  ),
                ];
                downloadPdf("cause-list.pdf", rows);
                toast.success(`Exported ${filtered.length} listings as PDF`);
              }}
            >
              <Download className="h-3.5 w-3.5" /> Export PDF
            </Button>
            <Button variant="primary" size="sm" className="gap-1.5" asChild>
              <Link href="/cause-list/scheduler">
                <Zap className="h-3.5 w-3.5" /> Open Smart Scheduler
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetricTile icon={CalendarDays} label="Total listings" value={hearings?.length ?? 0} tone="royal" />
        <MetricTile icon={Timer} label="In progress" value={hearings?.filter((h) => h.status === "IN_PROGRESS").length ?? 0} tone="electric" />
        <MetricTile icon={CheckCircle2} label="Completed" value={hearings?.filter((h) => h.status === "COMPLETED").length ?? 0} tone="emerald" />
        <MetricTile icon={Zap} label="Conflicts flagged" value={conflicts?.length ?? 0} tone="rose" />
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search case number, title, bench or party…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9"
                aria-label="Search cause list"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" aria-hidden />
              <Select value={courtroom} onValueChange={setCourtroom}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All courtrooms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All courtrooms</SelectItem>
                  {CUSTOM_COURTROOMS.map((c) => (
                    <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="all">All ({hearings?.length ?? 0})</TabsTrigger>
                <TabsTrigger value="ongoing">Ongoing</TabsTrigger>
                <TabsTrigger value="conflicts" className="gap-1.5">
                  Conflicts
                  {conflicts && conflicts.length > 0 && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white">{conflicts.length}</span>
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> High Court of Delhi · {formatDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
        <div className="grid grid-cols-[1fr_auto] items-center gap-2 border-b bg-muted/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:grid-cols-[1fr_140px_110px_110px_110px]">
          <span>Case & Parties</span>
          <span className="hidden sm:block">Bench</span>
          <span className="hidden text-right sm:block">Time</span>
          <span className="hidden text-right sm:block">Courtroom</span>
          <span className="hidden text-right sm:block">Priority</span>
        </div>

        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="mx-4 my-3 h-14 rounded-xl" />)
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Search className="mb-3 h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm font-medium">No hearings match your filters</p>
            <p className="mt-1 text-xs text-muted-foreground">Try adjusting the search or clearing the courtroom filter.</p>
          </div>
        ) : (
          filtered.map((h, i) => (
            <motion.div
              key={h.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={cn(
                "grid grid-cols-[1fr_auto] items-center gap-2 border-b border-border/50 px-4 py-3.5 transition-colors last:border-0 hover:bg-accent/40 sm:grid-cols-[1fr_140px_110px_110px_110px]",
                h.conflict && "bg-destructive/[0.03]",
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {h.conflict && <Badge variant="destructive" className="gap-1"><Zap className="h-3 w-3" />Conflict</Badge>}
                  <p className="truncate text-sm font-medium">{h.title}</p>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  <span className="font-mono">{h.caseNumber}</span> · {h.involvedParties.join(" vs ")}
                </p>
              </div>
              <div className="hidden sm:block">
                <p className="truncate text-xs font-medium">{h.judgeName}</p>
                <p className="text-[10px] text-muted-foreground">{h.type.toLowerCase()}</p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="font-mono text-xs font-semibold">{formatTime(h.time)}</p>
                <p className="text-[10px] text-muted-foreground">{h.durationMins} min</p>
              </div>
              <div className="hidden text-right sm:block">
                <p className="text-xs">{h.courtroom}</p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <PriorityBadge priority={h.priority} />
                <Button variant="ghost" size="icon-sm" asChild aria-label="View case">
                  <Link href={`/search?q=${encodeURIComponent(h.caseNumber)}`}><ArrowRight className="h-3.5 w-3.5" /></Link>
                </Button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <p>Showing {filtered.length} of {hearings?.length ?? 0} listings</p>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-destructive" /> Conflict</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-electric" /> In progress</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Scheduled</span>
        </div>
      </div>
    </div>
  );
}

function MetricTile({ icon: Icon, label, value, tone }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; tone: string }) {
  const tones: Record<string, string> = {
    royal: "bg-brand-royal/10 text-brand-royal dark:text-brand-electric",
    electric: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  };
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card">
      <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", tones[tone])}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="font-display text-xl font-bold leading-none">{value}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
