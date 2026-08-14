"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BellRing, CalendarClock, CheckCheck, FileText, MessageSquareText, ShieldAlert, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications } from "@/hooks/use-data";
import type { ApiNotification } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Bell> = {
  HEARING: CalendarClock,
  ORDER: FileText,
  CONFLICT: ShieldAlert,
  REMINDER: CalendarClock,
  SYSTEM: Sparkles,
  TRANSLATION: MessageSquareText,
};

const TONES: Record<string, string> = {
  HEARING: "text-brand-electric bg-brand-electric/10",
  ORDER: "text-brand-royal bg-brand-royal/10",
  CONFLICT: "text-destructive bg-destructive/10",
  REMINDER: "text-amber-500 bg-amber-500/10",
  SYSTEM: "text-brand-emerald bg-brand-emerald/10",
  TRANSLATION: "text-sky-500 bg-sky-500/10",
};

const FILTERS = ["all", "HEARING", "ORDER", "CONFLICT", "TRANSLATION", "SYSTEM"] as const;

export default function NotificationsPage() {
  const { data: notifications, isLoading } = useNotifications();
  const [readIds, setReadIds] = React.useState<Set<string>>(new Set());
  const [filter, setFilter] = React.useState<string>("all");

  const isRead = (n: ApiNotification) => n.read || readIds.has(n.id);
  const rows = (notifications ?? []).filter((n) => filter === "all" || n.type === filter);
  const unread = rows.filter((n) => !isRead(n)).length;

  const markAll = () => setReadIds(new Set((notifications ?? []).map((n) => n.id)));
  const markOne = (id: string) =>
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Hearing reminders, order updates, AI conflict alerts and system notices."
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" onClick={markAll} disabled={unread === 0}>
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
              filter === f ? "bg-gradient-to-r from-brand-royal to-brand-electric text-white shadow-glow" : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {f === "all" ? "All" : f.toLowerCase()}
          </button>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">{unread} unread</span>
      </div>

      <Card>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2 pt-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
          ) : (
            <div className="overflow-hidden rounded-2xl">
              <AnimatePresence initial={false}>
                {rows.map((n, i) => {
                  const Icon = ICONS[n.type];
                  const read = isRead(n);
                  return (
                    <motion.div
                      key={n.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className={cn("group flex items-start gap-3 border-b border-border/50 p-4 transition-colors last:border-0 hover:bg-accent/40", !read && "bg-brand-electric/[0.03]")}
                    >
                      <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", TONES[n.type])}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">{n.title}</p>
                          {!read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-electric" />}
                          <Badge variant={n.type === "CONFLICT" ? "destructive" : "secondary"} className="capitalize">{n.type.toLowerCase()}</Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{n.description}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground/70">{n.time}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        {!read && (
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-brand-electric" onClick={() => markOne(n.id)}>
                            Mark read
                          </Button>
                        )}
                        {n.href && (
                          <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" asChild>
                            <Link href={n.href}>View</Link>
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {rows.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Bell className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold">All caught up</p>
                    <p className="max-w-xs text-sm text-muted-foreground">No {filter === "all" ? "" : filter.toLowerCase() + " "}notifications right now. We'll notify you here.</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
