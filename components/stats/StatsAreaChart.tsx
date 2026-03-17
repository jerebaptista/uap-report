"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { StatsByYear } from "@/lib/stats";

function AreaChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: number;
}) {
  if (!active || !payload?.length || label == null) return null;
  const value = payload[0]?.value ?? 0;
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-6">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="text-muted-foreground tabular-nums">{value} casos</span>
      </div>
    </div>
  );
}

const HIDE_AXIS_LABELS_THRESHOLD = 10;

export function StatsAreaChart({
  data,
  emptyMessage = "Nenhum caso por ano registrado.",
}: {
  data: StatsByYear[];
  emptyMessage?: string;
}) {
  const hasData = data.length > 0 && data.some((d) => d.casos > 0);
  const hideLabels = data.length > HIDE_AXIS_LABELS_THRESHOLD;

  if (!hasData) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 12 }}>
        <defs>
          <linearGradient id="fillCasos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
        <XAxis
          dataKey="year"
          tick={hideLabels ? false : { fontSize: 12 }}
          axisLine={{ stroke: "hsl(var(--border))" }}
          tickLine={false}
        />
        <YAxis
          width={24}
          allowDecimals={false}
          tick={{ fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickMargin={4}
        />
        <Tooltip content={<AreaChartTooltip />} />
        <Area
          type="natural"
          dataKey="casos"
          name="casos"
          stroke="hsl(var(--primary))"
          strokeWidth={1.5}
          fill="url(#fillCasos)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
