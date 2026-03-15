"use client";

import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { StatsByHynek } from "@/lib/stats";
import { getHynekScaleItem } from "@/types/hynek-scale";

import { renderPieLabel } from "./pieChartLabel";

const CHART_VARS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4"] as const;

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

function PieTooltipContent({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; payload?: { percent?: number; level?: string } }> }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const percent = p.payload?.percent ?? 0;
  const level = p.payload?.level;
  const item = level ? getHynekScaleItem(level) : null;
  return (
    <div className="max-w-[260px] rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold text-foreground">{p.name}</span>
        <span className="text-muted-foreground tabular-nums">
          {p.value} casos · {percent}%
        </span>
      </div>
      {item && (
        <p className="mt-1.5 text-xs text-muted-foreground">
          {item.description}
          {item.classDescription ? ` ${item.classDescription}` : ""}
        </p>
      )}
    </div>
  );
}

export function StatsDonutChart({ data }: { data: StatsByHynek[] }) {
  const [colors, setColors] = useState<string[]>([]);
  const chartData = data.map((d) => ({
    name: d.label,
    value: d.casos,
    percent: d.percent,
    level: d.level,
  }));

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
