"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Gavel,
  Languages,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TrendAreaChart, WorkloadBarChart, DonutChart, ChartLegend, type Series } from "@/components/charts/charts";

const KPIS = [
  { label: "Cases tracked", value: "142,630", delta: "+2,418 today", trend: "up", icon: Gavel },
  { label: "Conflict-free listings", value: "98.7%", delta: "+0.4% this week", trend: "up", icon: TrendingUp },
  { label: "Avg. scheduling time", value: "1.2s", delta: "-41% vs last qtr", trend: "down", icon: Zap },
  { label: "Disposal rate", value: "+12.4%", delta: "3,108 this month", trend: "up", icon: Activity },
];

const HEARINGS: Array<Record<string, string | number>> = [
  { week: "W1", scheduled: 920, disposed: 640 },
  { week: "W2", scheduled: 1040, disposed: 720 },
  { week: "W3", scheduled: 980, disposed: 810 },
  { week: "W4", scheduled: 1120, disposed: 860 },
  { week: "W5", scheduled: 1260, disposed: 940 },
  { week: "W6", scheduled: 1180, disposed: 1020 },
  { week: "W7", scheduled: 1340, disposed: 1090 },
  { week: "W8", scheduled: 1290, disposed: 1180 },
  { week: "W9", scheduled: 1420, disposed: 1240 },
  { week: "W10", scheduled: 1380, disposed: 1310 },
  { week: "W11", scheduled: 1510, disposed: 1420 },
  { week: "W12", scheduled: 1630, disposed: 1540 },
];

const HEARING_SERIES: Series[] = [
  { key: "scheduled", name: "Scheduled", color: "#3b82f6", gradientFrom: "#3b82f6" },
  { key: "disposed", name: "Disposed", color: "#10b981", gradientFrom: "#10b981" },
];

const WORKLOAD = [
  { name: "Cr. 1", value: 1420, fill: "#2749c9" },
  { name: "Cr. 2", value: 1180, fill: "#3b82f6" },
  { name: "Cr. 3", value: 1340, fill: "#60a5fa" },
  { name: "Cr. 4", value: 890, fill: "#38bdf8" },
  { name: "Cr. 5", value: 1120, fill: "#0ea5e9" },
];

const CASE_MIX = [
  { name: "Civil", value: 46, color: "#2749c9" },
  { name: "Criminal", value: 28, color: "#3b82f6" },
  { name: "Writ", value: 18, color: "#38bdf8" },
  { name: "Other", value: 8, color: "#10b981" },
];

const LIVE_FEED = [
  { icon: CheckCircle2, tone: "emerald", text: "Conflict auto-resolved — Cr. 3 & 5, 2:00 PM slot", time: "just now" },
  { icon: Sparkles, tone: "electric", text: "AI proposed 3 alternatives for WP(C) 4521/2025", time: "1m ago" },
  { icon: Languages, tone: "royal", text: "Order published in हिंदी · தமிழ் · বাংলা + 9 more", time: "4m ago" },
  { icon: ShieldCheck, tone: "gold", text: "New bench login approved — Registry admin", time: "7m ago" },
];

const toneText: Record<string, string> = {
  emerald: "text-emerald-500",
  electric: "text-brand-electric",
  royal: "text-brand-royal dark:text-brand-electric-light",
  gold: "text-amber-500",
};

const toneBg: Record<string, string> = {
  emerald: "bg-emerald-500/10",
  electric: "bg-brand-electric/10",
  royal: "bg-brand-royal/10",
  gold: "bg-amber-500/10",
};

