"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, FileText, Languages, Loader2, MessageCircle, Plus, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders, usePublishTranslations } from "@/hooks/use-data";
import { cn, relativeTime } from "@/lib/utils";
import { shareWhatsApp } from "@/lib/download";
import { toast } from "sonner";

const STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft", cls: "bg-muted text-muted-foreground" },
  REVIEW: { label: "Needs review", cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  PUBLISHED: { label: "Published", cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  SENT: { label: "Delivered", cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
};

export default function OrdersPage() {
  const { data: orders, isLoading } = useOrders();
  const publish = usePublishTranslations();
  const [filter, setFilter] = React.useState<string>("all");

  const handleResend = (o: { id: string; caseNumber: string; caseTitle: string; aiSummary: string }) => {
    shareWhatsApp(`✅ Case update — ${o.caseNumber}: ${o.caseTitle}. ${o.aiSummary} — NyayaFlow`);
    toast.success("Opening WhatsApp to resend the update");
  };

  const filtered = orders?.filter((o) => filter === "all" || o.status === filter) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Summaries"
        description="AI-extracted findings, directions and deadlines from every signed order — translated into 12 languages."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <Link href="/orders/translations">
                <Languages className="h-3.5 w-3.5" /> Translation Centre
              </Link>
            </Button>
            <Button variant="primary" size="sm" className="gap-1.5" asChild>
              <Link href="/orders/new">
                <Plus className="h-3.5 w-3.5" /> New Order
              </Link>
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {["all", "DRAFT", "REVIEW", "PUBLISHED", "SENT"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
                filter === s ? "bg-gradient-to-r from-brand-royal to-brand-electric text-white shadow-glow" : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {s === "all" ? "All orders" : s.toLowerCase()}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-brand-electric" />
          {orders?.filter((o) => o.status === "REVIEW").length ?? 0} awaiting judicial sign-off
        </div>
      </div>

      <div className="space-y-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
          : filtered.map((o, i) => {
              const st = STATUS_STYLES[o.status];
              return (
                <motion.div
                  key={o.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="group transition-shadow hover:shadow-lift">
                    <CardContent className="p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-royal/10 text-brand-royal dark:text-brand-electric">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-brand-electric">{o.caseNumber}</span>
                            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", st.cls)}>{st.label}</span>
                            <Badge variant="secondary" className="capitalize">{o.type.toLowerCase()}</Badge>
                            {o.risk.level === "HIGH" && <Badge variant="destructive">High risk</Badge>}
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold">{o.caseTitle}</h3>
                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{o.aiSummary}</p>
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                            <span>{o.judgeName}</span>
                            <span>{relativeTime(o.date)}</span>
                            <span className="flex items-center gap-1">
                              <Languages className="h-3 w-3" /> 12 languages
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 lg:flex-col lg:items-end">
                          {o.status === "REVIEW" && (
                            <Button size="sm" className="gap-1" asChild>
                              <Link href={`/orders/${o.id}`}>
                                <Sparkles className="h-3.5 w-3.5" /> Review
                              </Link>
                            </Button>
                          )}
                          {o.status === "PUBLISHED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1"
                              onClick={() => publish.mutate(o.id)}
                              disabled={publish.isPending}
                            >
                              {publish.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />} Publish
                            </Button>
                          )}
                          {o.status === "SENT" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1"
                              onClick={() => handleResend(o)}
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> Resend
                            </Button>
                          )}
                          {o.status === "DRAFT" && (
                            <Button size="sm" className="gap-1" asChild>
                              <Link href={`/orders/${o.id}`}>
                                <Sparkles className="h-3.5 w-3.5" /> Finalise
                              </Link>
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="gap-1 text-brand-electric" asChild>
                            <Link href={`/orders/${o.id}`}>
                              Open <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
      </div>
    </div>
  );
}
