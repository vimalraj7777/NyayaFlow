"use client";

import * as React from "react";
import { Gavel, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useJudges } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

export default function AdminJudgesPage() {
  const { data: judges, isLoading } = useJudges();
  const [query, setQuery] = React.useState("");
  const rows = (judges ?? []).filter((j: { name: string }) => !query || j.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Judges"
        description="Bench roster, workload and disposal indicators."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Judges" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Bench roster</CardTitle>
            <CardDescription>{rows.length} of {judges?.length ?? 0} shown</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search judges…" className="h-9 w-64 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((j) => (
                <div key={j.id} className="rounded-2xl border p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric"><Gavel className="h-4.5 w-4.5" /></div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{j.honorific} {j.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{(j.specialization ?? []).join(" · ") || "General"}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3 text-xs">
                    <span className="text-muted-foreground">{j.pendingCases} pending</span>
                    <Badge variant={j.workloadIndex >= 80 ? "destructive" : j.workloadIndex >= 55 ? "warning" : "success"}>Workload {j.workloadIndex}</Badge>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", j.workloadIndex >= 80 ? "bg-rose-500" : "bg-gradient-to-r from-brand-royal to-brand-electric")} style={{ width: `${Math.min(100, j.workloadIndex)}%` }} />
                  </div>
                </div>
              ))}
              {rows.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">No judges match your search.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
