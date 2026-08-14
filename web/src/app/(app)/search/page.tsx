"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CalendarDays, FileText, Filter, Loader2, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSearch } from "@/hooks/use-data";
import { cn, relativeTime } from "@/lib/utils";
import type { SearchApiResult } from "@/lib/api/client";

const SUGGESTIONS = [
  "interim relief in arbitration matter involving Infotech Solutions",
  "order on maintenance under Section 125",
  "bail conditions in NDPS appeal",
  "cause list for Justice Rathore today",
  "status quo orders on property disputes",
];

type Result = SearchApiResult;

export default function SearchPage() {
  const search = useSearch();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<Result[]>([]);
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [searched, setSearched] = React.useState(false);

  const runSearch = async (q?: string) => {
    const term = (q ?? query).trim();
    if (!term) return;
    setSearched(true);
    setQuery(term);
    try {
      const res = await search.mutateAsync(term);
      setResults(res.results);
    } catch {
      setResults([]);
    }
  };

  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q && q.trim()) void runSearch(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = typeFilter === "all" ? results : results.filter((r) => r.type === typeFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Semantic Search"
        description="Search every case, order and cause list in plain language. Powered by judicial embeddings."
      />

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-3 rounded-2xl border border-brand-electric/30 bg-gradient-to-r from-brand-royal/5 to-brand-electric-bright/5 px-4 py-1 focus-within:border-brand-electric">
            <Search className="h-5 w-5 shrink-0 text-brand-electric" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runSearch()}
              placeholder="Describe what you're looking for in plain language…"
              className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              aria-label="Search"
            />
            <AnimatePresence>
              {query && (
                <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuery("")} className="text-muted-foreground hover:text-foreground" aria-label="Clear">
                  <X className="h-4 w-4" />
                </motion.button>
              )}
            </AnimatePresence>
            <Button variant="primary" className="gap-1.5" onClick={() => runSearch()} disabled={search.isPending}>
              {search.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Search
            </Button>
          </div>

          {!searched && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Try:</span>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => runSearch(s)}
                  className="rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-brand-electric/40 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {searched && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {search.isPending ? "Searching across 142,630 records…" : <><span className="font-semibold text-foreground">{visible.length}</span> results for “<span className="font-medium text-foreground">{query}</span>” · 0.4s</>}
            </p>
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              {["all", "CASE", "ORDER", "HEARING"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors",
                    typeFilter === t ? "bg-gradient-to-r from-brand-royal to-brand-electric text-white shadow-glow" : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {search.isPending ? (
            <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />)}</div>
          ) : (
            <AnimatePresence>
              <div className="space-y-3">
                {visible.map((r, i) => (
                  <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                    <Link href={r.href} className="block rounded-2xl border p-4 transition-all hover:border-brand-electric/30 hover:bg-accent/30 hover:shadow-lift">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-brand-electric">{r.title}</span>
                            <Badge variant={r.type === "ORDER" ? "success" : r.type === "HEARING" ? "info" : "secondary"} className="gap-1">
                              {r.type === "CASE" && <FileText className="h-3 w-3" />}
                              {r.type === "ORDER" && <Sparkles className="h-3 w-3" />}
                              {r.type === "HEARING" && <CalendarDays className="h-3 w-3" />}
                              {r.type.toLowerCase()}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.subtitle}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground/70">Last updated {relativeTime(r.date)}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-sm font-bold text-emerald-500">{r.score}%</span>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${r.score}%` }} />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
                {visible.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No results in this category.</p>}
              </div>
            </AnimatePresence>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-brand-electric" /> Search intelligence</CardTitle>
              <CardDescription>How results are ranked</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {[
                { label: "Semantic similarity to your query", pct: 92 },
                { label: "Recency of the record", pct: 74 },
                { label: "Jurisdiction match", pct: 88 },
                { label: "Citation graph influence", pct: 63 },
              ].map((s) => (
                <div key={s.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="font-semibold">{s.pct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand-royal to-brand-electric" style={{ width: `${s.pct}%` }} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
