"use client";

import * as React from "react";
import { Scale, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useLawyers } from "@/hooks/use-data";

export default function AdminLawyersPage() {
  const { data: lawyers, isLoading } = useLawyers();
  const [query, setQuery] = React.useState("");
  const rows = (lawyers ?? []).filter((l: { name: string }) => !query || l.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lawyers"
        description="Empanelled advocates and their active caseload."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Lawyers" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Advocate registry</CardTitle>
            <CardDescription>{rows.length} of {lawyers?.length ?? 0} shown</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search lawyers…" className="h-9 w-64 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((l: { id: string; name: string; city: string; pendingCases: number }) => (
                <div key={l.id} className="flex items-center gap-3 rounded-2xl border p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500"><Scale className="h-4.5 w-4.5" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{l.name}</p>
                    <p className="text-[11px] text-muted-foreground">{l.city}</p>
                  </div>
                  <Badge variant="secondary">{l.pendingCases} cases</Badge>
                </div>
              ))}
              {rows.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">No lawyers match your search.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
