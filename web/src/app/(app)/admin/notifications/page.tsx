"use client";

import * as React from "react";
import { Bell, BellRing, Check, Loader2, Send } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications } from "@/hooks/use-data";
import { api, ApiError } from "@/lib/api/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AdminNotificationsPage() {
  const { data: notifications, isLoading, refetch } = useNotifications();
  const [markingAll, setMarkingAll] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [message, setMessage] = React.useState("");

  const markAll = async () => {
    setMarkingAll(true);
    try {
      await api.notifications.markAllRead();
      toast.success("All notifications marked as read");
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to mark as read");
    } finally {
      setMarkingAll(false);
    }
  };

  const markRead = async (id: string) => {
    try {
      await api.notifications.markRead(id);
      refetch();
    } catch {
      toast.error("Failed to update notification");
    }
  };

  const send = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error("Title and message are required");
      return;
    }
    setSending(true);
    try {
      await api.notifications.create({ type: "SYSTEM", title: title.trim(), description: message.trim() });
      toast.success("Notification sent");
      setTitle("");
      setMessage("");
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Broadcast platform-wide announcements and review the notice feed."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Notifications" }]}
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" onClick={markAll} disabled={markingAll}>
            {markingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Mark all read
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Bell className="h-4 w-4 text-brand-electric" /> Notice feed</CardTitle>
            <CardDescription>Latest notices for this account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)
            ) : (notifications ?? []).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              (notifications ?? []).map((n) => (
                <button key={n.id} onClick={() => !n.read && markRead(n.id)} className={cn("flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-accent/40", n.read ? "border-border/60" : "border-brand-electric/30 bg-brand-electric/5")}>
                  <div className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", n.read ? "bg-muted text-muted-foreground" : "bg-brand-electric/10 text-brand-electric")}>
                    <BellRing className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{n.title}</p>
                      <span className="text-[10px] text-muted-foreground">{n.time}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.description}</p>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Send className="h-4 w-4 text-brand-electric" /> Broadcast</CardTitle>
            <CardDescription>Pushed to every user's feed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="h-9 w-full rounded-lg border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric" />
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message" rows={4} className="w-full resize-none rounded-lg border border-border bg-card/60 px-3 py-2 text-sm outline-none focus:border-brand-electric" />
            <Button className="w-full gap-1.5" onClick={send} disabled={sending}>
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send notification
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
