"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Loader2, Laptop, Phone, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api/client";
import { toast } from "sonner";

interface SessionRow {
  id: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  current: boolean;
}

function describeAgent(ua: string | null): string {
  if (!ua) return "Unknown device";
  if (/Windows/i.test(ua)) return "Windows device";
  if (/Macintosh|Mac OS/i.test(ua)) return "macOS device";
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android device";
  if (/Linux/i.test(ua)) return "Linux device";
  return ua.slice(0, 48);
}

export default function SecurityPage() {
  const { session, updateUser } = useAuth();
  const user = session?.user;
  const [twoFactor, setTwoFactor] = React.useState(user?.twoFactorEnabled ?? false);
  const [sessions, setSessions] = React.useState<SessionRow[]>([]);
  const [loadingSessions, setLoadingSessions] = React.useState(true);
  const [saving2fa, setSaving2fa] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);

  const loadSessions = React.useCallback(async () => {
    setLoadingSessions(true);
    try {
      setSessions(await api.users.sessions());
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  React.useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const toggle2fa = async () => {
    setSaving2fa(true);
    try {
      const next = !twoFactor;
      await api.users.update({ twoFactorEnabled: next });
      setTwoFactor(next);
      updateUser({ twoFactorEnabled: next });
      toast.success(next ? "Two-factor authentication enabled" : "Two-factor authentication disabled");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update 2FA settings");
    } finally {
      setSaving2fa(false);
    }
  };

  const revokeAll = async () => {
    setRevokingId("__all__");
    try {
      await api.users.revokeAllSessions();
      toast.success("All other sessions signed out");
      loadSessions();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not sign out sessions");
    } finally {
      setRevokingId(null);
    }
  };

  const revokeSession = async (id: string) => {
    setRevokingId(id);
    try {
      await api.users.revokeSession(id);
      toast.success("Session signed out");
      loadSessions();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not revoke session");
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security & 2FA"
        description="Protect your account with multi-factor authentication and session controls."
        breadcrumbs={[{ label: "Profile", href: "/profile" }, { label: "Security" }]}
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link href="/profile"><ArrowLeft className="h-3.5 w-3.5" /> Back to profile</Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-brand-electric" /> Two-factor authentication</CardTitle>
            <CardDescription>Require a verification code at sign-in.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-xl border p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500"><Smartphone className="h-4 w-4" /></div>
                <div>
                  <p className="text-sm font-medium">One-time password (OTP)</p>
                  <p className="text-xs text-muted-foreground">A code is sent to your registered email or phone at sign-in</p>
                </div>
              </div>
              <Badge variant={twoFactor ? "success" : "secondary"}>{twoFactor ? "Enabled" : "Disabled"}</Badge>
            </div>
            <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={toggle2fa} disabled={saving2fa}>
              {saving2fa ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
              {twoFactor ? "Disable 2FA" : "Enable 2FA"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-brand-electric" /> Registered contact</CardTitle>
            <CardDescription>OTP codes are only ever sent to this address or number.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="flex items-center justify-between rounded-xl border p-3.5">
              <div>
                <p className="text-sm font-medium">{user?.phone ?? "No phone number on file"}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
              {user?.phone ? <Badge variant="success">Registered</Badge> : <Badge variant="secondary">Email only</Badge>}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm"><RefreshCw className="h-4 w-4 text-brand-electric" /> Active sessions</CardTitle>
              <CardDescription>Devices currently signed in to your account</CardDescription>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={revokeAll} disabled={revokingId !== null}>
              {revokingId === "__all__" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Sign out all others
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-0">
            {loadingSessions ? (
              <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading sessions…
              </div>
            ) : sessions.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No active sessions.</p>
            ) : (
              sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-electric/10 text-brand-electric">
                      {/iPhone|iPad|Android/i.test(s.userAgent ?? "") ? <Smartphone className="h-4 w-4" /> : <Laptop className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{describeAgent(s.userAgent)}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.ip ?? "unknown IP"} · signed in {new Date(s.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.current ? <Badge variant="info">This device</Badge> : s.revokedAt ? <Badge variant="secondary">Revoked</Badge> : <Badge variant="success">Active</Badge>}
                    {!s.current && !s.revokedAt && (
                      <Button variant="ghost" size="sm" className="gap-1" onClick={() => revokeSession(s.id)} disabled={revokingId === s.id}>
                        {revokingId === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                        Revoke
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
