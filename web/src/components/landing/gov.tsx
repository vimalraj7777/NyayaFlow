"use client";

import * as React from "react";
import Link from "next/link";
import { animate, motion, useInView } from "framer-motion";
import {
  ArrowUpRight,
  Gavel,
  Headphones,
  Landmark,
  Languages,
  Scale,
  Search,
  TrendingUp,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

export function FlagMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 16" className={className} aria-hidden>
      <rect width="24" height="5.33" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.33" fill="#ffffff" />
      <rect y="10.66" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.8" />
      <path
        d="M12 5.9v4.2M12 8l3.2-1.65M12 8l-3.2-1.65M12 8l3.2 1.65M12 8l-3.2 1.65"
        stroke="#000080"
        strokeWidth="0.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const SIZES = [
  { label: "A-", px: "14px" },
  { label: "A", px: "16px" },
  { label: "A+", px: "18px" },
];

export function GovHeader() {
  const [active, setActive] = React.useState("16px");
  const [lang, setLang] = React.useState("EN");

  const setFontSize = (px: string) => {
    setActive(px);
    document.documentElement.style.fontSize = px;
  };

  return (
    <header className="relative z-50 bg-brand-navy text-white/70">
      <a
        href="#main"
        className="sr-only rounded-md bg-brand-navy px-4 py-2 text-xs font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]"
      >
        Skip to main content
      </a>
      <div className="flex h-[3px]" aria-hidden>
        <span className="flex-1 bg-[#FF9933]" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-[#138808]" />
      </div>
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <FlagMark className="h-3.5 w-[23px] shrink-0 rounded-[2px] ring-1 ring-white/20" />
          <span className="truncate text-[11px] font-medium tracking-wide text-white/85 sm:text-xs">
            भारत सरकार
            <span className="mx-1.5 hidden text-white/35 sm:inline">|</span>
            <span className="hidden sm:inline">Government of India</span>
          </span>
          <span className="hidden text-white/25 md:inline">•</span>
          <span className="hidden truncate text-[11px] text-white/55 lg:inline">
            Ministry of Law &amp; Justice · National Judicial Grid
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div
            className="hidden items-center rounded-md border border-white/15 p-0.5 sm:flex"
            role="group"
            aria-label="Text size"
          >
            {SIZES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setFontSize(s.px)}
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none transition-colors",
                  active === s.px ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
                )}
                aria-label={`Text size ${s.label}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex items-center rounded-md border border-white/15 p-0.5" role="group" aria-label="Language">
            {["EN", "हिंदी"].map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none transition-colors",
                  lang === l ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [text, setText] = React.useState((0).toFixed(decimals));

  React.useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.8,
      ease: [0.22, 1, 0.36, 1] as const,
      onUpdate: (v) => setText(v.toFixed(decimals)),
    });
    return () => controls.stop();
  }, [inView, value, decimals]);

  return <span ref={ref}>{text}</span>;
}

const IMPACT = [
  { icon: Gavel, value: 1.4, decimals: 1, suffix: "Cr+", label: "Case records digitised" },
  { icon: Landmark, value: 25, suffix: "", label: "High Courts connected" },
  { icon: Users, value: 6.8, decimals: 1, suffix: "Cr+", label: "Citizens reached" },
  { icon: Languages, value: 12, suffix: "", label: "Scheduled languages" },
  { icon: Zap, value: 1.2, decimals: 1, suffix: "s", label: "Conflict-free scheduling" },
  { icon: TrendingUp, value: 98.7, decimals: 1, suffix: "%", label: "Listing accuracy" },
];

export function ImpactSection() {
  return (
    <section id="impact" className="relative overflow-hidden bg-brand-navy py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-0 bg-navy-grid opacity-60" aria-hidden />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[320px] w-[760px] -translate-x-1/2 rounded-full bg-brand-royal/40 blur-[130px]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-48 right-0 h-[360px] w-[360px] rounded-full bg-brand-electric/25 blur-[130px]" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-electric-light">
            <TrendingUp className="h-3 w-3" />
            National impact
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            One system, working for <span className="text-gradient">every courtroom</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/60">
            Every number below is a case that moved faster, a citizen who understood, and a bench that decided on the
            data.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {IMPACT.map((m, i) => (
            <motion.div
              key={m.label}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: (i % 3) * 0.08 }}
              className="group bg-brand-navy p-8 transition-colors hover:bg-brand-navy-light/60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5 text-brand-electric-light ring-1 ring-white/10 transition-colors group-hover:bg-brand-royal group-hover:text-white">
                <m.icon className="h-5 w-5" />
              </span>
              <p className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
                <CountUp value={m.value} decimals={m.decimals ?? 0} />
                <span className="text-brand-gold-light">{m.suffix}</span>
              </p>
              <p className="mt-2 text-sm text-white/55">{m.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.p {...fadeUp} className="mt-8 text-center text-xs text-white/45">
          Figures represent the connected judiciary network — 25 High Courts · 1,000+ district courts · 15,000+
          courtrooms
        </motion.p>
      </div>
    </section>
  );
}

const SERVICES = [
  {
    icon: Search,
    title: "Citizen services",
    text: "Track case status, hearings and plain-language order summaries — in your scheduled language.",
    href: "/litigant",
  },
  {
    icon: Scale,
    title: "Advocate desk",
    text: "Case registry, hearing calendar and semantic search across every court in the jurisdiction.",
    href: "/advocate",
  },
  {
    icon: Landmark,
    title: "Judiciary",
    text: "Real-time cause lists, bench workload and disposal analytics for the bench.",
    href: "/judge",
  },
  {
    icon: Workflow,
    title: "Registry operations",
    text: "Conflict-free scheduling, courtroom capacity and workload intelligence for registries.",
    href: "/admin",
  },
  {
    icon: Languages,
    title: "Order translations",
    text: "Orders summarised and published in 12 scheduled languages with confidence scoring.",
    href: "/orders/translations",
  },
  {
    icon: Headphones,
    title: "Help & assistance",
    text: "Court help desk, documentation and guided assistance for every user.",
    href: "/help",
  },
];

export function ServicesSection() {
  return (
    <section id="services" className="relative py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 bg-hero-mesh opacity-40" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="mx-auto max-w-2xl text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-brand-electric/25 bg-brand-electric/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-electric">
            <Landmark className="h-3 w-3" />
            Government e-Services
          </span>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            One portal, services for <span className="text-gradient">everyone in justice</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Purpose-built desks for citizens, advocates, the bench and registry — every one sharing the same live data.
          </p>
        </motion.div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => (
            <motion.div
              key={s.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: (i % 3) * 0.08 }}
              className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-brand-electric/30 hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-royal/15 to-brand-electric-bright/15 text-brand-electric transition-all duration-300 group-hover:bg-gradient-primary group-hover:text-white">
                  <s.icon className="h-5 w-5" />
                </span>
                <span className="rounded-full border border-border/60 bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  e-Service
                </span>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              <Link
                href={s.href}
                className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-electric transition-all hover:gap-1.5"
              >
                Open service <ArrowUpRight className="h-4 w-4" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
