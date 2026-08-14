"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCases } from "@/hooks/use-data";
import { cn, formatDate } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  HEARING: "bg-brand-electric/10 text-brand-electric",
  ADJOURNED: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  DISPOSED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  TRANSFERRED: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
};

export default function AdminCasesPage() {
  const { data: cases, isLoading } = useCases();
  const [query, setQuery] = React.useState("");
  const rows = (cases ?? []).filter((c) => {
    const q = query.toLowerCase();
    return !q || `${c.caseNumber} ${c.title} ${c.parties.petitioner} ${c.parties.respondent}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cases"
        description="All registered matters across the registry."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Cases" }]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Case registry</CardTitle>
            <CardDescription>{rows.length} of {cases?.length ?? 0} shown</CardDescription>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search case number, title, parties…" className="h-9 w-72 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none focus:border-brand-electric" />
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border">
              {rows.map((c, i) => (
                <div key={c.id} className={cn("flex flex-wrap items-center gap-3 p-3 transition-colors hover:bg-accent/40", i > 0 && "border-t border-border/60")}>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-semibold">{c.caseNumber}</p>
                    <p className="truncate text-sm font-medium">{c.title}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{c.parties.petitioner} vs {c.parties.respondent}</p>
                  </div>
                  <Badge variant="secondary">{c.type}</Badge>
                  <Badge className={cn("capitalize", STATUS_STYLES[c.status])}>{c.status.toLowerCase()}</Badge>
                  <span className="text-[11px] text-muted-foreground">{c.nextHearing ? `Next: ${formatDate(c.nextHearing)}` : formatDate(c.filedAt)}</span>
                  <Link href="/admin" className="text-xs text-brand-electric hover:underline">Open</Link>
                </div>
              ))}
              {rows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No cases match your filters.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