export function AnalyticsPreview() {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-8 rounded-[3rem] bg-gradient-to-tr from-brand-royal/20 via-brand-electric/10 to-brand-emerald/15 blur-3xl" aria-hidden />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="glass-panel relative overflow-hidden rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-border/40 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-400/80" />
            <span className="h-3 w-3 rounded-full bg-amber-400/80" />
            <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
          </div>
          <div className="hidden items-center gap-1.5 rounded-full border border-border/50 bg-background/40 px-3 py-1 font-mono text-[11px] text-muted-foreground sm:flex">
            <span className="text-emerald-500">●</span> app.nyayaflow.in/analytics
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Live
          </span>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {KPIS.map((k, i) => (
                <motion.div
                  key={k.label}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  className="rounded-2xl border border-border/50 bg-background/50 p-3.5 backdrop-blur-xl transition-colors hover:border-brand-electric/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">{k.label}</span>
                    <k.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <p className="mt-1.5 font-display text-lg font-bold tracking-tight sm:text-xl">{k.value}</p>
                  <p className={cn("mt-0.5 flex items-center gap-1 text-[11px] font-medium", k.trend === "up" ? "text-emerald-600 dark:text-emerald-400" : "text-brand-electric")}>
                    {k.trend === "up" ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {k.delta}
                  </p>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.7 }}
              className="rounded-2xl border border-border/50 bg-background/50 p-4 backdrop-blur-xl sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="font-display text-sm font-semibold">Hearings — scheduled vs disposed</p>
                  <p className="text-xs text-muted-foreground">Last 12 weeks · High Court of Delhi</p>
                </div>
                <ChartLegend items={HEARING_SERIES.map((s) => ({ name: s.name, color: s.color }))} />
              </div>
              <div className="h-48 sm:h-56">
                <TrendAreaChart data={HEARINGS} series={HEARING_SERIES} />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.7 }}
              className="rounded-2xl border border-border/50 bg-background/50 p-4 backdrop-blur-xl sm:p-5"
            >
              <p className="font-display text-sm font-semibold">Pending cases by courtroom</p>
              <div className="mt-3 h-32">
                <WorkloadBarChart data={WORKLOAD} />
              </div>
            </motion.div>
          </div>

          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.7 }}
              className="rounded-2xl border border-border/50 bg-background/50 p-4 backdrop-blur-xl sm:p-5"
            >
              <p className="font-display text-sm font-semibold">Case mix</p>
              <div className="mt-2 h-36">
                <DonutChart data={CASE_MIX} centerValue="142k" centerLabel="Total pending" />
              </div>
              <div className="mt-2 flex justify-center">
                <ChartLegend items={CASE_MIX.map((c) => ({ name: c.name, color: c.color }))} />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.7 }}
              className="rounded-2xl border border-border/50 bg-background/50 p-4 backdrop-blur-xl sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-sm font-semibold">Live activity</p>
                <span className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> streaming
                </span>
              </div>
              <div className="space-y-2.5">
                {LIVE_FEED.map((f, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + i * 0.1 }}
                    className="flex items-start gap-2.5"
                  >
                    <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", toneBg[f.tone])}>
                      <f.icon className={cn("h-3.5 w-3.5", toneText[f.tone])} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs leading-snug text-foreground/90">{f.text}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">{f.time}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const TICKER = [
  { value: "142,630", label: "Cases tracked live", icon: Gavel },
  { value: "98.7%", label: "Conflict-free listings", icon: CheckCircle2 },
  { value: "12", label: "Languages translated", icon: Languages },
  { value: "1.2s", label: "Avg. scheduling time", icon: Zap },
  { value: "-41%", label: "Listing time reduced", icon: ArrowDownRight },
  { value: "3,108", label: "Disposals this month", icon: Activity },
];

export function MetricsTicker() {
  return (
    <div className="border-y border-border/60 bg-card/40 py-6 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 sm:px-6 lg:px-8">
        {TICKER.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06 }}
            className="flex items-center gap-2 text-center"
          >
            <m.icon className="hidden h-4 w-4 text-brand-electric sm:block" />
            <div>
              <p className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                <span className="text-gradient">{m.value}</span>
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">{m.label}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const TRUST_INSTITUTIONS = [
  "Supreme Court of India",
  "High Court of Delhi",
  "High Court of Bombay",
  "High Court of Karnataka",
  "District Courts of NCT",
  "National Legal Aid",
];

export function TrustBadges() {
  return (
    <section id="trust" className="relative py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Trusted by the institutions that deliver justice
          </motion.p>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          {TRUST_INSTITUTIONS.map((p, i) => (
            <motion.span
              key={p}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2 text-sm font-semibold text-muted-foreground/80 transition-colors hover:text-foreground"
            >
              <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-brand-royal/20 to-brand-electric-bright/20" />
              {p}
            </motion.span>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass-panel mt-14 rounded-3xl p-6 sm:p-8"
        >
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Compliance &amp; security
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { icon: ShieldCheck, label: "ISO 27001" },
              { icon: ShieldCheck, label: "SOC 2 Type II" },
              { icon: ShieldCheck, label: "MeitY-ready" },
              { icon: ShieldCheck, label: "AES-256 at rest" },
              { icon: ShieldCheck, label: "TLS 1.3 in transit" },
              { icon: ShieldCheck, label: "Digital signatures" },
            ].map((b, i) => (
              <motion.div
                key={b.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="flex items-center justify-center gap-2 rounded-xl border border-border/40 bg-background/40 px-3 py-3 text-center backdrop-blur"
              >
                <b.icon className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="text-xs font-semibold">{b.label}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
