"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { Ban, ChevronLeft, ChevronRight, KeyRound, Loader2, Mail, Plus, Search, ShieldCheck, UserCog, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUsers } from "@/hooks/use-data";
import { api, ApiError } from "@/lib/api/client";
import { relativeTime, cn } from "@/lib/utils";
import { toast } from "sonner";
import type { AdminUser } from "@/lib/mock/data";

const ROLE_STYLES: Record<string, string> = {
  SUPER_ADMIN: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  ADMIN: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  JUDGE: "bg-brand-royal/10 text-brand-royal dark:text-brand-electric",
  LAWYER: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  STAFF: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  LITIGANT: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
};

const PAGE_SIZE = 8;

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { data: users, isLoading } = useAdminUsers();
  const [query, setQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteName, setInviteName] = React.useState("");
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState("STAFF");
  const [inviting, setInviting] = React.useState(false);
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "users"] });

  const toggleSuspend = async (u: AdminUser) => {
    const nextStatus = u.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    setBusyId(u.id);
    try {
      await api.admin.updateUser(u.id, { status: nextStatus });
      invalidate();
      toast.success(nextStatus === "SUSPENDED" ? `${u.name} suspended — access revoked immediately` : `${u.name} reactivated`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update user status");
    } finally {
      setBusyId(null);
    }
  };

  const sendInvite = async () => {
    if (!inviteName.trim() || !inviteEmail.trim()) {
      toast.error("Name and email are required");
      return;
    }
    setInviting(true);
    setTempPassword(null);
    try {
      const res = await api.admin.createUser({ name: inviteName.trim(), email: inviteEmail.trim(), role: inviteRole });
      setTempPassword(res.temporaryPassword ?? null);
      invalidate();
      setInviteName("");
      setInviteEmail("");
      toast.success("User created");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create user");
    } finally {
      setInviting(false);
    }
  };

  const filtered = (users ?? []).filter((u) => {
    const q = query.toLowerCase();
    const matchesQuery = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    return matchesQuery && matchesRole;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  React.useEffect(() => {
    setPage(1);
  }, [query, roleFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Permissions"
        description="Identity, roles and access control across the platform."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Users" }]}
        actions={
          <Button variant="primary" size="sm" className="gap-1.5" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" /> Add user
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>All users</CardTitle>
            <CardDescription>{filtered.length} of {users?.length ?? 0} shown</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or email…"
                className="h-9 w-56 rounded-lg border border-border bg-card/60 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-brand-electric"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric"
            >
              <option value="all">All roles</option>
              {Object.keys(ROLE_STYLES).map((r) => <option key={r} value={r}>{r.toLowerCase()}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border">
              {pageRows.map((u, i) => (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={cn("flex items-center gap-3 p-3 transition-colors hover:bg-accent/40", i > 0 && "border-t border-border/60")}
                >
                  <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white", ["bg-brand-royal", "bg-brand-electric", "bg-emerald-500", "bg-violet-500", "bg-rose-500", "bg-sky-500"][u.name.length % 6])}>
                    {u.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{u.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{u.email}</p>
                  </div>
                  <div className="hidden md:block">
                    <p className="max-w-[220px] truncate text-xs text-muted-foreground">{u.title}</p>
                  </div>
                  <Badge className={cn("capitalize", ROLE_STYLES[u.role])}>{u.role.toLowerCase()}</Badge>
                  <div className="flex items-center gap-1.5">
                    {u.twoFactorEnabled ? (
                      <span className="flex items-center gap-1 text-[11px] text-emerald-500"><ShieldCheck className="h-3 w-3" /> MFA</span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] text-amber-500"><KeyRound className="h-3 w-3" /> MFA off</span>
                    )}
                    <Badge variant={u.status === "SUSPENDED" ? "destructive" : "success"} className="capitalize">{u.status.toLowerCase()}</Badge>
                  </div>
                  <span className="hidden w-24 shrink-0 text-right text-[11px] text-muted-foreground lg:block">{relativeTime(u.lastActiveAt)}</span>
                  <Button size="icon-sm" variant="ghost" onClick={() => toggleSuspend(u)} disabled={busyId === u.id} aria-label={`Toggle ${u.name} status`} title={u.status === "SUSPENDED" ? "Reactivate user" : "Suspend user"}>
                    {busyId === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className={cn("h-4 w-4", u.status === "SUSPENDED" && "text-emerald-500")} />}
                  </Button>
                </motion.div>
              ))}
              {pageRows.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No users match your filters.</p>}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-1.5">
              <Button size="icon-sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={cn(
                    "h-8 w-8 rounded-lg text-xs font-medium transition-colors",
                    page === i + 1 ? "bg-gradient-to-r from-brand-royal to-brand-electric text-white shadow-glow" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {i + 1}
                </button>
              ))}
              <Button size="icon-sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><UserCog className="h-4 w-4 text-brand-electric" /> Role permissions</CardTitle>
          <CardDescription>Capability matrix by role</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 font-semibold">Capability</th>
                  {["Admin", "Judge", "Advocate", "Staff", "Citizen"].map((r) => <th key={r} className="pb-3 text-center font-semibold">{r}</th>)}
                </tr>
              </thead>
              <tbody>
                {[
                  ["View dashboard", true, true, true, true, true],
                  ["Schedule cause lists", false, true, false, true, false],
                  ["AI conflict resolution", false, true, true, true, false],
                  ["Generate order summaries", false, true, false, true, false],
                  ["Approve & sign orders", false, true, false, false, false],
                  ["View translations", false, true, true, true, true],
                  ["Manage users & roles", true, false, false, false, false],
                  ["Access audit trail", true, false, false, false, false],
                  ["View own cases", false, false, true, false, true],
                ].map((row) => (
                  <tr key={String(row[0])} className="border-b border-border/40 last:border-0">
                    <td className="py-2.5 text-muted-foreground">{row[0]}</td>
                    {row.slice(1).map((has, i) => (
                      <td key={i} className="py-2.5 text-center">
                        <span className={cn("mx-auto flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold", has ? "bg-emerald-500/15 text-emerald-500" : "bg-muted text-muted-foreground/40")}>
                          {has ? "✓" : "–"}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => setInviteOpen(false)}>
          <div className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-lift" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Add a user</h3>
              <button onClick={() => setInviteOpen(false)} className="rounded-lg p-1 text-muted-foreground hover:bg-accent" aria-label="Close">✕</button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">The user will receive a secure one-time password to sign in.</p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Full name</label>
                <input value={inviteName} onChange={(e) => setInviteName(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric" placeholder="e.g. Kavita Rao" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Work email</label>
                <input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric" placeholder="name@court.nic.in" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Role</label>
                <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="h-10 w-full rounded-xl border border-border bg-card/60 px-3 text-sm outline-none focus:border-brand-electric">
                  {Object.keys(ROLE_STYLES).map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              {tempPassword && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">Temporary password</p>
                  <code className="mt-1 block break-all font-mono text-sm">{tempPassword}</code>
                  <p className="mt-1 text-muted-foreground">Share this securely. The user must change it on first sign-in.</p>
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => { setInviteOpen(false); setTempPassword(null); }}>Close</Button>
              <Button variant="primary" size="sm" className="gap-1.5" onClick={sendInvite} disabled={inviting}>
                {inviting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                {tempPassword ? "Add another" : "Create user"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
