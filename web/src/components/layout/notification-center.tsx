"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BellRing, CalendarClock, FileText, MessageSquareText, ShieldAlert, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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

export function NotificationCenter() {
  const { data: notifications, isLoading } = useNotifications();
  const [readIds, setReadIds] = React.useState<Set<string>>(new Set());
  const [open, setOpen] = React.useState(false);

  const isRead = (n: ApiNotification) => n.read || readIds.has(n.id);
  const unread = notifications?.filter((n) => !isRead(n)).length ?? 0;

  const markAllRead = () => {
    setReadIds(new Set((notifications ?? []).map((n) => n.id)));
  };

  const markOneRead = (id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          {unread > 0 ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-br from-brand-royal to-brand-electric px-1 text-[9px] font-bold text-white"
              >
                {unread}
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="font-display text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">{unread} unread</p>
          </div>
          <Button variant="ghost" size="sm" className="text-xs text-brand-electric" onClick={markAllRead} disabled={unread === 0}>
            Mark all read
          </Button>
        </div>
        <ScrollArea className="h-[380px]">
          {isLoading && (
            <div className="space-y-2 p-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-16 rounded-xl" />
              ))}
            </div>
          )}
          {notifications?.map((n) => (
            <NotificationRow key={n.id} item={n} read={isRead(n)} onOpen={() => { setOpen(false); markOneRead(n.id); }} />
          ))}
        </ScrollArea>        <div className="border-t p-2">
          <Link href="/notifications" onClick={() => setOpen(false)} className="block rounded-lg py-2 text-center text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function NotificationRow({ item, read, onOpen }: { item: ApiNotification; read: boolean; onOpen: () => void }) {
  const Icon = ICONS[item.type] ?? Bell;
  const content = (
    <div className="flex items-start gap-3">
      <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", TONES[item.type] ?? "bg-muted text-muted-foreground")}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium">{item.title}</p>
          {!read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-electric" />}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.description}</p>
        <p className="mt-1 text-[11px] text-muted-foreground/70">{item.time}</p>
      </div>
      <Badge variant={item.type === "CONFLICT" ? "destructive" : "secondary"} className="shrink-0 capitalize">
        {item.type.toLowerCase()}
      </Badge>
    </div>
  );
  if (!item.href) return <div className="block px-4 py-3">{content}</div>;
  return (
    <Link href={item.href} onClick={onOpen} className="block px-4 py-3 transition-colors hover:bg-accent/60">
      {content}
    </Link>
  );
}
