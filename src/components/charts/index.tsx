"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { cn } from "@/lib/utils";

export interface Series {
  key: string;
  label: string;
  color: string; // css var, e.g. "var(--chart-1)"
}

const axis = { stroke: "var(--muted)", fontSize: 11, tickLine: false, axisLine: false } as const;

function ChartTooltip({ active, payload, label, series, format }: Partial<TooltipContentProps<ValueType, NameType>> & { series: Series[]; format?: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-xl border bg-surface px-3 py-2 text-xs shadow-xl">
      <p className="mb-1.5 font-medium">{label}</p>
      {series.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key);
        if (!p) return null;
        return (
          <div key={s.key} className="flex items-center gap-2 py-0.5">
            <span className="size-2 rounded-full" style={{ background: s.color }} />
            <span className="flex-1 text-muted">{s.label}</span>
            <span className="font-medium tabular-nums">{format ? format(Number(p.value)) : p.value}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Legend({ series, className }: { series: Series[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-4 text-xs text-muted", className)}>
      {series.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

/** Line/area trend; all series share one y-axis (same unit only — never mix units here). */
export function TrendChart<T extends Record<string, unknown>>({
  data,
  x,
  series,
  height = 280,
  format,
}: {
  data: T[];
  x: string;
  series: Series[];
  height?: number;
  format?: (n: number) => string;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey={x as string} {...axis} minTickGap={24} dy={6} />
          <YAxis {...axis} width={44} tickFormatter={format} allowDecimals={false} />
          <Tooltip cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }} content={(p) => <ChartTooltip {...p} series={series} format={format} />} />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#g-${s.key})`}
              activeDot={{ r: 4.5, strokeWidth: 2, stroke: "var(--surface)" }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart<T extends Record<string, unknown>>({
  data,
  x,
  series,
  height = 260,
  format,
  stacked,
}: {
  data: T[];
  x: string;
  series: Series[];
  height?: number;
  format?: (n: number) => string;
  stacked?: boolean;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey={x as string} {...axis} dy={6} />
          <YAxis {...axis} width={52} tickFormatter={format} />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} content={(p) => <ChartTooltip {...p} series={series} format={format} />} />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              fill={s.color}
              stackId={stacked ? "a" : undefined}
              radius={!stacked || i === series.length - 1 ? [4, 4, 0, 0] : 0}
              stroke={stacked ? "var(--surface)" : undefined}
              strokeWidth={stacked ? 2 : 0}
              maxBarSize={28}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Tiny trend line for stat tiles (no axes; values in the tile itself). */
export function Sparkline({ data, color = "var(--chart-1)" }: { data: number[]; color?: string }) {
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 26 - 2}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
