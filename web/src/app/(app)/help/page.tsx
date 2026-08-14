"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { BookOpen, ChevronDown, Keyboard, LifeBuoy, Mail, MessageCircle, Phone, Search, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { openAssistant } from "@/lib/download";
import { shareWhatsApp } from "@/lib/download";
import { toast } from "sonner";

const FAQS = [
  { q: "How do I listen to an order summary in my language?", a: "Open any order summary and use the Play button next to a translated block, or pick the Voice channel under 'Deliver to citizens'. A speech synthesis preview plays in your selected language." },
  { q: "Why does my login ask for a 6-digit code?", a: "NyayaFlow enforces two-factor authentication. A code is sent to your registered email or phone. It expires after 5 minutes and locks after 5 wrong attempts; use 'Resend code' if yours expired. On a development server with no email/SMS provider configured, the code is printed to the API console." },
  { q: "How are order summaries generated?", a: "The AI engine reads the signed order, extracts findings, directions and deadlines, and drafts a neutral plain-language summary — grounded in the source text and scored for confidence." },
  { q: "What does 'Mark all read' on notifications do?", a: "It marks every notification as read across the Notification Centre and the Notifications page, so your unread count returns to zero." },
  { q: "How do I export reports and analytics?", a: "Use the Export buttons on the Analytics and Reports pages. They download CSV and PDF files built from the live registry data in your browser." },
];

export default function HelpPage() {
  const [open, setOpen] = React.useState<number | null>(0);
  const [query, setQuery] = React.useState("");

  const visible = FAQS.filter((f) => !query || (f.q + f.a).toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Help Centre"
        description="Answers to common questions, plus live support channels."
        actions={
          <Button variant="primary" size="sm" className="gap-1.5" onClick={openAssistant}>
            <Sparkles className="h-3.5 w-3.5" /> Ask the AI assistant
          </Button>
        }
      />

      <Card className="border-brand-electric/20 bg-gradient-to-br from-brand-royal/10 to-brand-electric-bright/10">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the help centre…"
              className="h-11 w-full rounded-xl border border-border bg-background/70 pl-9 pr-3 text-sm outline-none focus:border-brand-electric"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <a href="tel:1516"><Phone className="h-3.5 w-3.5" /> Call 1516</a>
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => shareWhatsApp("Namaste, I need help with NyayaFlow. https://nyayaflow.in/help")}>
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp support
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <a href="mailto:support@nyayaflow.in?subject=Support%20request"><Mail className="h-3.5 w-3.5" /> Raise a ticket</a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm"><BookOpen className="h-4 w-4 text-brand-electric" /> Frequently asked questions</CardTitle>
              <CardDescription>{visible.length} of {FAQS.length} articles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {visible.map((f, i) => (
                <div key={f.q} className="overflow-hidden rounded-xl border">
                  <button
                    onClick={() => setOpen(open === i ? null : i)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-left text-sm font-medium transition-colors hover:bg-accent/40"
                  >
                    {f.q}
                    <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open === i ? "rotate-180 text-brand-electric" : "text-muted-foreground")} />
                  </button>
                  {open === i && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-border/50 bg-muted/20 p-4 text-sm leading-relaxed text-muted-foreground">
                      {f.a}
                    </motion.p>
                  )}
                </div>
              ))}
              {visible.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No articles match "{query}". Try the AI assistant.</p>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card id="shortcuts">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm"><Keyboard className="h-4 w-4 text-brand-electric" /> Keyboard shortcuts</CardTitle>
              <CardDescription>Press <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px]">⌘K</kbd> anywhere to open the command palette.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-sm">
              {[
                { k: "⌘K", d: "Open command palette" },
                { k: "⌘/", d: "Search cases, orders and hearings" },
                { k: "G then D", d: "Go to Dashboard" },
                { k: "G then C", d: "Go to Cause list" },
                { k: "G then O", d: "Go to Order summaries" },
                { k: "G then A", d: "Go to Analytics" },
                { k: "G then P", d: "Go to Profile" },
              ].map((s) => (
                <div key={s.k} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2">
                  <span className="text-muted-foreground">{s.d}</span>
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">{s.k}</kbd>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm"><LifeBuoy className="h-4 w-4 text-brand-electric" /> Still stuck?</CardTitle>
              <CardDescription>Reach the court technology cell</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0 text-sm">
              <p className="flex items-center gap-2.5 text-muted-foreground"><Phone className="h-4 w-4 text-brand-electric" /> 011-2306-1516</p>
              <p className="flex items-center gap-2.5 text-muted-foreground"><Mail className="h-4 w-4 text-brand-electric" /> support@nyayaflow.in</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Available Mon–Sat, 9:30 AM to 6:00 PM IST. For urgent registry matters call the court help desk at 1516.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
