"use client";

import { useMemo, useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { StatsByEnvironment } from "@/lib/stats";

import { renderPieLabel } from "./pieChartLabel";

const CHART_VARS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6", "--chart-7", "--chart-8", "--chart-9"] as const;
const TOP_N = 8;
const MAX_SLICES = 9;

function getChartColors(n: number): string[] {
  if (typeof document === "undefined") return [];
  const colors: string[] = [];
  for (let i = 0; i < n; i++) {
    const varName = CHART_VARS[Math.min(i, CHART_VARS.length - 1)];
    const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    colors.push(value ? `hsl(${value})` : "hsl(var(--primary))");
  }
  return colors;
}

function PieTooltipContent({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload?: { percent?: number } }> }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const percent = p.payload?.percent ?? 0;
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold text-foreground">{p.name}</span>
        <span className="text-muted-foreground tabular-nums">
          {p.value} casos · {percent}%
        </span>
      </div>
    </div>
  );
}

export function StatsEnvironmentPie({ data }: { data: StatsByEnvironment[] }) {
  const [colors, setColors] = useState<string[]>([]);

  const chartData = useMemo(() => {
    const sorted = [...data].sort((a, b) => b.casos - a.casos);
    const total = data.reduce((s, d) => s + d.casos, 0);
    const top = sorted.slice(0, TOP_N);
    const rest = sorted.slice(TOP_N);
    const restCasos = rest.reduce((s, d) => s + d.casos, 0);
    const items = top.map((d) => ({
      name: d.label,
      value: d.casos,
      percent: total > 0 ? Math.round((d.casos / total) * 100) : 0,
    }));
    if (restCasos > 0) {
      items.push({
        name: "Outros",
        value: restCasos,
        percent: total > 0 ? Math.round((restCasos / total) * 100) : 0,
      });
    }
    return items.slice(0, MAX_SLICES);
  }, [data]);

  useEffect(() => {
    setColors(getChartColors(chartData.length));
  }, [chartData.length]);

  return (
    <div className="w-full h-full min-h-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            outerRadius="70%"
            paddingAngle={0}
            dataKey="value"
            nameKey="name"
            label={renderPieLabel}
            labelLine={false}
          >
            {chartData.map((_, index) => (
              <Cell key={index} fill={colors[index] ?? "hsl(var(--primary))"} stroke="none" />
            ))}
          </Pie>
          <Tooltip content={<PieTooltipContent />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
