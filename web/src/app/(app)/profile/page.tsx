"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Bell, CreditCard, KeyRound, Languages, Loader2, Mail, MapPin, Phone, Save, ShieldCheck, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api/client";
import { initials } from "@/lib/utils";
import { toast } from "sonner";

export default function ProfilePage() {
  const { session, updateUser } = useAuth();
  const user = session?.user;
  const [lang, setLang] = React.useState(() => {
    try {
      return window.localStorage.getItem("nyayaflow.lang") ?? "en";
    } catch {
      return "en";
    }
  });
  const [notifPrefs, setNotifPrefs] = React.useState<Record<string, boolean>>({
    hearings: true,
    orders: true,
    conflicts: false,
    reminders: true,
    translations: true,
  });
  const [saving, setSaving] = React.useState(false);
  const [name, setName] = React.useState(user?.name ?? "");
  const [phone, setPhone] = React.useState(user?.phone ?? "");
  const [currentPw, setCurrentPw] = React.useState("");
  const [newPw, setNewPw] = React.useState("");
  const [confirmPw, setConfirmPw] = React.useState("");
  const [changingPw, setChangingPw] = React.useState(false);

  if (!user) return null;

  const saveLang = (value: string) => {
    setLang(value);
    try {
      window.localStorage.setItem("nyayaflow.lang", value);
    } catch {
      /* ignore */
    }
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      const updated = await api.users.update({
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      updateUser({ name: updated.name, phone: updated.phone });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    if (newPw.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match");
      return;
    }
    setChangingPw(true);
    try {
      const res = await api.users.changePassword(currentPw, newPw);
      toast.success(res.message ?? "Password updated");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update password");
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Your account details, language and notification preferences."
        actions={
          <Button variant="primary" size="sm" className="gap-1.5" onClick={saveAll} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save changes
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                <Avatar className="h-20 w-20 text-xl ring-2 ring-border ring-offset-4 ring-offset-background">
                  <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-display text-lg font-bold">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.title}</p>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  <Badge variant="success">Verified</Badge>
                  <Badge variant="secondary" className="capitalize">{user.role.toLowerCase()}</Badge>
                  {user.twoFactorEnabled && <Badge variant="info" className="gap-1"><ShieldCheck className="h-3 w-3" /> 2FA</Badge>}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <UserIcon className="h-4 w-4 text-brand-electric" /> Account
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0 text-sm">
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Full name</Label>
                <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-phone">Phone</Label>
                <Input id="p-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
              </div>
              <p className="flex items-center gap-2.5 text-muted-foreground"><Mail className="h-4 w-4 text-brand-electric" /> {user.email}</p>
              <p className="flex items-center gap-2.5 text-muted-foreground"><MapPin className="h-4 w-4 text-brand-electric" /> High Court of Delhi, New Delhi</p>
              <div className="flex gap-2 border-t border-border/50 pt-3">
                <Button variant="outline" size="sm" className="flex-1 gap-1.5" asChild>
                  <Link href="/profile/security"><KeyRound className="h-3.5 w-3.5" /> Security</Link>
                </Button>
                <Button variant="outline" size="sm" className="flex-1 gap-1.5" asChild>
                  <Link href="/profile/subscription"><CreditCard className="h-3.5 w-3.5" /> Billing</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Languages className="h-4 w-4 text-brand-electric" /> Language & accessibility
              </CardTitle>
              <CardDescription>Choose the language you want NyayaFlow to use.</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-2">
                {[
                  { code: "en", name: "English" },
                  { code: "hi", name: "हिंदी" },
                  { code: "ta", name: "தமிழ்" },
                  { code: "bn", name: "বাংলা" },
                  { code: "te", name: "తెలుగు" },
                ].map((l) => (
                  <button
                    key={l.code}
                    onClick={() => saveLang(l.code)}
                    className={lang === l.code ? "rounded-full border border-brand-electric bg-brand-electric/10 px-3.5 py-1.5 text-xs font-medium text-brand-electric" : "rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Bell className="h-4 w-4 text-brand-electric" /> Notification preferences
              </CardTitle>
              <CardDescription>Choose how you want to be notified.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {(
                [
                  { key: "hearings", label: "Hearing reminders", desc: "Before every scheduled hearing" },
                  { key: "orders", label: "Order updates", desc: "When an order affects your cases" },
                  { key: "conflicts", label: "AI conflict alerts", desc: "Double-booking and backlog warnings" },
                  { key: "reminders", label: "Deadline reminders", desc: "For pending compliance dates" },
                  { key: "translations", label: "Translation publications", desc: "When a summary is published in your language" },
                ] as const
              ).map((p) => (
                <label key={p.key} className="flex cursor-pointer items-center justify-between rounded-xl border p-3.5">
                  <div>
                    <p className="text-sm font-medium">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs[p.key]}
                    onClick={() => setNotifPrefs((prev) => ({ ...prev, [p.key]: !prev[p.key] }))}
                    className={notifPrefs[p.key] ? "h-6 w-11 rounded-full bg-gradient-to-r from-brand-royal to-brand-electric p-0.5 transition-colors" : "h-6 w-11 rounded-full bg-muted p-0.5 transition-colors"}
                  >
                    <span className={notifPrefs[p.key] ? "block h-5 w-5 rounded-full bg-white transition-transform" : "block h-5 w-5 translate-x-0 rounded-full bg-white transition-transform"} />
                  </button>
                </label>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <KeyRound className="h-4 w-4 text-brand-electric" /> Change password
              </CardTitle>
              <CardDescription>Use at least 8 characters with a mix of letters and numbers.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 pt-0 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="current">Current password</Label>
                <Input id="current" type="password" placeholder="••••••••" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new">New password</Label>
                <Input id="new" type="password" placeholder="••••••••" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm new</Label>
                <Input id="confirm" type="password" placeholder="••••••••" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
              </div>
              <div className="sm:col-span-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={changePassword}
                  disabled={changingPw}
                >
                  {changingPw ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Update password
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
