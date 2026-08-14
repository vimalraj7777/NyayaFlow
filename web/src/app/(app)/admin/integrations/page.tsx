"use client";

import { Cable, Loader2, Mail, MessageSquare, RefreshCw, Smartphone, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useSystemHealth } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

const CHANNELS = [
  { key: "email", label: "Email gateway", desc: "OTP delivery, case status and court-day reminders via SMTP.", icon: Mail },
  { key: "sms", label: "SMS gateway", desc: "OTP and time-critical alerts as text messages.", icon: Smartphone },
  { key: "whatsapp", label: "WhatsApp Business", desc: "Optional channel for notices and hearing reminders.", icon: MessageSquare },
  { key: "ai", label: "AI engine", desc: "LLM provider for order summaries, translations and chat.", icon: Volume2 },
  { key: "storage", label: "Document storage", desc: "Object store for filings and exhibits.", icon: Cable },
] as const;

export default function AdminIntegrationsPage() {
  const { data: health, isLoading, refetch, isFetching } = useSystemHealth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        description="External providers the platform talks to. Status is probed live from the API."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Integrations" }]}
        actions={
          <button onClick={() => refetch()} className="flex items-center gap-1.5 text-xs text-brand-electric hover:underline">
            {isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Re-probe
          </button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {CHANNELS.map(({ key, label, desc, icon: Icon }) => {
          const svc = health?.[key];
          return (
            <Card key={key}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric"><Icon className="h-4.5 w-4.5" /></div>
                  <div>
                    <CardTitle className="text-sm">{label}</CardTitle>
                    <CardDescription className="mt-0.5 max-w-xs">{desc}</CardDescription>
                  </div>
                </div>
                {isLoading || !svc ? (
                  <Skeleton className="h-5 w-20 rounded-full" />
                ) : (
                  <Badge variant={svc.status === "operational" ? "success" : svc.status === "degraded" ? "warning" : "destructive"}>{svc.status}</Badge>
                )}
              </CardHeader>
              <CardContent className="pt-0">
                <p className={cn("text-xs leading-relaxed text-muted-foreground")}>
                  {svc ? svc.detail : "Probing…"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-5 text-sm">
          <p className="font-semibold">Configuring a provider</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Provider keys are set on the server via environment variables (see{" "}
            <span className="font-mono">server/.env.example</span>) and never reach the browser. A channel reports{" "}
            <span className="font-mono">unavailable</span> until its key is configured — the platform will not claim a
            delivery or an AI call that it cannot make. Nothing on this page stores secrets.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
