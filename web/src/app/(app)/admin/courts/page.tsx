"use client";

import * as React from "react";
import { Landmark, Loader2, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCourts } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

export default function AdminCourtsPage() {
  const { data: courts, isLoading } = useCourts();
  const [query, setQuery] = React.useState("");

  const rows = (courts ?? []).filter((c: { name: string; city?: string }) => !query || `${c.name} ${c.city ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courts"
        description="Registry-wide court directory and caseload summary."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Courts" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Registered courts</CardTitle>
            <CardDescription>{rows.length} of {courts?.length ?? 0} shown</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courts…" className="h-9 w-64 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {rows.map((c: { id: string; name: string; shortName: string; city: string; state: string; type: string; judges: number; pendingCases: number; disposalRate: number; utilization: number }) => (
                <div key={c.id} className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric"><Landmark className="h-4.5 w-4.5" /></div>
                      <div>
                        <p className="text-sm font-semibold">{c.name}</p>
                        <p className="text-[11px] text-muted-foreground">{c.city}, {c.state}</p>
                      </div>
                    </div>
                    <Badge variant="secondary">{c.type}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border/50 pt-3 text-center">
                    <div><p className="text-sm font-bold">{c.judges}</p><p className="text-[10px] text-muted-foreground">JUDGES</p></div>
                    <div><p className="text-sm font-bold">{c.pendingCases.toLocaleString("en-IN")}</p><p className="text-[10px] text-muted-foreground">PENDING</p></div>
                    <div><p className="text-sm font-bold">{c.disposalRate}%</p><p className="text-[10px] text-muted-foreground">DISPOSAL</p></div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-muted-foreground"><span>Utilisation</span><span>{c.utilization}%</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", c.utilization >= 80 ? "bg-gradient-to-r from-brand-royal to-brand-electric" : "bg-emerald-500")} style={{ width: `${c.utilization}%` }} />
                    </div>
                  </div>
                </div>
              ))}
              {rows.length === 0 && <p className="col-span-2 py-8 text-center text-sm text-muted-foreground">No courts match your search.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
