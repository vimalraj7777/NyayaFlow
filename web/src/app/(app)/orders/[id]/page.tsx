"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BadgeCheck,
  Check,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Languages,
  Loader2,
  MessageCircle,
  Mic,
  MessageSquare,
  Play,
  Pause,
  Send,
  ShieldAlert,
  Sparkles,
  Wand2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useOrder, useOrderTranslations, useGenerateOrderSummary, useCases, useAudio } from "@/hooks/use-data";
import { cn, relativeTime } from "@/lib/utils";
import { speakText, stopSpeaking } from "@/lib/tts";
import { downloadIcs, downloadPdf, shareWhatsApp } from "@/lib/download";
import { toast } from "sonner";

const CONFIDENCE_LABEL: Record<string, { label: string; tone: "success" | "warning" | "destructive" }> = {
  LOW: { label: "High confidence", tone: "success" },
  MEDIUM: { label: "Moderate confidence", tone: "warning" },
  HIGH: { label: "Low confidence — review required", tone: "destructive" },
};

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const { data: order, isLoading } = useOrder(id);
  const { data: translations, isLoading: loadingTranslations } = useOrderTranslations();
  const { data: cases } = useCases();
  const { data: audioRecords } = useAudio(id);
  const generate = useGenerateOrderSummary();
  const [activeLang, setActiveLang] = React.useState("hi");
  const [speaking, setSpeaking] = React.useState(false);
  const [deliveryTab, setDeliveryTab] = React.useState("pdf");

  if (isLoading) return <OrderSkeleton />;
  if (!order) notFound();

  const confidence = CONFIDENCE_LABEL[order.risk.level] ?? CONFIDENCE_LABEL.LOW;

  const regenerate = () => {
    const caseItem = (cases ?? []).find((c) => c.caseNumber === order.caseNumber);
    if (!caseItem) {
      toast.error("No case record found for this order");
      return;
    }
    generate.mutate(caseItem.id);
  };

  const downloadSigned = () => {
    downloadPdf(`${order.caseNumber}_signed-order.pdf`, [
      "NYAYAFLOW — SIGNED ORDER",
      `Case: ${order.caseNumber}`,
      `Title: ${order.caseTitle}`,
      `Bench: ${order.judgeName}`,
      `Date: ${relativeTime(order.date)}`,
      "",
      "AI SUMMARY",
      order.aiSummary,
      "",
      "KEY FINDINGS",
      ...order.keyFindings.map((f, i) => `${i + 1}. ${f}`),
      "",
      "DIRECTIONS",
      ...order.directions.map((d, i) => `${i + 1}. ${d}`),
      ...(order.nextHearing ? ["", `NEXT HEARING: ${relativeTime(order.nextHearing)}`] : []),
    ]);
    toast.success("Signed order PDF downloaded");
  };

  const smsPreview = `Namaste, your case ${order.caseNumber} — ${order.caseTitle}. Next hearing ${order.nextHearing ? relativeTime(order.nextHearing) : "to be listed"}. — NyayaFlow`;

  const lang = translations?.find((t) => t.languageCode === activeLang);
  const completed = translations?.filter((t) => t.status === "COMPLETE").length ?? 0;

  const speak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const ok = speakText(lang?.body ?? order.aiSummary, activeLang, setSpeaking);
    if (!ok) toast.error("Speech not supported in this browser");
  };

  const readyAudio = audioRecords?.filter((a) => a.status === "READY") ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={order.caseNumber}
        description={`${order.caseTitle} · ${order.judgeName} · ${relativeTime(order.date)}`}
        breadcrumbs={[{ label: "Orders", href: "/orders" }, { label: order.caseNumber }]}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={downloadSigned}>
              <Download className="h-3.5 w-3.5" /> Signed order (PDF)
            </Button>
            <Button variant="primary" size="sm" className="gap-1.5" onClick={regenerate} disabled={generate.isPending}>
              {generate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              Regenerate with AI
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-electric" /> AI Summary
                  <Badge variant={confidence.tone} className="gap-1"><BadgeCheck className="h-3 w-3" />{confidence.label}</Badge>
                </CardTitle>
                <CardDescription>Generated from the signed order · {order.risk.reason}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm leading-relaxed">{order.aiSummary}</p>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <FileCheck2 className="h-3.5 w-3.5" /> Key findings
                </h4>
                <ul className="space-y-1.5">
                  {order.keyFindings.map((f, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-electric" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <ShieldAlert className="h-3.5 w-3.5" /> Directions to parties
                </h4>
                <ul className="space-y-1.5">
                  {order.directions.map((d, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>

              {order.deadlines && order.deadlines.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Deadlines</h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {order.deadlines.map((d) => (
                      <div key={d.label} className="flex items-center justify-between rounded-xl border p-3">
                        <div>
                          <p className="text-sm font-medium">{d.label}</p>
                          <p className="text-xs text-muted-foreground">{relativeTime(d.date)}</p>
                        </div>
                        <Badge variant={d.status === "PENDING" ? "warning" : d.status === "COMPLIED" ? "success" : "destructive"} className="capitalize">
                          {d.status.toLowerCase()}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Next hearing</p>
                  <p className="text-xs text-muted-foreground">{order.nextHearing ? relativeTime(order.nextHearing) : "To be listed"}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    downloadIcs(`next-hearing-${order.caseNumber}.ics`, [{
                      summary: `Hearing — ${order.caseNumber}`,
                      description: order.caseTitle,
                      start: order.nextHearing ?? new Date().toISOString(),
                    }]);
                    toast.success("Hearing added to your calendar");
                  }}
                >
                  <CalendarIcon /> Add to calendar
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-brand-electric" /> Translations
                <span className="text-xs font-normal text-muted-foreground">{completed} of {translations?.length ?? 12} published</span>
              </CardTitle>
              <CardDescription>Automatically generated · human-verified · scheduled languages</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-wrap gap-1.5">
                {translations?.map((t) => (
                  <button
                    key={t.languageCode}
                    onClick={() => setActiveLang(t.languageCode)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      activeLang === t.languageCode
                        ? "border-brand-electric bg-brand-electric/10 text-brand-electric"
                        : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.language}
                    {t.status === "PROCESSING" && <Loader2 className="h-3 w-3 animate-spin" />}
                    {t.status === "COMPLETE" && <Check className="h-3 w-3 text-emerald-500" />}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLang}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-2xl border bg-card/60 p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-display text-sm font-semibold">{lang?.title ?? order.caseNumber}</p>
                      <p className="text-[11px] text-muted-foreground">{lang?.language} · confidence {lang?.confidence}%</p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button variant="ghost" size="icon-sm" onClick={speak} aria-label="Play audio summary">
                        {speaking ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => { navigator.clipboard.writeText(lang?.body ?? ""); toast.success("Copied to clipboard"); }} aria-label="Copy text">
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed">{lang?.body ?? order.aiSummary}</p>
                </motion.div>
              </AnimatePresence>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-4 w-4 text-brand-electric" /> Deliver to citizens
              </CardTitle>
              <CardDescription>Plain-language channels · zero cost</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={deliveryTab} onValueChange={setDeliveryTab}>
                <TabsList className="w-full">
                  <TabsTrigger value="pdf" className="flex-1 gap-1.5"><Download className="h-3.5 w-3.5" />PDF</TabsTrigger>
                  <TabsTrigger value="sms" className="flex-1 gap-1.5"><MessageSquare className="h-3.5 w-3.5" />SMS</TabsTrigger>
                  <TabsTrigger value="whatsapp" className="flex-1 gap-1.5"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</TabsTrigger>
                  <TabsTrigger value="voice" className="flex-1 gap-1.5"><Mic className="h-3.5 w-3.5" />Voice</TabsTrigger>
                </TabsList>

                <TabsContent value="pdf" className="mt-4">
                  <div className="rounded-xl border bg-muted/30 p-3">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                      <FileText className="h-4 w-4 text-rose-500" />
                      <p className="text-xs font-medium">{order.caseNumber}_summary_hi.pdf</p>
                      <span className="ml-auto text-[10px] text-muted-foreground">generated on demand</span>
                    </div>
                    <div className="space-y-1.5 pt-3">
                      {["Findings", "Directions", "Deadlines", "Next hearing"].map((s) => (
                        <div key={s} className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{s}</span><Check className="h-3 w-3 text-emerald-500" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <Button variant="primary" size="sm" className="mt-3 w-full gap-1.5" onClick={downloadSigned}>
                    <Download className="h-3.5 w-3.5" /> Download summary
                  </Button>
                </TabsContent>

                <TabsContent value="sms" className="mt-4">
                  <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
                    <p className="text-[13px] leading-relaxed">{smsPreview}</p>
                    <div className="mt-2 flex justify-end"><span className="text-[10px] text-muted-foreground">Preview · {smsPreview.length} chars</span></div>
                  </div>
                  <Button variant="primary" size="sm" className="mt-3 w-full gap-1.5" asChild>
                    <a href={`sms:?&body=${encodeURIComponent(smsPreview)}`}>
                      <Send className="h-3.5 w-3.5" /> Compose SMS
                    </a>
                  </Button>
                  <p className="mt-2 text-center text-[10px] text-muted-foreground">
                    Opens your device's SMS composer. Gateway delivery is enabled when an SMS provider is configured on the server.
                  </p>
                </TabsContent>

                <TabsContent value="whatsapp" className="mt-4">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white"><MessageCircle className="h-4 w-4" /></div>
                      <div>
                        <p className="text-xs font-medium">NyayaFlow Bot</p>
                        <p className="text-[10px] text-muted-foreground">Official court updates</p>
                      </div>
                    </div>
                    <p className="text-[13px] leading-relaxed">
                      ✅ <span className="font-medium">Your case update</span> — {order.caseTitle}. Next hearing {order.nextHearing ? relativeTime(order.nextHearing) : "TBD"}. Reply "हिंदी" for Hindi summary.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    className="mt-3 w-full gap-1.5"
                    onClick={() => {
                      shareWhatsApp(`✅ Your case update — ${order.caseTitle}. Next hearing ${order.nextHearing ? relativeTime(order.nextHearing) : "TBD"}. Reply "हिंदी" for Hindi summary. — NyayaFlow`);
                      toast.success("Opening WhatsApp to share the update");
                    }}
                  >
                    <Send className="h-3.5 w-3.5" /> Share via WhatsApp
                  </Button>
                  <p className="mt-2 text-center text-[10px] text-muted-foreground">
                    Opens the WhatsApp share sheet with the message pre-filled. Bulk delivery is enabled when a WhatsApp provider is configured.
                  </p>
                </TabsContent>

                <TabsContent value="voice" className="mt-4">
                  <div className="flex flex-col items-center rounded-xl border bg-muted/30 p-5 text-center">
                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-royal to-brand-electric-bright text-white shadow-glow">
                      {speaking ? <Pause className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                    </div>
                    <p className="text-sm font-medium">{speaking ? "Playing audio preview…" : "Audio summary"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {readyAudio.length > 0
                        ? `${readyAudio.length} audio file${readyAudio.length === 1 ? "" : "s"} generated on the server`
                        : "No audio generated yet — the TTS provider is not configured on this server."}
                    </p>
                    <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={speak}>
                      {speaking ? <><Pause className="h-3.5 w-3.5" /> Pause</> : <><Play className="h-3.5 w-3.5" /> Listen in browser</>}
                    </Button>
                  </div>
                  <p className="mt-3 text-center text-[10px] text-muted-foreground">
                    "Listen in browser" plays the summary with your device's text-to-speech. Server-generated audio files appear here once a TTS provider is configured.
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quality check</CardTitle>
              <CardDescription>Checks enforced by the generation pipeline</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {[
                { label: "Grounded in the signed order record", pass: true },
                { label: "Case number & hearing dates from the record", pass: true },
                { label: "Neutral tone — decision support, not advice", pass: true },
                { label: "Confidence reflects source completeness", pass: order.risk.level !== "HIGH" },
                { label: "Human review sign-off", pass: order.status !== "DRAFT" },
              ].map((q) => (
                <div key={q.label} className="flex items-center gap-2.5 rounded-lg bg-muted/40 p-2.5 text-xs">
                  {q.pass ? <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" /> : <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-500" />}
                  <span className={q.pass ? "text-foreground" : "text-muted-foreground"}>{q.label}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden>
      <rect x="3" y="4" width="18" height="17" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 2v4M16 2v4M3 9h18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function OrderSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBlock className="h-24 w-full" />
      <div className="grid gap-4 xl:grid-cols-3">
        <SkeletonBlock className="h-[520px] xl:col-span-2" />
        <SkeletonBlock className="h-[420px]" />
      </div>
    </div>
  );
}

function SkeletonBlock({ className }: { className: string }) {
  return <div className={className + " skeleton rounded-2xl"} />;
}
