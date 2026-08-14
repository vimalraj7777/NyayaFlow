"use client";

import * as React from "react";
import { DoorOpen, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCourtrooms } from "@/hooks/use-data";

export default function AdminCourtroomsPage() {
  const { data: courtrooms, isLoading } = useCourtrooms();
  const [query, setQuery] = React.useState("");
  const rows = (courtrooms ?? []).filter((r: { name: string }) => !query || r.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courtrooms"
        description="Hearing rooms, capacity and floor allocation."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Courtrooms" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Courtroom directory</CardTitle>
            <CardDescription>{rows.length} of {courtrooms?.length ?? 0} shown</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courtrooms…" className="h-9 w-64 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((r: { id: string; name: string; floor: number; capacity: number }) => (
                <div key={r.id} className="flex items-center gap-3 rounded-2xl border p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric"><DoorOpen className="h-4.5 w-4.5" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.name}</p>
                    <p className="text-[11px] text-muted-foreground">Floor {r.floor} · seats {r.capacity}</p>
                  </div>
                  <Badge variant="success">Available</Badge>
                </div>
              ))}
              {rows.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">No courtrooms match your search.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
