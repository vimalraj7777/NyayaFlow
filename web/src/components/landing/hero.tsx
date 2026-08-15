"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Landmark, Menu, PlayCircle } from "lucide-react";
import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AnalyticsPreview } from "@/components/landing/visualization";

const NAV = [
  { label: "Impact", href: "#impact" },
  { label: "e-Services", href: "#services" },
  { label: "Platform", href: "#features" },
  { label: "How it works", href: "#how" },
  { label: "Security", href: "#trust" },
];

export function Navbar() {
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "glass-strong shadow-card" : "bg-transparent"}`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="NyayaFlow home">
          <Logo withWordmark />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button variant="primary" size="sm" className="gap-1.5" asChild>
            <Link href="/auth/signup">
              Access the platform <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <Logo withWordmark />
            <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {n.label}
                </a>
              ))}
            </nav>
            <div className="mt-auto space-y-2">
              <Button variant="outline" className="w-full" asChild>
                <Link href="/auth/login">Sign in</Link>
              </Button>
              <Button variant="primary" className="w-full" asChild>
                <Link href="/auth/signup">Access the platform</Link>
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </motion.header>
  );
}

export function Hero() {
  const { scrollY } = useScroll();
  const bgY = useTransform(scrollY, [0, 700], [0, 180]);
  const heroOpacity = useTransform(scrollY, [0, 480], [1, 0.15]);

  return (
    <section className="relative overflow-hidden">
      <motion.div style={{ y: bgY }} className="absolute inset-0" aria-hidden>
        <div className="absolute inset-0 bg-hero-mesh" />
        <div className="absolute inset-0 bg-dot-grid dark:bg-dot-grid-dark grid-fade opacity-40" />
        <div className="absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-brand-royal/25 blur-[140px]" />
        <div className="absolute top-48 -left-40 h-[400px] w-[400px] rounded-full bg-brand-electric/20 blur-[120px]" />
        <div className="absolute top-72 -right-40 h-[400px] w-[400px] rounded-full bg-brand-emerald/15 blur-[120px]" />
      </motion.div>

      <motion.div
        style={{ opacity: heroOpacity }}
        className="relative mx-auto max-w-7xl px-4 pb-10 pt-16 text-center sm:px-6 sm:pt-20 lg:px-8 lg:pt-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-brand-electric/25 bg-brand-electric/5 px-4 py-1.5 text-xs font-medium text-brand-electric backdrop-blur"
        >
          <Landmark className="h-3.5 w-3.5" />
          Built for the National Judicial Grid · eCourts Mission Mode
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-4xl font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl"
        >
          One dashboard.
          <br />
          Your entire court, <span className="text-gradient">in real time.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.6 }}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
        >
          Every listing, conflict, disposal and citizen interaction — streamed live into a single glassmorphic
          command center built for registries, benches and administrators who act on the data, not after it.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44, duration: 0.6 }}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Button variant="primary" size="xl" className="w-full gap-2 sm:w-auto" asChild>
            <Link href="/auth/signup">
              Access the platform <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="xl" className="w-full gap-2 sm:w-auto" asChild>
            <Link href="#analytics">
              <PlayCircle className="h-4 w-4" /> See the live demo
            </Link>
          </Button>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground"
        >
          <span className="flex h-2 w-2">
            <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          Live sync · ISO 27001 · SOC 2 · Zero-cost for citizens
        </motion.p>
      </motion.div>

      <motion.div
        id="analytics"
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8"
      >
        <AnalyticsPreview />
      </motion.div>
    </section>
  );
}
