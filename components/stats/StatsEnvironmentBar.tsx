"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { StatsByEnvironment } from "@/lib/stats";

const borderColor = "hsl(var(--border))";
const foregroundColor = "hsl(var(--foreground))";
const mutedColor = "hsl(var(--muted-foreground))";
const gridColor = "hsl(var(--muted))";

function EnvironmentTooltipContent({
  active,
  payload,
  totalCases,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload?: { label: string } }>;
  totalCases: number;
}) {
  if (!active || !payload?.length || totalCases === 0) return null;
  const p = payload[0];
  const casos = p?.value ?? 0;
  const label = p?.payload?.label ?? "";
  const percent = Math.round((casos / totalCases) * 100);
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-6">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="text-muted-foreground tabular-nums">{casos} casos ({percent}%)</span>
      </div>
    </div>
  );
}

export function StatsEnvironmentBar({
  data,
  totalCases,
  emptyMessage = "Nenhum ambiente registrado.",
}: {
  data: StatsByEnvironment[];
  totalCases: number;
  emptyMessage?: string;
}) {
  const hasData = data.length > 0 && data.some((d) => d.casos > 0);
  const chartData = data.map((d) => ({ label: d.label, casos: d.casos }));

  if (!hasData) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 12, fill: mutedColor }}
            axisLine={{ stroke: borderColor }}
            tickLine={{ stroke: borderColor }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={100}
            tick={{ fontSize: 12, fill: foregroundColor }}
            axisLine={{ stroke: borderColor }}
            tickLine={{ stroke: borderColor }}
          />
          <Tooltip
            content={<EnvironmentTooltipContent totalCases={totalCases} />}
            cursor={false}
          />
          <Bar
            dataKey="casos"
            fill="hsl(var(--chart-1))"
            radius={[0, 4, 4, 0]}
            name="Casos"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
