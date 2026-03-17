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
import type { StatsByObjectType, ObjectTypeSegment } from "@/lib/stats";

const borderColor = "hsl(var(--border))";
const mutedColor = "hsl(var(--muted-foreground))";
const gridColor = "hsl(var(--muted))";

/** Cores por posição no stack: mais casos = embaixo = chart-1 (mais escuro), menos casos = mais claro. */
const STACK_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-6))",
  "hsl(var(--chart-7))",
  "hsl(var(--chart-8))",
  "hsl(var(--chart-9))",
  "hsl(var(--chart-10))",
] as const;

type ObjectDimension = "tamanho" | "material" | "detalhes";

const DIMENSION_LABELS: Record<ObjectDimension, string> = {
  tamanho: "Tamanho",
  material: "Material",
  detalhes: "Detalhes",
};

export interface BarSegmentDef {
  dataKey: string;
  stackId: string;
  label: string;
  color: string;
  dimension: ObjectDimension;
}

function getSegmentsByDimension(
  row: StatsByObjectType,
  dimension: ObjectDimension
): ObjectTypeSegment[] {
  switch (dimension) {
    case "tamanho":
      return row.tamanho;
    case "material":
      return row.material;
    case "detalhes":
      return row.detalhes;
    default:
      return [];
  }
}

function buildChartData(
  data: StatsByObjectType[],
  segmentDefs: BarSegmentDef[]
): Record<string, string | number>[] {
  return data.map((row) => {
    const out: Record<string, string | number> = { name: row.tipoLabel };
    for (const def of segmentDefs) {
      const segs = getSegmentsByDimension(row, def.dimension);
      const prefix = def.dimension === "tamanho" ? "t_" : def.dimension === "material" ? "m_" : "d_";
      const seg = segs.find((s) => `${prefix}${s.tag}` === def.dataKey);
      out[def.dataKey] = seg?.count ?? 0;
    }
    return out;
  });
}

function ObjectStackedTooltip({
  active,
  payload,
  segmentDefs,
  label,
}: {
  active?: boolean;
  payload?: Array<{ dataKey: string; value: number; color: string; payload: Record<string, unknown> }>;
  segmentDefs: BarSegmentDef[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  if (!item || item.value == null || item.value <= 0) return null;

  const row = item.payload as Record<string, unknown>;
  const def = segmentDefs.find((d) => d.dataKey === item.dataKey);
  const stackTotal = segmentDefs
    .filter((d) => d.stackId === def?.stackId)
    .reduce((s, d) => s + (Number(row[d.dataKey]) || 0), 0);
  const percent = stackTotal > 0 ? Math.round((item.value / stackTotal) * 100) : 0;
  const title = def ? DIMENSION_LABELS[def.dimension] : "";

  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-xl z-[1000]">
      <div className="font-medium text-foreground mb-1">{title}</div>
      <div className="flex items-center gap-2">
        <div
          className="h-3 w-3 shrink-0 rounded-sm"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-muted-foreground">{def?.label ?? item.dataKey}</span>
        <span className="tabular-nums font-medium text-foreground">{item.value}</span>
        <span className="text-muted-foreground">({percent}%)</span>
      </div>
    </div>
  );
}

export function StatsObjectStackedBar({
  data,
  emptyMessage = "Nenhum objeto registrado.",
}: {
  data: StatsByObjectType[];
  emptyMessage?: string;
}) {
  const hasData =
    data.length > 0 &&
    data.some(
      (d) => d.tamanho.length > 0 || d.material.length > 0 || d.detalhes.length > 0
    );
  if (!hasData) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const dimensions: ObjectDimension[] = ["tamanho", "material", "detalhes"];
  const prefixByDim: Record<ObjectDimension, string> = {
    tamanho: "t_",
    material: "m_",
    detalhes: "d_",
  };

  /** Monta todos os segmentos (sem cor); depois buildChartData e totalByKey; depois atribui cor por dimensão. */
  const segmentDefs: BarSegmentDef[] = [];
  for (const dim of dimensions) {
    const unique = new Map<string, string>();
    for (const row of data) {
      for (const seg of getSegmentsByDimension(row, dim)) {
        unique.set(seg.tag, seg.label);
      }
    }
    for (const [tag, label] of [...unique.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      segmentDefs.push({
        dataKey: `${prefixByDim[dim]}${tag}`,
        stackId: dim,
        label,
        color: "",
        dimension: dim,
      });
    }
  }

  const chartDataFinal = buildChartData(data, segmentDefs);
  const totalByKey = (key: string) =>
    chartDataFinal.reduce((s, row) => s + (Number(row[key]) || 0), 0);

  /** Dentro de cada barra (stack): segmento com mais casos embaixo (chart-1), com menos em cima (cor mais clara). */
  for (const dim of dimensions) {
    const defsForDim = segmentDefs.filter((d) => d.dimension === dim);
    const sortedByCount = [...defsForDim].sort(
      (a, b) => totalByKey(b.dataKey) - totalByKey(a.dataKey)
    );
    sortedByCount.forEach((def, i) => {
      def.color = STACK_COLORS[Math.min(i, STACK_COLORS.length - 1)];
    });
  }

  /** Ordem de renderização: Tamanho, Material, Detalhes; dentro de cada barra, mais casos primeiro (embaixo). */
  const stackOrder: ObjectDimension[] = ["tamanho", "material", "detalhes"];
  const segmentDefsOrdered = [...segmentDefs].sort(
    (a, b) =>
      stackOrder.indexOf(a.dimension) - stackOrder.indexOf(b.dimension) ||
      totalByKey(b.dataKey) - totalByKey(a.dataKey)
  );

  return (
    <div className="w-full h-full min-h-0 overflow-visible">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartDataFinal}
          margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
          barCategoryGap="20%"
          barGap={4}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12, fill: mutedColor }}
            axisLine={{ stroke: borderColor }}
            tickLine={{ stroke: borderColor }}
            interval={0}
          />
          <YAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 12, fill: mutedColor }}
            axisLine={{ stroke: borderColor }}
            tickLine={{ stroke: borderColor }}
          />
          <Tooltip
            shared={false}
            content={<ObjectStackedTooltip segmentDefs={segmentDefs} />}
            cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
          />
          {segmentDefsOrdered.map((def) => (
            <Bar
              key={def.dataKey}
              dataKey={def.dataKey}
              stackId={def.stackId}
              fill={def.color}
              name={def.label}
              radius={[0, 0, 0, 0]}
              maxBarSize={40}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
