"use client";

import { Link2, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const SETTINGS = [
  { label: "Public cause list", value: "Live", desc: "Published to the public portal in real time." },
  { label: "Scheduling window", value: "90 days", desc: "Hearings auto-allocated within the rolling window." },
  { label: "Hearing reminders", value: "Email + push", desc: "Sent to litigants and advocates two days ahead." },
  { label: "Default language", value: "English", desc: "Orders are drafted in English and translated on approval." },
  { label: "Default OTP TTL", value: "10 minutes", desc: "One-time passwords expire after 10 minutes and are single-use." },
  { label: "Session timeout", value: "8 hours", desc: "Access tokens expire after 8 hours; refresh extends the session." },
];

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Registry-wide operational defaults."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Platform defaults</CardTitle>
          <CardDescription>Values shown are the current configured behaviour.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border/60 pt-0">
          {SETTINGS.map((s) => (
            <div key={s.label} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{s.label}</p>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
              <Badge variant="secondary" className="shrink-0">{s.value}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><Link2 className="h-4 w-4 text-brand-electric" /> Public portal</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            Case status and cause lists are available without login. Case files and judicial documents remain
            authentication-gated.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-brand-electric" /> Privacy</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            Audit logging is enabled across auth, sessions, orders and administration. Access is role-scoped; audit records
            are visible to SUPER_ADMIN and ADMIN only.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
