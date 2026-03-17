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
import type { StatsByCity } from "@/lib/stats";

const borderColor = "hsl(var(--border))";
const foregroundColor = "hsl(var(--foreground))";
const mutedColor = "hsl(var(--muted-foreground))";
const gridColor = "hsl(var(--muted))";

function CitiesTooltipContent({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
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

export function TopCitiesBarChart({
  data,
  emptyMessage = "Nenhum caso por cidade registrado.",
}: {
  data: StatsByCity[];
  emptyMessage?: string;
}) {
  const hasData = data.length > 0 && data.some((d) => d.casos > 0);
  if (!hasData) {
    return (
      <div className="w-full h-full min-h-0 flex items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }
  return (
    <div className="w-full h-full min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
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
            dataKey="city"
            width={100}
            tick={{ fontSize: 12, fill: foregroundColor }}
            axisLine={{ stroke: borderColor }}
            tickLine={{ stroke: borderColor }}
          />
          <Tooltip content={<CitiesTooltipContent />} cursor={false} />
          <Bar
            dataKey="casos"
            fill="hsl(var(--primary))"
            radius={[0, 4, 4, 0]}
            name="Casos"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
