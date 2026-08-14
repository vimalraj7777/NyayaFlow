"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  REVIEW: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  PUBLISHED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  SENT: "bg-brand-electric/10 text-brand-electric",
  CANCELLED: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export default function AdminOrdersPage() {
  const { data: orders, isLoading } = useOrders();
  const [query, setQuery] = React.useState("");
  const rows = (orders ?? []).filter((o) => !query || `${o.caseNumber} ${o.aiSummary} ${o.caseTitle}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Summaries"
        description="AI-drafted order summaries generated across the registry."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Order summaries" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Generated orders</CardTitle>
            <CardDescription>{rows.length} of {orders?.length ?? 0} shown</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search orders…" className="h-9 w-64 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border">
              {rows.map((o, i) => (
                <div key={o.id} className={cn("flex flex-wrap items-center gap-3 p-3 transition-colors hover:bg-accent/40", i > 0 && "border-t border-border/60")}>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-semibold">{o.caseNumber}</p>
                    <p className="truncate text-sm font-medium">{o.caseTitle}</p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{o.aiSummary}</p>
                  </div>
                  <Badge variant="info">{o.type}</Badge>
                  <Badge className={cn("capitalize", STATUS_STYLES[o.status])}>{o.status.toLowerCase()}</Badge>
                  <span className="text-[11px] text-muted-foreground">{o.date}</span>
                </div>
              ))}
              {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No order summaries yet. Generate one from a case file.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
