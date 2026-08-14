"use client";

import { BrainCircuit, FileText, Languages, ScrollText, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useSystemHealth } from "@/hooks/use-data";

const CAPABILITIES = [
  { icon: FileText, label: "Order summaries", desc: "Drafts structured summaries from the case file. Output is always reviewed by a judge before publication." },
  { icon: Languages, label: "Translations", desc: "Translates orders into scheduled languages via the AI engine; judge approves before registry publication." },
  { icon: Sparkles, label: "Scheduling advice", desc: "Suggests hearing slots and flags conflicts; the clerk or judge makes the final assignment." },
  { icon: ScrollText, label: "Search & chat", desc: "Semantic retrieval over published judgments and court rules, clearly labelled as AI-assisted." },
];

export default function AdminAiPage() {
  const { data: health, isLoading } = useSystemHealth();
  const ai = health?.ai;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Engine"
        description="Configuration and honesty guarantees for machine-assisted features."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "AI engine" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric"><BrainCircuit className="h-5 w-5" /></div>
            <div>
              <CardTitle>Provider status</CardTitle>
              <CardDescription>Reported live by the server probe</CardDescription>
            </div>
          </div>
          {isLoading || !ai ? <Skeleton className="h-5 w-24 rounded-full" /> : <Badge variant={ai.status === "operational" ? "success" : ai.status === "degraded" ? "warning" : "destructive"}>{ai.status}</Badge>}
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-xs leading-relaxed text-muted-foreground">{ai ? ai.detail : "Probing provider…"}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {CAPABILITIES.map(({ icon: Icon, label, desc }) => (
          <Card key={label}>
            <CardHeader className="flex-row items-start gap-3 space-y-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-electric/10 text-brand-electric"><Icon className="h-4 w-4" /></div>
              <div>
                <CardTitle className="text-sm">{label}</CardTitle>
                <CardDescription className="mt-1">{desc}</CardDescription>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="flex items-start gap-3 p-5 text-sm">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-electric" />
          <div>
            <p className="font-semibold">Decision-support only</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              AI output is advisory. Every order summary, translation and schedule suggestion carries a visible
              "AI-generated, needs review" label until a judge or clerk approves it. Nothing is ever published to the
              registry or delivered to parties without a human sign-off.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
