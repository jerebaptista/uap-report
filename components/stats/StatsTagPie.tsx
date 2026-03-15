"use client";

import { useMemo, useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { StatsByTag } from "@/lib/stats";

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

function PieTooltipContent({
  active,
  payload,
  showSeres,
  showObjetos,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload?: { percent?: number; seres?: number; objetos?: number } }>;
  showSeres?: boolean;
  showObjetos?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const percent = p.payload?.percent ?? 0;
  const seres = p.payload?.seres;
  const objetos = p.payload?.objetos;
  // Exibe apenas quantidade de ocorrências e % (sem "casos")
  let text: string;
  if (showObjetos && objetos != null) {
    text = `${objetos} objeto${objetos !== 1 ? "s" : ""} · ${percent}%`;
  } else if (showSeres && seres != null) {
    text = `${seres} ser${seres !== 1 ? "es" : ""} · ${percent}%`;
  } else {
    text = `${p.value} · ${percent}%`;
  }
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold text-foreground">{p.name}</span>
        <span className="text-muted-foreground tabular-nums">{text}</span>
      </div>
    </div>
  );
}

const hasSeres = (data: StatsByTag[]) => data.some((d) => d.seres != null && d.seres > 0);
const hasObjetos = (data: StatsByTag[]) => data.some((d) => d.objetos != null && d.objetos > 0);

export function StatsTagPie({
  data,
  emptyMessage = "Nenhum dado registrado.",
  showSeres = true,
  showObjetos = true,
}: {
  data: StatsByTag[];
  emptyMessage?: string;
  /** Mostrar "X seres · Y casos · Z%" no tooltip quando os dados tiverem seres (pies de entidade). */
  showSeres?: boolean;
  /** Mostrar "X objetos · Y casos · Z%" no tooltip quando os dados tiverem objetos (pies de objeto). */
  showObjetos?: boolean;
}) {
  const [colors, setColors] = useState<string[]>([]);
  const useSeresInTooltip = showSeres && hasSeres(data);
  const useObjetosInTooltip = showObjetos && hasObjetos(data);

  const chartData = useMemo(() => {
    if (data.length === 0) return [];
    const getOccurrences = (d: StatsByTag) => d.seres ?? d.objetos ?? d.casos;
    const sorted = [...data].sort((a, b) => getOccurrences(b) - getOccurrences(a));
    const total = data.reduce((s, d) => s + getOccurrences(d), 0);
    const top = sorted.slice(0, TOP_N);
    const rest = sorted.slice(TOP_N);
    const restOccurrences = rest.reduce((s, d) => s + getOccurrences(d), 0);
    const items = top.map((d) => {
      const occ = getOccurrences(d);
      return {
        name: d.label,
        value: occ,
        percent: total > 0 ? Math.round((occ / total) * 100) : 0,
        seres: d.seres,
        objetos: d.objetos,
      };
    });
    if (restOccurrences > 0) {
      const restSeres = rest.reduce((s, d) => s + (d.seres ?? 0), 0);
      const restObjetos = rest.reduce((s, d) => s + (d.objetos ?? 0), 0);
      items.push({
        name: "Outros",
        value: restOccurrences,
        percent: total > 0 ? Math.round((restOccurrences / total) * 100) : 0,
        seres: restSeres > 0 ? restSeres : undefined,
        objetos: restObjetos > 0 ? restObjetos : undefined,
      });
    }
    return items.slice(0, MAX_SLICES);
  }, [data]);

  useEffect(() => {
    setColors(getChartColors(chartData.length));
  }, [chartData.length]);

  if (chartData.length === 0) {
    return (
      <div className="w-full h-full min-h-0 flex items-center justify-center text-muted-foreground text-sm text-center px-2">
        {emptyMessage}
      </div>
    );
  }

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
          <Tooltip content={<PieTooltipContent showSeres={useSeresInTooltip} showObjetos={useObjetosInTooltip} />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
