"use client";

import * as React from "react";
import {
  Area,
  AreaChart as RechartsAreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "next-themes";

const GRID = "rgba(148,163,184,0.14)";

function useChartColors() {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return {
    axis: dark ? "#8b93a7" : "#64748b",
    tooltipBg: dark ? "#0f1a3c" : "#ffffff",
    tooltipBorder: dark ? "rgba(255,255,255,0.12)" : "rgba(10,17,40,0.08)",
  };
}

function ChartTooltip({ active, payload, label, formatter }: any) {
  const colors = useChartColors();
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl border px-3 py-2.5 text-xs shadow-lift backdrop-blur-xl"
      style={{ background: colors.tooltipBg, borderColor: colors.tooltipBorder }}
    >
      {label && <p className="mb-1.5 font-semibold">{label}</p>}
      <div className="space-y-1">
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 capitalize text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? p.fill }} />
              {p.name}
            </span>
            <span className="font-mono font-medium">{formatter ? formatter(p.value) : p.value.toLocaleString("en-IN")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface Series {
  key: string;
  name: string;
  color: string;
  gradientFrom?: string;
}

export function TrendAreaChart({ data, series }: { data: Array<Record<string, any>>; series: Series[] }) {
  const colors = useChartColors();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsAreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.gradientFrom ?? s.color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={s.gradientFrom ?? s.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 11 }} dy={6} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 11 }} />
        <RechartsTooltip content={<ChartTooltip />} />
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2}
            fill={`url(#grad-${s.key})`}
            animationDuration={900}
          />
        ))}
      </RechartsAreaChart>
    </ResponsiveContainer>
  );
}

export function WorkloadBarChart({ data }: { data: { name: string; value: number; fill: string }[] }) {
  const colors = useChartColors();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsBarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barSize={18}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 10 }} interval={0} angle={-24} textAnchor="end" height={56} dy={4} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 11 }} />
        <RechartsTooltip content={<ChartTooltip />} cursor={{ fill: "rgba(148,163,184,0.08)", radius: 8 }} />
        <Bar dataKey="value" name="Pending cases" radius={[6, 6, 2, 2]} animationDuration={900}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.fill} />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
}: {
  data: { name: string; value: number; color: string }[];
  centerLabel?: string;
  centerValue?: string;
}) {
  return (
    <div className="relative h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <RechartsTooltip content={<ChartTooltip />} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="68%"
            outerRadius="92%"
            paddingAngle={3}
            strokeWidth={0}
            animationDuration={800}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} className="outline-none" />
            ))}
          </Pie>
        </RechartsPieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <span className="font-display text-2xl font-bold">{centerValue}</span>}
          {centerLabel && <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{centerLabel}</span>}
        </div>
      )}
    </div>
  );
}

export function ChartLegend({ items }: { items: { name: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {items.map((i) => (
        <span key={i.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ background: i.color }} />
          {i.name}
        </span>
      ))}
    </div>
  );
}
