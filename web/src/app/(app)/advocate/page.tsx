"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Briefcase, CalendarClock, CheckCircle2, ChevronRight, Download, FileText, Languages, MapPin, MessageSquareText, Scale, Search, ShieldAlert, Sparkles } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCases, useHearings, useOrders, useConflicts } from "@/hooks/use-data";
import { formatDate, relativeTime, cn } from "@/lib/utils";
import { downloadIcs, openAssistant } from "@/lib/download";
import { toast } from "sonner";

export default function AdvocatePage() {
  const { data: allCases, isLoading } = useCases();
  const { data: hearings } = useHearings();
  const { data: orders } = useOrders();
  const { data: conflicts } = useConflicts();
  const [filter, setFilter] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");

  const myCases = allCases ?? [];
  const myHearings = hearings ?? [];
  const myOrders = orders ?? [];
  const myConflicts = conflicts ?? [];

  const byStatus: Record<string, number> = {
    PENDING: myCases.filter((c) => c.status === "PENDING").length,
    HEARING: myCases.filter((c) => c.status === "HEARING").length,
    ADJOURNED: myCases.filter((c) => c.status === "ADJOURNED").length,
    DISPOSED: myCases.filter((c) => c.status === "DISPOSED").length,
  };

  const visible = myCases.filter((c) => {
    const matchesStatus = filter === "all" || c.status === filter;
    const q = query.toLowerCase();
    const matchesQuery = !q || `${c.caseNumber} ${c.title} ${c.parties.petitioner} ${c.parties.respondent}`.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const todayDate = myHearings[0]?.date;
  const hearingsToday = myHearings.filter((h) => h.date === todayDate).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Advocate Desk"
        description="Registry-wide matters, hearings and order summaries — searchable from one place."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                downloadIcs("court-calendar.ics", myHearings.map((h) => ({
                  summary: `${h.caseNumber} — ${h.title}`,
                  description: `${h.judgeName} · ${h.type} · ${h.durationMins} min${h.conflict ? " · CONFLICT FLAGGED" : ""}`,
                  location: h.courtroom,
                  start: new Date(h.date).toISOString(),
                })));
                toast.success(`Exported ${myHearings.length} hearings to your calendar`);
              }}
            >
              <Download className="h-3.5 w-3.5" /> Export calendar
            </Button>
            <Button variant="primary" size="sm" className="gap-1.5" onClick={openAssistant}>
              <Sparkles className="h-3.5 w-3.5" /> Ask AI
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Briefcase className="h-4 w-4" />} label="Cases in registry" value={String(myCases.length)} sub="searchable matters" tint="from-brand-royal to-brand-electric" />
        <Stat icon={<CalendarClock className="h-4 w-4" />} label="Hearings in list" value={String(hearingsToday)} sub="current cause list" tint="from-emerald-500 to-teal-500" />
        <Stat icon={<FileText className="h-4 w-4" />} label="Order summaries" value={String(myOrders.length)} sub="AI-drafted and published" tint="from-amber-500 to-orange-500" />
        <Stat icon={<ShieldAlert className="h-4 w-4" />} label="Scheduling conflicts" value={String(myConflicts.length)} sub="flagged by the AI scheduler" tint="from-violet-500 to-fuchsia-500" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-brand-electric" /> Case registry
              <span className="text-xs font-normal text-muted-foreground">{visible.length} of {myCases.length} shown</span>
            </CardTitle>
            <CardDescription>Search by case number, title or party</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search matters…" className="h-9 w-64 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {["all", "PENDING", "HEARING", "ADJOURNED", "DISPOSED"].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
                  filter === s ? "bg-gradient-to-r from-brand-royal to-brand-electric text-white shadow-glow" : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {s === "all" ? "All" : s.toLowerCase()} <span className="opacity-70">{s === "all" ? myCases.length : byStatus[s]}</span>
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border">
              {visible.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={cn("flex flex-col gap-3 p-4 transition-colors hover:bg-accent/40 sm:flex-row sm:items-center", i > 0 && "border-t border-border/60")}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-electric">{c.caseNumber}</span>
                      <Badge variant="secondary" className="capitalize">{c.type.toLowerCase()}</Badge>
                      <Badge variant={c.status === "DISPOSED" ? "success" : c.status === "ADJOURNED" ? "warning" : "info"} className="capitalize">
                        {c.status.toLowerCase()}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-medium">{c.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {c.parties.petitioner} vs {c.parties.respondent} · Next hearing {c.nextHearing ? relativeTime(c.nextHearing) : "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {c.nextHearing && (
                      <span className="rounded-lg bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{formatDate(c.nextHearing)}</span>
                    )}
                    <Button size="sm" variant="ghost" className="gap-1 text-brand-electric" asChild>
                      <Link href={`/search?q=${encodeURIComponent(c.caseNumber)}`}>
                        Open <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              ))}
              {visible.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No matters match your filters.</p>}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-brand-electric" /> Today's hearings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            {myHearings.map((h) => (
              <div key={h.id} className="flex items-center gap-3 rounded-xl border p-3">
                <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-royal/10 text-brand-royal dark:text-brand-electric">
                  <span className="text-[10px] font-bold leading-none">{h.time.slice(0, 2)}</span>
                  <span className="text-[10px] leading-none opacity-70">{h.time.slice(3, 5)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{h.title}</p>
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {h.courtroom} · {h.judgeName} · {h.durationMins} min
                  </p>
                </div>
                {h.conflict && <Badge variant="destructive">Conflict</Badge>}
              </div>
            ))}
            {myHearings.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No hearings in the current cause list.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-brand-electric" /> Recent order summaries
            </CardTitle>
            <CardDescription>Plain-language updates, AI-drafted and human-reviewed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            {myOrders.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`} className="flex items-start gap-3 rounded-xl border p-3 transition-colors hover:bg-accent/40">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{o.caseNumber} · {o.type.toLowerCase()}</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{o.aiSummary}</p>
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
            {myOrders.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No order summaries generated yet.</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-electric" /> Practice tools
          </CardTitle>
          <CardDescription>Everything you need, one click away</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/search" className="flex items-center gap-3 rounded-xl bg-muted/50 p-3 text-sm transition-colors hover:bg-muted">
            <Search className="h-4 w-4 text-brand-electric" /> Semantic search <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Link>
          <Link href="/orders/translations" className="flex items-center gap-3 rounded-xl bg-muted/50 p-3 text-sm transition-colors hover:bg-muted">
            <Languages className="h-4 w-4 text-violet-500" /> Translation Centre <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Link>
          <Link href="/notifications" className="flex items-center gap-3 rounded-xl bg-muted/50 p-3 text-sm transition-colors hover:bg-muted">
            <MessageSquareText className="h-4 w-4 text-emerald-500" /> Notifications <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Link>
          <button type="button" onClick={openAssistant} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3 text-left text-sm transition-colors hover:bg-muted">
            <Sparkles className="h-4 w-4 text-amber-500" /> Ask AI assistant <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ icon, label, value, sub, tint }: { icon: React.ReactNode; label: string; value: string; sub: string; tint: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-glow", tint)}>{icon}</div>
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold leading-none">{value}</p>
          <p className="mt-1 truncate text-xs font-medium">{label}</p>
          <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}
