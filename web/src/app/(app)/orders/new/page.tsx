"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, FileCheck2, FileText, Loader2, ShieldAlert, Sparkles, Wand2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCases, useGenerateOrderSummary } from "@/hooks/use-data";
import { toast } from "sonner";

export default function NewOrderPage() {
  const { data: cases, isLoading } = useCases();
  const generate = useGenerateOrderSummary();
  const [caseId, setCaseId] = React.useState<string>("");

  const selected = cases?.find((c) => c.id === caseId);
  const generated = generate.data as
    | { summary?: string; keyFindings?: string[]; directions?: string[]; confidence?: number }
    | undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="New Order Summary"
        description="Generate a plain-language summary from a signed order — grounded in the transcript, ready for translation."
        breadcrumbs={[{ label: "Orders", href: "/orders" }, { label: "New" }]}
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link href="/orders">
              <ArrowRight className="h-3.5 w-3.5 rotate-180" /> Back to orders
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-electric" /> Pick a case
              </CardTitle>
              <CardDescription>Select the matter you want to summarise</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <select
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric"
                disabled={isLoading}
              >
                <option value="">Select a case…</option>
                {cases?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.caseNumber} — {c.title}
                  </option>
                ))}
              </select>

              {selected && (
                <div className="rounded-xl border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-electric">{selected.caseNumber}</span>
                    <Badge variant="secondary" className="capitalize">{selected.type.toLowerCase()}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm font-medium">{selected.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {selected.parties.petitioner} vs {selected.parties.respondent}
                  </p>
                </div>
              )}

              <Button
                variant="primary"
                className="w-full gap-1.5"
                disabled={!caseId || generate.isPending}
                onClick={() => {
                  generate.mutate(caseId);
                  toast.info("AI is reading the signed order…");
                }}
              >
                {generate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                {generate.isPending ? "Generating summary…" : "Generate with AI"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-electric" /> How it works
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0 text-xs leading-relaxed text-muted-foreground">
              <p><span className="font-semibold text-foreground">1 · Extract</span> — the signed order is parsed into findings, directions and deadlines.</p>
              <p><span className="font-semibold text-foreground">2 · Draft</span> — a neutral, plain-language summary is generated.</p>
              <p><span className="font-semibold text-foreground">3 · Verify</span> — grounded against the source; low-confidence parts are flagged.</p>
              <p><span className="font-semibold text-foreground">4 · Publish</span> — translated into 12 languages and delivered to parties.</p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          {generate.isPending ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-brand-electric" />
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold">Drafting summary…</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Grounding the summary against the order text and transcript. This usually takes a few seconds.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : generated ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardHeader className="flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-brand-electric" /> AI Summary
                    </CardTitle>
                    <CardDescription>{selected?.caseNumber} · verifiable against source</CardDescription>
                  </div>
                  {typeof generated.confidence === "number" && (
                    <Badge variant="success">{(generated.confidence ?? 0) >= 90 ? `${generated.confidence}% confident` : `${generated.confidence}%`}</Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm leading-relaxed">{generated.summary ?? "Summary generated."}</p>
                  {(generated.keyFindings?.length ?? 0) > 0 && (
                    <div>
                      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <FileCheck2 className="h-3.5 w-3.5" /> Key findings
                      </h4>
                      <ul className="space-y-1.5">
                        {generated.keyFindings?.map((f, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-electric" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(generated.directions?.length ?? 0) > 0 && (
                    <div>
                      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <ShieldAlert className="h-3.5 w-3.5" /> Directions to parties
                      </h4>
                      <ul className="space-y-1.5">
                        {generated.directions?.map((d, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            {d}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 border-t border-border/50 pt-4">
                    <Button
                      variant="primary"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => {
                        toast.success("Draft saved to order summaries");
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" /> Save as draft
                    </Button>
                    <Button variant="outline" size="sm" className="gap-1.5" asChild>
                      <Link href="/orders/translations">Translate into 12 languages</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-electric/10 text-brand-electric">
                  <Wand2 className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="font-display text-base font-semibold">Select a case to begin</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    The AI-generated summary, key findings and directions will appear here for review before publishing.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
