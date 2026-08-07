"use client";

import * as React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Activity, ArrowUpRight, ClipboardList, Database, FileBarChart, ScrollText, ServerCog, ShieldCheck, ShieldAlert, UserCog, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUsers, useAuditLogs, useDashboardMetrics } from "@/hooks/use-data";
import { cn, relativeTime } from "@/lib/utils";

export default function AdminOverviewPage() {
  const { data: users, isLoading: loadingUsers } = useAdminUsers();
  const { data: audit } = useAuditLogs();
  const { data: metrics, isLoading } = useDashboardMetrics();

  const roleCounts = (["JUDGE", "LAWYER", "LITIGANT", "STAFF"] as const).map((r) => ({
    role: r,
    count: users?.filter((u) => u.role === r).length ?? 0,
  }));

  const failedLogins = audit?.filter((a) => a.action.includes("sign-in") && a.status === "FAILED").length ?? 0;
  const recent = audit?.slice(0, 6) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Console"
        description="Platform administration, identity, access control and system health."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5"><ClipboardList className="h-3.5 w-3.5" /> Activity logs</Button>
            <Button variant="primary" size="sm" className="gap-1.5" asChild>
              <Link href="/admin/users"><UserCog className="h-3.5 w-3.5" /> Manage users</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat icon={<Users className="h-4 w-4" />} label="Total users" value={users ? String(users.length) : "—"} sub={`${users?.filter((u) => u.status === "ACTIVE").length ?? 0} active`} tint="from-brand-royal to-brand-electric" />
        <AdminStat icon={<ShieldAlert className="h-4 w-4" />} label="Failed sign-ins" value={String(failedLogins)} sub="last 14 days" tint="from-rose-500 to-red-500" />
        <AdminStat icon={<Activity className="h-4 w-4" />} label="System uptime" value="99.97%" sub="last 90 days" tint="from-emerald-500 to-teal-500" />
        <AdminStat icon={<Database className="h-4 w-4" />} label="Data size" value="2.4 TB" sub="incl. transcripts & orders" tint="from-violet-500 to-fuchsia-500" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><ServerCog className="h-4 w-4 text-brand-electric" /> Platform health</CardTitle>
              <CardDescription>All systems operational</CardDescription>
            </div>
            <Badge variant="success" className="gap-1"><ShieldCheck className="h-3 w-3" /> Operational</Badge>
          </CardHeader>
          <CardContent className="grid gap-3 pt-0 sm:grid-cols-2">
            {[
              { name: "API Gateway", detail: "99.99% · 240 req/s", pct: 100, ok: true },
              { name: "AI Summarisation engine", detail: "Healthy · 1.2s p95", pct: 100, ok: true },
              { name: "Translation pipeline", detail: "Healthy · 12 languages", pct: 100, ok: true },
              { name: "SMS / WhatsApp gateway", detail: "Healthy · 14k msgs/hr", pct: 100, ok: true },
              { name: "Audio generation", detail: "Healthy · 96/slot", pct: 100, ok: true },
              { name: "Backup & DR", detail: "Last backup 04:00 IST", pct: 100, ok: true },
            ].map((s) => (
              <div key={s.name} className="rounded-xl border p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{s.name}</p>
                  <span className={cn("h-2 w-2 rounded-full", s.ok ? "bg-emerald-500" : "bg-rose-500")} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{s.detail}</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4 text-brand-electric" /> Users by role</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {loadingUsers
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)
              : roleCounts.map((r) => {
                  const pct = users?.length ? Math.round((r.count / users.length) * 100) : 0;
                  return (
                    <div key={r.role}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize text-muted-foreground">{r.role.toLowerCase()}</span>
                        <span className="font-semibold">{r.count}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand-royal to-brand-electric" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
            <Link href="/admin/users" className="flex items-center justify-between rounded-xl bg-muted/40 p-3 text-xs text-brand-electric transition-colors hover:bg-muted">
              View all users <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><ScrollText className="h-4 w-4 text-brand-electric" /> Recent audit activity</CardTitle>
              <CardDescription>Immutable trail of privileged actions</CardDescription>
            </div>
            <Button variant="outline" size="sm" className="gap-1" asChild>
              <Link href="/admin/audit"><FileBarChart className="h-3.5 w-3.5" /> Full log</Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
            ) : (
              <div className="space-y-1">
                {recent.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/40">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", a.severity === "CRITICAL" ? "bg-rose-500" : a.severity === "WARNING" ? "bg-amber-500" : a.status === "FAILED" ? "bg-rose-400" : "bg-emerald-500")} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">
                        <span className="font-medium">{a.actor}</span>{" "}
                        <span className="text-muted-foreground">{a.action}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">{a.resource} · {a.ip}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{relativeTime(a.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ClipboardList className="h-4 w-4 text-brand-electric" /> Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {[
              { label: "Invite a user", icon: UserCog, href: "/admin/users" },
              { label: "Generate pendency report", icon: FileBarChart, href: "/admin/reports" },
              { label: "Review audit trail", icon: ScrollText, href: "/admin/audit" },
            ].map((a) => (
              <Link key={a.label} href={a.href} className="flex items-center justify-between rounded-xl border p-3 text-sm transition-colors hover:bg-accent/40">
                <span className="flex items-center gap-2.5"><a.icon className="h-4 w-4 text-brand-electric" /> {a.label}</span>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <p className="text-sm font-semibold">Security posture: Strong</p>
                <p className="mt-0.5 text-xs text-muted-foreground">MFA adoption at 92%. Review the 3 suspended accounts and 1 role elevation request pending approval.</p>
              </div>
            </div>
            <Button size="sm" variant="outline" className="gap-1" asChild>
              <Link href="/admin/audit"><ShieldCheck className="h-3.5 w-3.5" /> Security centre</Link>
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function AdminStat({ icon, label, value, sub, tint }: { icon: React.ReactNode; label: string; value: string; sub: string; tint: string }) {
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
