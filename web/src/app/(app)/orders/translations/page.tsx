"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Check, CheckCheck, Download, Globe2, Languages, Loader2, Mic, Pause, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrderTranslations, useAiTranslate, usePublishTranslations } from "@/hooks/use-data";
import type { Translation } from "@/lib/types";
import { speakText, stopSpeaking } from "@/lib/tts";
import { downloadPdf } from "@/lib/download";
import { cn } from "@/lib/utils";

const TRANSLATE_LANGUAGES = [
  { name: "Hindi", code: "hi" },
  { name: "Bengali", code: "bn" },
  { name: "Telugu", code: "te" },
  { name: "Marathi", code: "mr" },
  { name: "Tamil", code: "ta" },
  { name: "Gujarati", code: "gu" },
  { name: "Kannada", code: "kn" },
  { name: "Malayalam", code: "ml" },
  { name: "Odia", code: "or" },
  { name: "Punjabi", code: "pa" },
  { name: "Assamese", code: "as" },
  { name: "Urdu", code: "ur" },
];

export default function TranslationCentrePage() {
  const { data: translations, isLoading } = useOrderTranslations();
  const translate = useAiTranslate();
  const publish = usePublishTranslations();
  const [speakingLang, setSpeakingLang] = React.useState<string | null>(null);
  const [verified, setVerified] = React.useState<Set<string>>(new Set());
  const [source, setSource] = React.useState(
    "The court, having heard the counsel for both parties, orders that interim protection granted earlier shall continue until the next date of hearing.",
  );
  const [target, setTarget] = React.useState("ta");
  const [result, setResult] = React.useState<{ translatedText: string; language: string; provider: string } | null>(null);

  const runTranslation = async () => {
    if (!source.trim()) return;
    setResult(null);
    try {
      const res = await translate.mutateAsync({ text: source, target });
      setResult(res);
    } catch {
      toast.error("Translation failed. Please try again.");
    }
  };

  const done = translations?.filter((t) => t.status === "COMPLETE").length ?? 0;
  const avgConfidence = translations?.length
    ? Math.round(translations.reduce((a, t) => a + t.confidence, 0) / translations.length)
    : 0;

  const speak = (t: Translation) => {
    if (speakingLang === t.languageCode) {
      stopSpeaking();
      setSpeakingLang(null);
      return;
    }
    const ok = speakText(t.body, t.languageCode, (speaking) => {
      if (!speaking) setSpeakingLang(null);
    });
    if (ok) setSpeakingLang(t.languageCode);
    else toast.error("Speech not supported in this browser");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Translation Centre"
        description="Every signed order is rendered into the 12 scheduled Indian languages, human-verified, and playable aloud in your browser."
        breadcrumbs={[{ label: "Orders", href: "/orders" }, { label: "Translations" }]}
        actions={
          <>
            <Button variant="primary" size="sm" className="gap-1.5" onClick={() => publish.mutate(undefined)} disabled={publish.isPending}>
              {publish.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
              {publish.isPending ? "Generating…" : "Publish all languages"}
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <Link href="/orders">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile icon={<Languages className="h-4 w-4" />} label="Languages covered" value={`${done}/12`} sub="scheduled Indian languages" tint="from-brand-royal to-brand-electric" />
        <StatTile icon={<ShieldCheck className="h-4 w-4" />} label="Average confidence" value={`${avgConfidence}%`} sub="AI translation quality" tint="from-emerald-500 to-teal-500" />
        <StatTile icon={<CheckCheck className="h-4 w-4" />} label="Human review" value={`${12 - verified.size} pending`} sub="verified by court reviewers" tint="from-violet-500 to-fuchsia-500" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-brand-electric" /> Language pipeline
          </CardTitle>
          <CardDescription>Translation · human verification · in-browser playback</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {translations?.map((t, i) => (
                <motion.div
                  key={t.languageCode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <div className="group relative h-full overflow-hidden rounded-2xl border p-4 transition-shadow hover:shadow-lift">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-display text-lg font-bold leading-none">{t.language}</p>
                        <p className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">{t.languageCode}</p>
                      </div>
                      <div className="text-right">
                        {t.status === "COMPLETE" ? (
                          <Badge variant="success" className="gap-1"><Check className="h-3 w-3" /> Published</Badge>
                        ) : (
                          <Badge variant="warning" className="gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Translating</Badge>
                        )}
                        <p className="mt-1.5 text-[11px] font-semibold text-brand-electric">{t.confidence}%</p>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>Translation quality</span><span className="font-mono">{t.confidence}/100</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full bg-gradient-to-r transition-all duration-500",
                            t.status === "COMPLETE" ? "from-emerald-500 to-teal-400" : "from-amber-500 to-orange-400",
                          )}
                          style={{ width: `${t.status === "COMPLETE" ? 100 : 62}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      {t.status === "COMPLETE" ? (
                        <>
                          <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => speak(t)}>
                            {speakingLang === t.languageCode ? <Pause className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                            {speakingLang === t.languageCode ? "Stop" : "Voice"}
                          </Button>
                          <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => {
                            downloadPdf(`${t.language}-summary.pdf`, [
                              `NYAYAFLOW — ${t.language.toUpperCase()} ORDER SUMMARY`,
                              `Language: ${t.language} (${t.languageCode})`,
                              `Confidence: ${t.confidence}%`,
                              `Status: Published`,
                              "",
                              t.body,
                            ]);
                            toast.success(`${t.language} summary PDF downloaded`);
                          }}>
                            <Download className="h-3.5 w-3.5" /> PDF
                          </Button>
                          <Button
                            size="sm"
                            variant={verified.has(t.languageCode) ? "secondary" : "ghost"}
                            className="flex-1 gap-1"
                            onClick={() => {
                              setVerified((prev) => {
                                const next = new Set(prev);
                                if (next.has(t.languageCode)) {
                                  next.delete(t.languageCode);
                                  toast.info(`${t.language} verification withdrawn`);
                                } else {
                                  next.add(t.languageCode);
                                  toast.success(`${t.language} translation verified by court reviewer`);
                                }
                                return next;
                              });
                            }}
                          >
                            <CheckCheck className="h-3.5 w-3.5" /> {verified.has(t.languageCode) ? "Verified" : "Verify"}
                          </Button>
                        </>
                      ) : (
                        <div className="flex w-full items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                          <Sparkles className="h-3.5 w-3.5 animate-pulse text-brand-electric" />
                          AI generating in {t.language}…
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-brand-electric" /> Instant translation
          </CardTitle>
          <CardDescription>Live AI translation into any of the 12 scheduled Indian languages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <textarea
                value={source}
                onChange={(e) => setSource(e.target.value)}
                rows={5}
                className="w-full resize-none rounded-2xl border bg-muted/40 p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-electric/40"
                placeholder="Paste an order excerpt to translate…"
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="h-9 rounded-xl border bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-electric/40"
                >
                  {TRANSLATE_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.name}</option>
                  ))}
                </select>
                <Button size="sm" variant="primary" className="gap-1.5" onClick={runTranslation} disabled={translate.isPending || !source.trim()}>
                  {translate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                  Translate
                </Button>
              </div>
            </div>
            <div className="min-h-[140px] rounded-2xl border border-brand-electric/20 bg-brand-electric/[0.04] p-3">
              {translate.isPending ? (
                <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-electric" /> Translating with AI…
                </div>
              ) : result ? (
                <>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {result.language} output
                    </p>
                    <Badge variant={result.provider === "deterministic" || result.provider === "mock" ? "secondary" : "success"} className="gap-1">
                      <Sparkles className="h-3 w-3" /> {result.provider}
                    </Badge>
                  </div>
                  <p className="text-sm leading-relaxed">{result.translatedText}</p>
                </>
              ) : (
                <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  The AI translation will appear here.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-electric" /> How it works
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            {[
              { step: "01", title: "Extract", desc: "The signed order is parsed into findings, directions and deadlines." },
              { step: "02", title: "Translate", desc: "Neural machine translation renders plain-language summaries into 12 languages." },
              { step: "03", title: "Verify", desc: "Confidence scoring flags low-quality segments for human court-language review." },
              { step: "04", title: "Deliver", desc: "PDF, SMS, WhatsApp and voice channels reach citizens in their own language." },
            ].map((s) => (
              <div key={s.step} className="relative rounded-2xl border p-4">
                <span className="font-display text-3xl font-bold text-brand-electric/20">{s.step}</span>
                <h4 className="mt-2 text-sm font-semibold">{s.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatTile({ icon, label, value, sub, tint }: { icon: React.ReactNode; label: string; value: string; sub: string; tint: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-glow", tint)}>{icon}</div>
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold leading-none">{value}</p>
          <p className="mt-1 truncate text-xs font-medium text-foreground">{label}</p>
          <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}
