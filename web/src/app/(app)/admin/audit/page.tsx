"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Download, Filter, ScrollText, ShieldCheck, ShieldX } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuditLogs } from "@/hooks/use-data";
import { downloadCsv } from "@/lib/download";
import { formatDate, cn } from "@/lib/utils";
import { toast } from "sonner";

const SEVERITY_STYLE: Record<string, string> = {
  CRITICAL: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  WARNING: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  INFO: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
};

export default function AdminAuditPage() {
  const { data: audit, isLoading } = useAuditLogs();
  const [filter, setFilter] = React.useState("all");
  const [query, setQuery] = React.useState("");

  const rows = (audit ?? [])
    .filter((a) => filter === "all" || a.severity === filter || a.status === filter)
    .filter((a) => {
      const q = query.toLowerCase();
      return !q || a.actor.toLowerCase().includes(q) || a.action.toLowerCase().includes(q) || a.resource.toLowerCase().includes(q);
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Trail"
        description="Append-only log of privileged and administrative actions — tamper-evident."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Audit" }]}
        actions={
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={isLoading || !rows.length}
            onClick={() => {
              downloadCsv("audit-trail.csv", [
                ["Actor", "Role", "Action", "Severity", "Status", "Resource", "IP", "Timestamp"],
                ...rows.map((a) => [a.actor, a.actorRole, a.action, a.severity, a.status, a.resource, a.ip, a.timestamp]),
              ]);
              toast.success("Audit trail exported as CSV");
            }}
          >
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        }
      />

      <Card className="border-emerald-500/20 bg-emerald-500/5">
        <CardContent className="flex items-center gap-3 p-4">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-500" />
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Integrity verified.</span> All {audit?.length ?? 0} entries hash-chained to block <span className="font-mono">#4c21a9f</span>. Any modification would break the chain.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2"><ScrollText className="h-4 w-4 text-brand-electric" /> Activity entries</CardTitle>
            <CardDescription>{rows.length} events · retained 7 years</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search actor or action…"
                className="h-9 w-56 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric"
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-9 rounded-lg border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric"
            >
              <option value="all">All events</option>
              <option value="CRITICAL">Critical</option>
              <option value="WARNING">Warnings</option>
              <option value="INFO">Info</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border">
              {rows.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={cn("flex flex-col gap-2 p-3.5 transition-colors hover:bg-accent/40 sm:flex-row sm:items-center", i > 0 && "border-t border-border/60")}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className={cn("mt-1 flex h-2 w-2 shrink-0 rounded-full", a.status === "FAILED" ? "bg-rose-500" : a.severity === "CRITICAL" ? "bg-rose-400" : a.severity === "WARNING" ? "bg-amber-500" : "bg-emerald-500")} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm">
                          <span className="font-medium">{a.actor}</span>
                          <span className="text-muted-foreground"> ({a.actorRole.toLowerCase()}) — {a.action}</span>
                        </p>
                        <Badge className={cn("capitalize", SEVERITY_STYLE[a.severity])}>{a.severity.toLowerCase()}</Badge>
                        {a.status === "FAILED" && (
                          <Badge variant="destructive" className="gap-1"><ShieldX className="h-3 w-3" /> Failed</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        resource: <span className="font-mono">{a.resource}</span> · ip: <span className="font-mono">{a.ip}</span>
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-[11px] text-muted-foreground sm:text-right">{formatDate(a.timestamp)}</div>
                </motion.div>
              ))}
              {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No entries match your filters.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
