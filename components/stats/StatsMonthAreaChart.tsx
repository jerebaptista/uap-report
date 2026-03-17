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
import type { StatsByMonth } from "@/lib/stats";

const MONTH_NAMES: Record<number, string> = {
  1: "Janeiro", 2: "Fevereiro", 3: "Março", 4: "Abril", 5: "Maio", 6: "Junho",
  7: "Julho", 8: "Agosto", 9: "Setembro", 10: "Outubro", 11: "Novembro", 12: "Dezembro",
};

function MonthTooltip({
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
  const name = MONTH_NAMES[label] ?? `${label}`;
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-6">
        <span className="font-semibold text-foreground">{name}</span>
        <span className="text-muted-foreground tabular-nums">{value} casos</span>
      </div>
    </div>
  );
}

export function StatsMonthAreaChart({
  data,
  emptyMessage = "Nenhum caso por mês registrado.",
}: {
  data: StatsByMonth[];
  emptyMessage?: string;
}) {
  const hasData = data.length > 0 && data.some((d) => d.casos > 0);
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
          <linearGradient id="fillMonth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
        <XAxis
          dataKey="month"
          tickFormatter={(m) => data.find((d) => d.month === m)?.label ?? String(m)}
          tick={{ fontSize: 11 }}
          interval="preserveStartEnd"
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
        <Tooltip content={<MonthTooltip />} />
        <Area
          type="natural"
          dataKey="casos"
          name="casos"
          stroke="hsl(var(--primary))"
          strokeWidth={1.5}
          fill="url(#fillMonth)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
