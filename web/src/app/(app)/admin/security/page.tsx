"use client";

import * as React from "react";
import { Loader2, Lock, LogOut, RefreshCw, ShieldAlert, ShieldCheck, UserX } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUsers, useAuditLogs, useSystemHealth } from "@/hooks/use-data";
import { api, ApiError } from "@/lib/api/client";
import { toast } from "sonner";

export default function AdminSecurityPage() {
  const { data: users, isLoading: loadingUsers } = useAdminUsers();
  const { data: audit } = useAuditLogs();
  const { data: health } = useSystemHealth();
  const [scanning, setScanning] = React.useState(false);
  const [scanResult, setScanResult] = React.useState<string | null>(null);
  const [flushing, setFlushing] = React.useState(false);

  const mfaCount = users?.filter((u) => u.twoFactorEnabled).length ?? 0;
  const suspended = users?.filter((u) => u.status === "SUSPENDED") ?? [];
  const mfaOff = users?.filter((u) => !u.twoFactorEnabled) ?? [];
  const failedAttempts = audit?.filter((a) => a.status === "FAILED" || a.action.includes("LOGIN_FAILED")).length ?? 0;

  const runScan = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const res = await api.admin.securityScan();
      setScanResult(res.message);
      toast.success("Security scan complete");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const flushCache = async () => {
    setFlushing(true);
    try {
      await api.admin.flushCache();
      toast.success("Cache flushed");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not flush cache");
    } finally {
      setFlushing(false);
    }
  };

  const overall = health && Object.values(health).every((s) => s.status !== "unavailable");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Centre"
        description="Posture, threat checks and privileged-session hygiene."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Security" }]}
        actions={
          <Button variant="primary" size="sm" className="gap-1.5" onClick={runScan} disabled={scanning}>
            {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            Run security scan
          </Button>
        }
      />

      {scanResult && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-500" />
          <span>{scanResult}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="font-display text-2xl font-bold">{loadingUsers ? "…" : `${mfaCount}/${users?.length ?? 0}`}</p>
            <p className="mt-0.5 text-sm font-medium">Accounts with 2FA</p>
            <p className="text-[11px] text-muted-foreground">{loadingUsers ? "loading" : mfaCount === (users?.length ?? 0) ? "full coverage" : `${(users?.length ?? 0) - mfaCount} without MFA`}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="font-display text-2xl font-bold">{suspended.length}</p>
            <p className="mt-0.5 text-sm font-medium">Suspended accounts</p>
            <p className="text-[11px] text-muted-foreground">{suspended.length === 0 ? "no suspended accounts" : "access revoked immediately"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="font-display text-2xl font-bold">{failedAttempts}</p>
            <p className="mt-0.5 text-sm font-medium">Failed sign-in attempts</p>
            <p className="text-[11px] text-muted-foreground">in the audit trail</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="font-display text-2xl font-bold">{overall ? "Good" : "Review"}</p>
            <p className="mt-0.5 text-sm font-medium">Service posture</p>
            <p className="text-[11px] text-muted-foreground">{health ? Object.values(health).some((s) => s.status === "unavailable") ? "some services unavailable" : "all services reporting" : "loading"}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><ShieldAlert className="h-4 w-4 text-brand-electric" /> Accounts needing attention</CardTitle>
            <CardDescription>MFA gaps and suspended identities</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {loadingUsers ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)
            ) : mfaOff.length === 0 && suspended.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">All accounts are healthy.</p>
            ) : (
              <>
                {mfaOff.map((u) => (
                  <div key={u.id} className="flex items-center justify-between rounded-xl border border-amber-500/20 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500"><Lock className="h-4 w-4" /></div>
                      <div>
                        <p className="text-sm font-medium">{u.name}</p>
                        <p className="text-[11px] text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                    <Badge variant="warning">MFA off</Badge>
                  </div>
                ))}
                {suspended.map((u) => (
                  <div key={u.id} className="flex items-center justify-between rounded-xl border border-rose-500/20 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500"><UserX className="h-4 w-4" /></div>
                      <div>
                        <p className="text-sm font-medium">{u.name}</p>
                        <p className="text-[11px] text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                    <Badge variant="destructive">Suspended</Badge>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><RefreshCw className="h-4 w-4 text-brand-electric" /> Operational controls</CardTitle>
            <CardDescription>Privileged actions are written to the audit trail</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            <div className="flex items-center justify-between rounded-xl border p-3.5">
              <div>
                <p className="text-sm font-medium">Flush in-memory caches</p>
                <p className="text-xs text-muted-foreground">Clears mock-run-time user, document and notification caches</p>
              </div>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={flushCache} disabled={flushing}>
                {flushing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
                Flush
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Security events — logins, OTP failures, password resets, session revocations and admin changes — are recorded in
              the immutable <span className="font-mono">AuditLog</span> and visible in{" "}
              <a href="/admin/audit" className="text-brand-electric underline-offset-4 hover:underline">Audit Trail</a>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
