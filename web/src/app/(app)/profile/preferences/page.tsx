"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Eye, Loader2, Moon, Save, Type } from "lucide-react";
import { useTheme } from "next-themes";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const PREF_KEY = "nyayaflow.preferences";

type Prefs = { density: "comfortable" | "compact"; reducedMotion: boolean; fontSize: "A" | "A+" | "A++"; digest: "Weekly" | "Daily" | "None" };

function readStored(): Prefs {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (raw) return { ...defaults, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    // ignore malformed storage
  }
  return defaults;
}

const defaults: Prefs = { density: "comfortable", reducedMotion: false, fontSize: "A+", digest: "Weekly" };

export default function PreferencesPage() {
  const { theme, setTheme } = useTheme();
  const [stored, setStored] = React.useState<Prefs>(() => readStored());
  const [density, setDensity] = React.useState<Prefs["density"]>(stored.density);
  const [reducedMotion, setReducedMotion] = React.useState(stored.reducedMotion);
  const [fontSize, setFontSize] = React.useState<Prefs["fontSize"]>(stored.fontSize);
  const [digest, setDigest] = React.useState<Prefs["digest"]>(stored.digest);
  const [saving, setSaving] = React.useState(false);

  const save = () => {
    setSaving(true);
    const next: Prefs = { density, reducedMotion, fontSize, digest };
    window.localStorage.setItem(PREF_KEY, JSON.stringify(next));
    setStored(next);
    window.setTimeout(() => {
      setSaving(false);
      toast.success("Preferences saved on this device");
    }, 300);
  };

  const activeTheme = theme ?? "system";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Preferences"
        description="Tune NyayaFlow to how you like to work."
        breadcrumbs={[{ label: "Profile", href: "/profile" }, { label: "Preferences" }]}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <Link href="/profile"><ArrowLeft className="h-3.5 w-3.5" /> Back to profile</Link>
            </Button>
            <Button variant="primary" size="sm" className="gap-1.5" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Eye className="h-4 w-4 text-brand-electric" /> Appearance</CardTitle>
            <CardDescription>Theme and density</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0">
            <div>
              <p className="mb-2 text-xs font-medium">Theme</p>
              <div className="flex gap-2">
                {(["system", "light", "dark"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTheme(t)}
                    className={activeTheme === t ? "flex-1 rounded-xl border border-brand-electric bg-brand-electric/10 px-3 py-2.5 text-xs font-medium capitalize text-brand-electric" : "flex-1 rounded-xl border px-3 py-2.5 text-xs font-medium capitalize text-muted-foreground hover:text-foreground"}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium">Density</p>
              <div className="flex gap-2">
                {(["comfortable", "compact"] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDensity(d)}
                    className={density === d ? "flex-1 rounded-xl border border-brand-electric bg-brand-electric/10 px-3 py-2.5 text-xs font-medium capitalize text-brand-electric" : "flex-1 rounded-xl border px-3 py-2.5 text-xs font-medium capitalize text-muted-foreground hover:text-foreground"}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Moon className="h-4 w-4 text-brand-electric" /> Motion & reading</CardTitle>
            <CardDescription>Accessibility options</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border p-3.5">
              <div>
                <p className="text-sm font-medium">Reduce motion</p>
                <p className="text-xs text-muted-foreground">Minimise animations across the app</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reducedMotion}
                onClick={() => setReducedMotion((v) => !v)}
                className={reducedMotion ? "h-6 w-11 rounded-full bg-gradient-to-r from-brand-royal to-brand-electric p-0.5" : "h-6 w-11 rounded-full bg-muted p-0.5"}
              >
                <span className={reducedMotion ? "block h-5 w-5 rounded-full bg-white transition-transform" : "block h-5 w-5 rounded-full bg-white transition-transform"} />
              </button>
            </label>
            <div className="flex items-center justify-between rounded-xl border p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-electric/10 text-brand-electric"><Type className="h-4 w-4" /></div>
                <div>
                  <p className="text-sm font-medium">Font size</p>
                  <p className="text-xs text-muted-foreground">Screen reader friendly</p>
                </div>
              </div>
              <div className="flex gap-1.5">
                {(["A", "A+", "A++"] as const).map((f) => (
                  <button key={f} onClick={() => setFontSize(f)} className={fontSize === f ? "h-8 w-8 rounded-lg bg-brand-electric/10 text-xs font-bold text-brand-electric" : "h-8 w-8 rounded-lg bg-muted text-xs font-bold text-muted-foreground hover:text-foreground"}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border p-3.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-electric/10 text-brand-electric"><Bell className="h-4 w-4" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Email digest</p>
                <p className="text-xs text-muted-foreground">Weekly summary of your matters</p>
              </div>
              <div className="flex gap-1.5">
                {(["Weekly", "Daily", "None"] as const).map((d) => (
                  <Button key={d} variant={digest === d ? "primary" : "outline"} size="sm" onClick={() => setDigest(d)}>{d}</Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
