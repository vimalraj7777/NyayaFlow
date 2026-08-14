"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Award,
  BellRing,
  CalendarClock,
  CheckCheck,
  ChevronRight,
  Clock3,
  FileCheck2,
  FileText,
  Gavel,
  Hourglass,
  Landmark,
  ListChecks,
  MapPin,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCases, useHearings, useOrders, useConflicts } from "@/hooks/use-data";
import { useAuth } from "@/lib/auth-context";
import { formatDate, relativeTime, cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Hearing } from "@/lib/types";

export default function BenchPage() {
  const { session } = useAuth();
  const { data: hearings, isLoading } = useHearings();
  const { data: orders } = useOrders();
  const { data: conflicts } = useConflicts();
  const { data: allCases } = useCases();
  const [todayView, setTodayView] = React.useState<"list" | "board">("list");
  const [signedOrders, setSignedOrders] = React.useState<Set<string>>(new Set());

  const markSigned = (id: string) => {
    setSignedOrders((prev) => new Set(prev).add(id));
    toast.success("Order signed and recorded");
  };

  const judgeName = session?.user.name ?? "";
  const isBench = (value: string) => !!judgeName && value.toLowerCase().includes(judgeName.toLowerCase());

  const myHearings = (hearings ?? []).filter((h) => isBench(h.judgeName));
  const myOrders = (orders ?? []).filter((o) => isBench(o.judgeName));
  const pendingOrders = myOrders.filter((o) => o.status === "REVIEW");
  const myConflicts = conflicts ?? [];
  const adjournmentsToday = myHearings.filter((h) => h.status === "ADJOURNED").length;
  const listLength = (allCases ?? []).length;
  const courtroom = myHearings[0]?.courtroom ?? "—";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bench Portal"
        description="Your bench, your day — cause list, orders awaiting your sign-off, and AI-flagged conflicts."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" asChild><Link href="/notifications"><BellRing className="h-3.5 w-3.5" /> Notifications</Link></Button>
            <Button variant="primary" size="sm" className="gap-1.5" asChild>
              <Link href="/orders"><FileText className="h-3.5 w-3.5" /> Review orders</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<ListChecks className="h-4 w-4" />} label="Matters today" value={String(myHearings.length)} sub="listed for your bench" tint="from-brand-royal to-brand-electric" />
        <Stat icon={<FileCheck2 className="h-4 w-4" />} label="Orders to sign" value={String(pendingOrders.length)} sub="awaiting your approval" tint="from-emerald-500 to-teal-500" />
        <Stat icon={<Hourglass className="h-4 w-4" />} label="Adjournments today" value={String(adjournmentsToday)} sub="across your docket" tint="from-amber-500 to-orange-500" />
        <Stat icon={<Award className="h-4 w-4" />} label="AI-drafted orders" value={String(myOrders.length)} sub="generated for your bench" tint="from-violet-500 to-fuchsia-500" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-brand-electric" /> Today's docket
                </CardTitle>
                <CardDescription>{courtroom}{courtroom !== "—" ? " · " : " "}your bench</CardDescription>
              </div>
              <div className="flex rounded-lg border p-0.5">
                {(["list", "board"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setTodayView(v)}
                    className={cn(
                      "rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors",
                      todayView === v ? "bg-brand-electric/15 text-brand-electric" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {isLoading ? (
                <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
              ) : todayView === "list" ? (
                <div className="space-y-2">
                  {myHearings.map((h, i) => (
                    <HearingRow key={h.id} h={h} index={i} />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {myHearings.map((h) => (
                    <div key={h.id} className="flex h-28 flex-col justify-between rounded-xl border p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-brand-electric">{h.time}</span>
                        <Badge variant={h.status === "SCHEDULED" ? "info" : h.status === "COMPLETED" ? "success" : "warning"} className="capitalize">{h.status.toLowerCase()}</Badge>
                      </div>
                      <p className="truncate text-xs font-semibold">{h.caseNumber}</p>
                      <p className="truncate text-[10px] text-muted-foreground">{h.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-electric" /> Orders awaiting signature
              </CardTitle>
              <CardDescription>AI-drafted summaries ready for judicial sign-off</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {pendingOrders.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground">Nothing awaiting signature. Nice.</p>
              )}
              {pendingOrders.map((o) => (
                <Link key={o.id} href={`/orders/${o.id}`} className="flex items-start gap-3 rounded-xl border p-3 transition-colors hover:bg-accent/40">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-electric">{o.caseNumber}</span>
                      <Badge variant="warning" className="capitalize">{o.type.toLowerCase()}</Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{o.aiSummary}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-[11px] text-muted-foreground">{relativeTime(o.date)}</span>
                    {signedOrders.has(o.id) ? (
                      <Button size="sm" variant="secondary" disabled className="gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCheck className="h-3.5 w-3.5" /> Signed
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="primary"
                        className="gap-1"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          markSigned(o.id);
                        }}
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Sign
                      </Button>
                    )}
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-electric" /> AI highlights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              <div className="rounded-xl border border-brand-electric/20 bg-gradient-to-br from-brand-royal/10 to-brand-electric-bright/10 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-brand-electric">
                  <Clock3 className="h-3.5 w-3.5" /> Sign-off queue
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {pendingOrders.length === 0
                    ? "No AI-drafted orders are awaiting your signature right now."
                    : `${pendingOrders.length} AI-drafted order summary${pendingOrders.length === 1 ? "" : "ies"} await your review before publication.`}
                </p>
              </div>
              <div className="rounded-xl border p-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Users className="h-3.5 w-3.5 text-emerald-500" /> Docket today
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {myHearings.length === 0
                    ? "No matters are listed for your bench today."
                    : `${myHearings.length} matter${myHearings.length === 1 ? "" : "s"} listed across ${courtroom === "—" ? "your courtroom" : courtroom}.`}
                </p>
              </div>
              {myConflicts.length > 0 && (
                <div className="rounded-xl border p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <MessageSquare className="h-3.5 w-3.5 text-violet-500" /> AI conflict alert
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {myConflicts[0].description}
                  </p>
                  <p className="mt-1.5 text-[11px] text-brand-electric">Suggested: {myConflicts[0].suggestion}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-brand-electric" /> Conflict alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {myConflicts.slice(0, 3).map((c) => (
                <div key={c.id} className="rounded-xl border p-3">
                  <Badge variant={c.severity === "CRITICAL" ? "destructive" : c.severity === "HIGH" ? "warning" : "info"} className="mb-1.5 capitalize">{c.severity.toLowerCase()}</Badge>
                  <p className="text-xs leading-relaxed text-muted-foreground">{c.description}</p>
                  <p className="mt-1.5 text-[11px] text-brand-electric">Suggested: {c.suggestion}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-brand-electric" /> Bench stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {[
                { label: "Matters in list", value: String(listLength) },
                { label: "Hearings today", value: String(myHearings.length) },
                { label: "AI-drafted orders", value: String(myOrders.length) },
                { label: "Orders awaiting signature", value: String(pendingOrders.length) },
              ].map((s) => (
                <div key={s.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="font-semibold">{s.value}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function HearingRow({ h, index }: { h: Hearing; index: number }) {
  const [notes, setNotes] = React.useState<string>(() => {
    try {
      return localStorage.getItem(`nyayaflow.judge-notes.${h.caseNumber}`) ?? "";
    } catch {
      return "";
    }
  });
  const [open, setOpen] = React.useState(false);

  const saveNotes = () => {
    try {
      localStorage.setItem(`nyayaflow.judge-notes.${h.caseNumber}`, notes);
    } catch {
      /* ignore */
    }
    setOpen(false);
    toast.success(`Notes saved for ${h.caseNumber}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:bg-accent/40"
    >
      <div className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-royal/10 text-brand-royal dark:text-brand-electric">
        <span className="text-sm font-bold leading-none">{h.time.slice(0, 2)}:{h.time.slice(3, 5)}</span>
        <span className="mt-0.5 text-[9px] uppercase opacity-70">{h.durationMins}m</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-brand-electric">{h.caseNumber}</span>
          <Badge variant="secondary" className="capitalize">{h.type.toLowerCase()}</Badge>
          {h.conflict && <Badge variant="destructive">Conflict</Badge>}
        </div>
        <p className="mt-0.5 truncate text-sm font-medium">{h.title}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="h-3 w-3" /> {h.courtroom} · {h.involvedParties[0]} vs {h.involvedParties[1] ?? "the State"}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-1"><FileText className="h-3.5 w-3.5" /> Notes</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bench notes</DialogTitle>
              <DialogDescription>{h.caseNumber} · {h.title}</DialogDescription>
            </DialogHeader>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Draft your bench notes, observations, and directions…"
              className="min-h-36 w-full rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:border-brand-electric"
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={saveNotes}>Save notes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button size="sm" variant="ghost" className="gap-1 text-brand-electric" asChild>
          <Link href={`/search?q=${encodeURIComponent(h.caseNumber)}`}><ChevronRight className="h-4 w-4" /></Link>
        </Button>
      </div>
    </motion.div>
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
