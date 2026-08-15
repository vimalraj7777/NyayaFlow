"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Bell, BellRing, CalendarClock, CheckCircle2, ChevronRight, Download, FileText, Gavel, Headphones, Hourglass, Languages, MapPin, MessageCircle, Phone, Scale } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCases, useHearings, useOrders } from "@/hooks/use-data";
import { useAuth } from "@/lib/auth-context";
import { speakText, stopSpeaking } from "@/lib/tts";
import { downloadPdf, shareWhatsApp } from "@/lib/download";
import { toast } from "sonner";
import { formatDate, relativeTime, cn, partyMatches } from "@/lib/utils";
import type { Case } from "@/lib/types";

const STAGE_STYLES: Record<string, string> = {
  COMPLETE: "bg-emerald-500",
  ACTIVE: "bg-gradient-to-r from-brand-royal to-brand-electric shadow-glow",
  PENDING: "bg-muted",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  ADJOURNED: "Adjourned",
  HEARING: "In hearing",
  DISPOSED: "Disposed",
  TRANSFERRED: "Transferred",
};

export default function LitigantPage() {
  const { session } = useAuth();
  const { data: allCases, isLoading } = useCases();
  const { data: hearings } = useHearings();
  const { data: orders } = useOrders();
  const [lang, setLang] = React.useState("en");
  const [speaking, setSpeaking] = React.useState(false);

  const toggleListen = (text: string) => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const langCode = lang === "en" ? "en-IN" : lang;
    if (!speakText(text, langCode, setSpeaking)) {
      toast.error("Audio is not supported in this browser");
    }
  };

  const partyName = session?.user.name ?? "";
  const myCases = (allCases ?? []).filter((c) => partyMatches(partyName, c));
  const myCaseIds = myCases.map((c) => c.id);
  const myCaseNumbers = myCases.map((c) => c.caseNumber);
  const myHearings = (hearings ?? []).filter((h) => myCaseIds.includes(h.caseId));
  const myOrders = (orders ?? []).filter((o) => myCaseNumbers.includes(o.caseNumber));

  const name = session?.user.name.split(" ")[0] ?? "there";

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Cases"
        description={`Namaste, ${name}. Here is everything happening in your cases — in language you understand.`}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <Link href="/notifications"><Bell className="h-3.5 w-3.5" /> Notification settings</Link>
            </Button>
            <div className="relative">
              <Languages className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Choose language"
                title="Choose language"
                className="h-8 cursor-pointer appearance-none rounded-lg bg-gradient-to-r from-brand-navy-light to-brand-royal py-0 pl-8 pr-8 text-xs font-medium text-white shadow-sm outline-none transition-all duration-200 ease-smooth hover:shadow-md hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <option value="en" className="bg-card text-foreground">English</option>
                <option value="hi" className="bg-card text-foreground">हिंदी</option>
                <option value="ta" className="bg-card text-foreground">தமிழ்</option>
                <option value="bn" className="bg-card text-foreground">বাংলা</option>
                <option value="te" className="bg-card text-foreground">తెలుగు</option>
              </select>
            </div>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <QuickStat icon={<Scale className="h-4 w-4" />} label="My cases" value={String(myCases.length)} sub="active matters" tint="from-brand-royal to-brand-electric" />
        <QuickStat icon={<CalendarClock className="h-4 w-4" />} label="Next hearing" value={myHearings[0] ? relativeTime(myHearings[0].date) : "—"} sub={myHearings[0] ? `${myHearings[0].courtroom} · ${myHearings[0].time}` : "No upcoming hearing"} tint="from-emerald-500 to-teal-500" />
        <QuickStat icon={<BellRing className="h-4 w-4" />} label="New updates" value={String(myOrders.filter((o) => o.status === "SENT").length)} sub="order summaries delivered" tint="from-violet-500 to-fuchsia-500" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)
            : myCases.length === 0
              ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
                    <Scale className="h-8 w-8 text-muted-foreground/50" />
                    <p className="text-sm font-medium">No cases on record</p>
                    <p className="max-w-sm text-xs text-muted-foreground">
                      Cases where your name appears as a party will appear here. Please contact the court help desk if you believe a case is missing.
                    </p>
                  </div>
                )
              : myCases.map((c, i) => <CaseCard key={c.id} case={c} index={i} />)}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-brand-electric" /> Upcoming hearings
              </CardTitle>
              <CardDescription>Your next court dates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              {myHearings.map((h) => (
                <div key={h.id} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-brand-electric">{h.caseNumber}</span>
                    <Badge variant="info" className="capitalize">{h.status.toLowerCase()}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm font-medium">{h.title}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><CalendarClock className="h-3 w-3" /> {formatDate(h.date)}</span>
                    <span className="flex items-center gap-1"><Hourglass className="h-3 w-3" /> {h.time} · {h.durationMins} min</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {h.courtroom}</span>
                  </div>
                </div>
              ))}
              {myHearings.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground">No upcoming hearings. You will be notified.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-electric" /> Latest order summary
              </CardTitle>
              <CardDescription>Read it in your language</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {myOrders[0] ? (
                <div className="rounded-xl border bg-card/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-brand-electric">{myOrders[0].caseNumber}</span>
                    <Badge variant="success"><CheckCircle2 className="h-3 w-3" /> Verified</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{myOrders[0].aiSummary}</p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 gap-1"
                      onClick={() => toggleListen(`${myOrders[0].caseNumber}. ${myOrders[0].aiSummary}`)}
                    >
                      <Headphones className={cn("h-3.5 w-3.5", speaking && "animate-pulse text-brand-electric")} />
                      {speaking ? "Stop" : "Listen"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 gap-1"
                      onClick={() => {
                        downloadPdf(`${myOrders[0].caseNumber}-order-summary.pdf`, [
                          "NYAYAFLOW — ORDER SUMMARY",
                          `Case: ${myOrders[0].caseNumber}`,
                          `Type: ${myOrders[0].type}`,
                          `Date: ${formatDate(myOrders[0].date)}`,
                          "",
                          myOrders[0].aiSummary,
                        ]);
                        toast.success("Order summary PDF downloaded");
                      }}
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="py-4 text-center text-xs text-muted-foreground">No order summaries yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-electric" /> Court help desk
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              <a href="tel:1516" className="flex items-center justify-between rounded-xl bg-muted/50 p-3 text-sm transition-colors hover:bg-muted">
                <span className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-electric" /> Call 1516</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </a>
              <button
                type="button"
                onClick={() => {
                  shareWhatsApp("Namaste, court update for you on NyayaFlow. Tap to view your case status: https://nyayaflow.in/litigant");
                  toast.success("Opening WhatsApp with your court update");
                }}
                className="flex w-full items-center justify-between rounded-xl bg-muted/50 p-3 text-sm transition-colors hover:bg-muted"
              >
                <span className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-emerald-500" /> WhatsApp court updates</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
              <Link href="/orders/translations" className="flex items-center justify-between rounded-xl bg-muted/50 p-3 text-sm transition-colors hover:bg-muted">
                <span className="flex items-center gap-2"><Languages className="h-4 w-4 text-violet-500" /> Translation Centre</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CaseCard({ case: c, index }: { case: Case; index: number }) {
  const activeIdx = c.stages.findIndex((s) => s.status === "ACTIVE");
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card className="transition-shadow hover:shadow-lift">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-brand-electric">{c.caseNumber}</span>
                <Badge variant="secondary" className="capitalize">{c.type.toLowerCase()}</Badge>
                <Badge variant={c.status === "DISPOSED" ? "success" : c.status === "ADJOURNED" ? "warning" : "info"} className="capitalize">
                  {STATUS_LABEL[c.status]}
                </Badge>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold">{c.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {c.parties.petitioner} <span className="text-brand-electric">vs</span> {c.parties.respondent}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">Filed {formatDate(c.filedAt)} · Next hearing {c.nextHearing ? relativeTime(c.nextHearing) : "—"}</p>
            </div>
            <div className="shrink-0">
              <Button size="sm" variant="outline" className="gap-1" asChild>
                <Link href={`/search?q=${encodeURIComponent(c.caseNumber)}`}><Gavel className="h-3.5 w-3.5" /> Case details</Link>
              </Button>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Case progress</p>
              <p className="text-[11px] text-muted-foreground">
                Stage {activeIdx + 1} of {c.stages.length}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {c.stages.map((s, i) => (
                <div key={s.label} className="flex-1">
                  <div className={cn("h-1.5 rounded-full", STAGE_STYLES[s.status], i < activeIdx && "bg-emerald-500/60")} />
                  <p className={cn("mt-1.5 truncate text-[10px]", i === activeIdx ? "font-semibold text-brand-electric" : "text-muted-foreground")}>
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function QuickStat({ icon, label, value, sub, tint }: { icon: React.ReactNode; label: string; value: string; sub: string; tint: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-glow", tint)}>{icon}</div>
        <div className="min-w-0">
          <p className="font-display text-xl font-bold leading-none">{value}</p>
          <p className="mt-1 truncate text-xs font-medium">{label}</p>
          <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}
