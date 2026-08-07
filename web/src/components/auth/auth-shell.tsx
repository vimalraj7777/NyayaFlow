"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Gavel, ShieldCheck, Sparkles, Star } from "lucide-react";
import { Logo } from "@/components/brand";

export function AuthShell({ children, title, description }: { children: React.ReactNode; title: string; description: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-navy lg:block">
        <div className="absolute inset-0 bg-hero-mesh" />
        <div className="absolute inset-0 bg-dot-grid-dark grid-fade opacity-50" />
        <div className="absolute -left-32 top-1/3 h-[500px] w-[500px] rounded-full bg-brand-electric/15 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-brand-emerald/10 blur-[120px]" />

        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" className="w-fit">
            <Logo withWordmark className="[&_span]:text-white" />
          </Link>

          <div className="max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.7 }}
            >
              <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-brand-electric-bright backdrop-blur">
                <Sparkles className="h-3 w-3" /> The judicial operating system
              </span>
              <h2 className="font-display text-3xl font-bold leading-tight text-white">
                "Justice delayed is justice denied — so we made it faster."
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/60">
                From conflict-free cause lists to orders your grandmother can understand, NyayaFlow serves the world's
                largest judiciary — one hearing at a time.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
              className="mt-10 space-y-4"
            >
              {[
                { icon: Gavel, text: "Zero scheduling conflicts across 6 live courtrooms" },
                { icon: Sparkles, text: "Orders translated into 12 scheduled languages" },
                { icon: ShieldCheck, text: "Government-grade security & audit trail" },
              ].map((f) => (
                <div key={f.text} className="flex items-center gap-3 text-sm text-white/70">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-brand-electric-bright">
                    <f.icon className="h-4 w-4" />
                  </span>
                  {f.text}
                </div>
              ))}
            </motion.div>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/40">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            Trusted by 9,100+ judges and advocates across India
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-center bg-background px-4 py-12 sm:px-8">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-30 grid-fade" />
        <Link
          href="/"
          className="absolute left-6 top-6 flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-[400px]"
        >
          <div className="mb-8 lg:hidden">
            <Logo withWordmark />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
