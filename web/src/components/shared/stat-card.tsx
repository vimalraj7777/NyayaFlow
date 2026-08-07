"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatCompact, formatNumber, formatPercent } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: number;
  delta?: number;
  deltaLabel?: string;
  icon: LucideIcon;
  tone?: "royal" | "emerald" | "electric" | "amber" | "rose";
  format?: "number" | "compact" | "percent";
  hint?: string;
  index?: number;
  spark?: number[];
}

const TONES: Record<string, { icon: string; glow: string }> = {
  royal: { icon: "bg-brand-royal/10 text-brand-royal", glow: "from-brand-royal/5" },
  emerald: { icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", glow: "from-emerald-500/5" },
  electric: { icon: "bg-sky-500/10 text-sky-600 dark:text-sky-400", glow: "from-sky-500/5" },
  amber: { icon: "bg-amber-500/10 text-amber-600 dark:text-amber-400", glow: "from-amber-500/5" },
  rose: { icon: "bg-rose-500/10 text-rose-600 dark:text-rose-400", glow: "from-rose-500/5" },
};

export function StatCard({ title, value, delta, deltaLabel = "vs last month", icon: Icon, tone = "royal", format = "number", hint, index = 0, spark }: StatCardProps) {
  const positive = (delta ?? 0) >= 0;
  const formatted =
    format === "compact" ? formatCompact(value) : format === "percent" ? formatPercent(value) : formatNumber(value);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="group relative overflow-hidden transition-shadow duration-300 hover:shadow-lift">
        <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-60", TONES[tone].glow)} aria-hidden />
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110", TONES[tone].icon)}>
              <Icon className="h-5 w-5" />
            </div>
            {delta !== undefined && (
              <span
                className={cn(
                  "flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  positive ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                )}
              >
                {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {formatPercent(Math.abs(delta))}
              </span>
            )}
          </div>
          <p className="mt-4 font-display text-[28px] font-bold leading-none tracking-tight">{formatted}</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="truncate text-[13px] text-muted-foreground">{title}</p>
          </div>
          {hint && <p className="mt-0.5 text-[11px] text-muted-foreground/70">{deltaLabel} · {hint}</p>}
          {!hint && delta !== undefined && <p className="mt-0.5 text-[11px] text-muted-foreground/70">{deltaLabel}</p>}
          {spark && <Sparkline data={spark} tone={tone} />}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Sparkline({ data, tone }: { data: number[]; tone: string }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const stroke = tone === "emerald" ? "#10b981" : tone === "rose" ? "#f43f5e" : tone === "amber" ? "#f59e0b" : tone === "electric" ? "#38bdf8" : "#2749c9";
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${32 - ((v - min) / range) * 28}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" className="mt-3 h-8 w-full" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <polygon points={`0,32 ${pts} 100,32`} fill={stroke} opacity="0.08" />
    </svg>
  );
}
