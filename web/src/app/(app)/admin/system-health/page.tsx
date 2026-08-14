"use client";

import * as React from "react";
import { Activity, CheckCircle2, Database, Loader2, RefreshCw, Server, ServerCog, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSystemHealth } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

const SERVICE_LABELS: Record<string, string> = {
  api: "API Gateway",
  database: "Database",
  redis: "Redis cache",
  ai: "AI engine",
  storage: "Document storage",
  email: "Email gateway",
  sms: "SMS gateway",
  whatsapp: "WhatsApp gateway",
};

export default function SystemHealthPage() {
  const { data: health, isLoading, refetch, isFetching } = useSystemHealth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health"
        description="Live status of every platform service, probed from the API."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "System health" }]}
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Re-run probe
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2"><Activity className="h-4 w-4 text-brand-electric" /> Service status</CardTitle>
            <CardDescription>Latest values from the /health/deep probe</CardDescription>
          </div>
          {health && (
            <Badge variant={Object.values(health).every((s) => s.status === "operational") ? "success" : "warning"}>
              {Object.values(health).every((s) => s.status === "operational") ? "All operational" : "Degraded"}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="grid gap-3 pt-0 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading || !health
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
            : Object.entries(health).map(([key, svc]) => {
                const ok = svc.status === "operational";
                const Icon = ok ? CheckCircle2 : XCircle;
                return (
                  <div key={key} className={cn("rounded-2xl border p-4", ok ? "border-emerald-500/20" : svc.status === "degraded" ? "border-amber-500/20" : "border-rose-500/20")}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", ok ? "bg-emerald-500/10 text-emerald-500" : svc.status === "degraded" ? "bg-amber-500/10 text-amber-500" : "bg-rose-500/10 text-rose-500")}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <p className="text-sm font-medium">{SERVICE_LABELS[key] ?? key}</p>
                      </div>
                      <Badge variant={ok ? "success" : svc.status === "degraded" ? "warning" : "destructive"}>{svc.status}</Badge>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{svc.detail}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">Checked at {new Date(svc.checkedAt).toLocaleTimeString("en-IN")}</p>
                  </div>
                );
              })}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-start gap-3 p-5 text-sm">
          <ServerCog className="mt-0.5 h-5 w-5 shrink-0 text-brand-electric" />
          <div>
            <p className="font-semibold">About this probe</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Services report <span className="font-mono">operational</span>, <span className="font-mono">degraded</span> or{" "}
              <span className="font-mono">unavailable</span>. Delivery providers (email, SMS, WhatsApp) and the AI engine
              report <span className="font-mono">unavailable</span> when no provider key is configured on the server — the
              platform never pretends a channel is live when it is not. Configure providers via environment variables to move
              them to operational.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Server className="h-4 w-4 text-brand-electric" /> API</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            REST + JSON under <span className="font-mono text-xs">/api</span>, OpenAPI docs at{" "}
            <span className="font-mono text-xs">/docs</span>. Rate-limited per IP with exponential backoff on OTP flows.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Database className="h-4 w-4 text-brand-electric" /> Data</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            PostgreSQL via Prisma when <span className="font-mono text-xs">USE_MOCK=false</span>. The deterministic mock runtime
            mirrors the same repository interface so nothing breaks when infrastructure is absent.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><ServerCog className="h-4 w-4 text-brand-electric" /> Config</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            All provider keys are read server-side from environment variables and are never exposed to the browser.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
