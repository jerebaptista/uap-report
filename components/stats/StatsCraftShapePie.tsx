"use client";

import { useMemo, useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { StatsByCraftShape } from "@/lib/stats";

const CHART_VARS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6", "--chart-7", "--chart-8", "--chart-9"] as const;
const TOP_N = 8;
const MAX_SLICES = 9;
const LABEL_STYLE = { fill: "hsl(var(--foreground))", fontSize: 12 };
const LABEL_OFFSET_PX = 14;

function renderPieLabel(props: { name: string; x: number; y: number; cx: number; cy: number; outerRadius: number }) {
  const { name, x, y, cx, cy, outerRadius } = props;
  const dx = x - cx;
  const dy = y - cy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const r = outerRadius + LABEL_OFFSET_PX;
  const labelX = cx + (dx / len) * r;
  const labelY = cy + (dy / len) * r;
  const textAnchor = labelX >= cx ? "start" : "end";
  return (
    <text x={labelX} y={labelY} textAnchor={textAnchor} dominantBaseline="middle" style={LABEL_STYLE}>
      {name}
    </text>
  );
}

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

export function StatsCraftShapePie({ data }: { data: StatsByCraftShape[] }) {
  const [colors, setColors] = useState<string[]>([]);

  const chartData = useMemo(() => {
    if (data.length === 0) return [];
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

  if (chartData.length === 0) {
    return (
      <div className="w-full h-full min-h-[280px] flex items-center justify-center text-muted-foreground text-sm">
        Nenhum caso com formato de nave registrado.
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[280px]">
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
