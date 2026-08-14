"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, CreditCard, Download, FileText, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadPdf } from "@/lib/download";
import { toast } from "sonner";

const INVOICES = [
  { id: "INV-2026-0412", date: "01 Aug 2026", amount: "₹0.00", status: "Paid", plan: "Court Institutional" },
  { id: "INV-2026-0318", date: "01 Jul 2026", amount: "₹0.00", status: "Paid", plan: "Court Institutional" },
  { id: "INV-2026-0221", date: "01 Jun 2026", amount: "₹0.00", status: "Paid", plan: "Court Institutional" },
];

export default function SubscriptionPage() {
  const [downloading, setDownloading] = React.useState<string | null>(null);

  const downloadInvoice = (id: string) => {
    setDownloading(id);
    window.setTimeout(() => {
      setDownloading(null);
      const inv = INVOICES.find((i) => i.id === id);
      downloadPdf(`${id}.pdf`, [
        "NYAYAFLOW — INVOICE",
        `Invoice: ${inv?.id}`,
        `Date: ${inv?.date}`,
        `Plan: ${inv?.plan}`,
        `Amount: ${inv?.amount}`,
        `Status: ${inv?.status}`,
      ]);
      toast.success(`Invoice ${id} downloaded`);
    }, 800);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing"
        description="Your institutional subscription and invoices. Records shown are sample data — connect a payment provider for production billing."
        breadcrumbs={[{ label: "Profile", href: "/profile" }, { label: "Billing" }]}
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link href="/profile"><ArrowLeft className="h-3.5 w-3.5" /> Back to profile</Link>
          </Button>
        }
      />

      <Card className="border-brand-electric/20 bg-gradient-to-br from-brand-royal/10 to-brand-electric-bright/10">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-royal to-brand-electric text-white shadow-glow">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-bold">Court Institutional Plan</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Provided to High Court of Delhi · renews 01 Sep 2026</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="success">Active</Badge>
                <Badge variant="secondary">Unlimited users</Badge>
                <Badge variant="secondary">SMS + WhatsApp included</Badge>
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast.success("Plan renewal notice sent to registry")}>
            <FileText className="h-3.5 w-3.5" /> View renewal
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm"><CreditCard className="h-4 w-4 text-brand-electric" /> Invoices</CardTitle>
          <CardDescription>Institutional billing statements</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-hidden rounded-2xl border">
            {INVOICES.map((inv, i) => (
              <div key={inv.id} className={i > 0 ? "flex flex-wrap items-center justify-between gap-3 border-t border-border/50 p-4 sm:flex-nowrap" : "flex flex-wrap items-center justify-between gap-3 p-4 sm:flex-nowrap"}>
                <div>
                  <p className="font-mono text-xs font-semibold">{inv.id}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{inv.date} · {inv.plan}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{inv.amount}</span>
                  <Badge variant="success" className="capitalize">{inv.status.toLowerCase()}</Badge>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => downloadInvoice(inv.id)} disabled={downloading === inv.id}>
                    {downloading === inv.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    PDF
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
