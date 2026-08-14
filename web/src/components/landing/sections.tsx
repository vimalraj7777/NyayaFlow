"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Gauge,
  HeartHandshake,
  Languages,
  LineChart,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand";
import { cn } from "@/lib/utils";

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <motion.div
      {...fadeUp}
      className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-left")}
    >
      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-brand-electric/25 bg-brand-electric/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-electric">
        <Sparkles className="h-3 w-3" />
        {eyebrow}
      </span>
      <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-muted-foreground">{description}</p>}
    </motion.div>
  );
}

const FEATURES = [
  { icon: LineChart, title: "Real-time dashboards", text: "Live hearings, disposals and backlog stream into the command center the moment they happen — no nightly batch jobs.", tag: "Analytics" },
  { icon: Workflow, title: "Conflict-free scheduling", text: "A constraint engine respects judge availability, lawyer calendars, courtroom capacity and case priority.", tag: "Scheduling" },
  { icon: Gauge, title: "Workload intelligence", text: "Per-bench and per-courtroom load charts surface imbalance before it becomes a delay.", tag: "Analytics" },
  { icon: Languages, title: "12-language engine", text: "Orders summarised into plain language and translated into scheduled languages with confidence scoring.", tag: "AI" },
  { icon: BellRing, title: "Citizen alerts", text: "Status changes, next hearing dates and document updates delivered via SMS, WhatsApp and email.", tag: "Citizen" },
  { icon: Search, title: "Semantic search", text: "Describe a case in plain language and find it across every court in your jurisdiction.", tag: "AI" },
  { icon: Mic, title: "Voice summaries", text: "Orders read aloud in English and Hindi — for citizens who cannot read legalese.", tag: "AI" },
  { icon: ShieldCheck, title: "Enterprise security", text: "RBAC, audit logs, digital signatures and encrypted storage built to government standards.", tag: "Trust" },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 bg-hero-mesh opacity-40" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="The platform"
          title={<>Every module a court needs, <span className="text-gradient">one live system</span></>}
          description="Eight deeply-integrated capabilities share one data layer — so a listing created in scheduling updates analytics, alerts and citizens instantly."
        />
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: (i % 4) * 0.08 }}
              className="glass-panel glass-panel-hover group relative overflow-hidden rounded-3xl p-6"
            >
              <span className="absolute right-4 top-4 rounded-full bg-brand-electric/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-electric">
                {f.tag}
              </span>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-royal/15 to-brand-electric-bright/15 text-brand-electric transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    number: "01",
    icon: BarChart3,
    title: "Connect your courts",
    text: "Ingest cause lists, orders and calendars from any registry format — JSON, PDF, existing systems or a simple spreadsheet.",
  },
  {
    number: "02",
    icon: Zap,
    title: "Let AI optimise live",
    text: "The engine re-plans the entire listing graph as new data arrives, resolving conflicts in under a second with a human-readable reason.",
  },
  {
    number: "03",
    icon: BellRing,
    title: "Publish to everyone",
    text: "Citizens, advocates and registry staff see the same truth — via dashboard, SMS, WhatsApp or the citizen portal.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title={<>From raw cause list to <span className="text-gradient-emerald">live intelligence</span> in minutes</>}
          description="No rip-and-replace. NyayaFlow layers onto what courts already have."
        />
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.number}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.1 }}
              className="glass-panel glass-panel-hover relative overflow-hidden rounded-3xl p-7"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-royal to-brand-electric-bright text-white shadow-glow">
                  <s.icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-4xl font-bold text-foreground/10">{s.number}</span>
              </div>
              <h3 className="mt-6 font-display text-lg font-semibold">{s.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FREE_POINTS = [
  { icon: BarChart3, title: "Live analytics", text: "Real-time dashboards for every bench, courtroom and registry." },
  { icon: Workflow, title: "Conflict-free scheduling", text: "An AI engine that keeps every listing conflict-free, automatically." },
  { icon: Languages, title: "12-language engine", text: "Orders summarised and translated into scheduled languages for citizens." },
  { icon: BellRing, title: "Citizen alerts", text: "SMS, WhatsApp and email updates for every status and hearing change." },
  { icon: ShieldCheck, title: "Government-grade security", text: "RBAC, audit logs, digital signatures and encrypted storage built in." },
  { icon: Search, title: "Semantic search", text: "Find any case in plain language, across every court in the jurisdiction." },
];

export function FreeForAllSection() {

  return (
    <section id="access" className="relative py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-royal/10 blur-[140px]" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Free for all"
          title={<>A public good for <span className="text-gradient">every court and citizen</span></>}
          description="NyayaFlow is built for the Indian judiciary — never sold to it. Every courtroom, bench, registry and citizen gets the full platform at zero cost, forever."
        />

        <motion.div
          {...fadeUp}
          className="glass-panel mt-12 overflow-hidden rounded-[2rem]"
        >
          <div className="grid gap-px bg-border/60 sm:grid-cols-2 lg:grid-cols-3">
            {FREE_POINTS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-card/60 p-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-royal/10 text-brand-royal">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          {...fadeUp}
          className="mt-10 flex flex-col items-center justify-center gap-6 text-center"
        >
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" /> No subscriptions · No trials · No fees — ever
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button variant="primary" size="xl" className="w-full gap-2 sm:w-auto" asChild>
              <Link href="/auth/signup">Access the platform <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button variant="outline" size="xl" className="w-full sm:w-auto" asChild>
              <Link href="/auth/login">Sign in to the platform</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-royal/15 blur-[120px]" />
      </div>
      <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="glass-panel rounded-[2rem] p-10 sm:p-14">
          <span className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-royal to-brand-electric-bright text-white shadow-glow">
            <Sparkles className="h-6 w-6" />
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            See your court in real time
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            Connect one courtroom in minutes. Watch conflicts resolve, analytics update live, and citizens get
            notified — before your next sitting.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button variant="primary" size="xl" className="w-full gap-2 sm:w-auto" asChild>
              <Link href="/auth/signup">Access the platform <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button variant="outline" size="xl" className="w-full sm:w-auto" asChild>
              <Link href="/auth/login">Sign in to the platform</Link>
            </Button>
          </div>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> ISO 27001 · SOC 2 · Zero-cost for citizens
          </p>
        </motion.div>
      </div>
    </section>
  );
}

const FOOTER_COLS = [
  { title: "Platform", links: [["Live Analytics", "/analytics"], ["Smart Cause List", "/cause-list"], ["Order Intelligence", "/orders"], ["Citizen Portal", "/litigant"], ["Translations", "/orders/translations"]] },
  { title: "For Courts", links: [["Bench Portal", "/judge"], ["Advocate Desk", "/advocate"], ["Smart Scheduler", "/cause-list/scheduler"], ["Registry", "/admin"], ["Reports", "/admin/reports"]] },
  { title: "Resources", links: [["Help Centre", "/help"], ["Support", "/help"], ["Compliance", "/legal/terms"], ["Security", "/profile/security"], ["Changelog", "/help"]] },
  { title: "Company", links: [["About", "/help"], ["Careers", "/help"], ["Press", "/help"], ["Contact", "/help"], ["Privacy", "/legal/privacy"]] },
];

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-card/40">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Logo withWordmark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Making justice faster, smarter and understandable. An AI-powered judicial scheduling, analytics and
              citizen communication platform.
            </p>
            <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              ISO 27001 · SOC 2 · Digital Signature ready
            </div>
          </div>
          {FOOTER_COLS.map((c) => (
            <div key={c.title}>
              <h3 className="text-sm font-semibold">{c.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border/60 pt-8 sm:flex-row">
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} NyayaFlow · Designed for the Indian Judiciary</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <HeartHandshake className="h-3.5 w-3.5 text-rose-400" /> सभी नागरिकों के लिए न्याय
          </p>
        </div>
      </div>
    </footer>
  );
}
