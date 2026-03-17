"use client";

import { useMemo, useState } from "react";
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import { ScrollBar } from "@/components/ui/scroll-area";

const MAX_YEARS = 100;
const START_YEAR = 1940;
const MONTH_NAMES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Lado de cada célula (quadrados); gap entre células. */
const CELL_SIZE = 14;
const CELL_GAP = 2;

/** Índice de cor por número de casos: 0 = muted, 1..5 = chart-1 a chart-5. */
function getLevel(count: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (count <= 0) return 0;
  if (count >= 5) return 5;
  return count as 1 | 2 | 3 | 4;
}

/** 0 casos = muted/50; 1..5 casos = chart-1 a chart-5, todos com 50% de transparência. */
const LEVEL_CLASSES = [
  "bg-muted/50",
  "bg-chart-1/60",
  "bg-chart-1/70",
  "bg-chart-1/80",
  "bg-chart-1/90",
  "bg-chart-1",
];

export interface CaseHeatmapProps {
  /** Contagem por ano-mês (YYYY-MM -> número de casos). */
  countByYearMonth: Record<string, number>;
  /** Mensagem quando não há casos. */
  emptyMessage?: string;
}

export function CaseHeatmap({ countByYearMonth, emptyMessage = "Nenhum caso por data registrado." }: CaseHeatmapProps) {
  const total = Object.values(countByYearMonth).reduce((s, n) => s + n, 0);
  const [tooltip, setTooltip] = useState<{ monthName: string; year: number; count: number; x: number; y: number } | null>(null);

  if (total === 0) {
    return (
      <div className="w-full h-full min-h-[200px] flex items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const { years, yearLabelStep } = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const minYear = Math.min(START_YEAR, currentYear);
    const maxYear = currentYear;
    let years: number[] = [];
    for (let y = minYear; y <= maxYear; y++) years.push(y);
    if (years.length > MAX_YEARS) years = years.slice(-MAX_YEARS);
    const yearLabelStep = years.length <= 20 ? 1 : years.length <= 50 ? 5 : 10;
    return { years, yearLabelStep };
  }, [countByYearMonth]);

  return (
    <ScrollAreaPrimitive.Root className="w-full overflow-hidden">
      <ScrollAreaPrimitive.Viewport className="w-full">
      <div className="inline-block min-w-max pb-6">
        {/* Anos no topo — mesma largura e gap do grid para alinhar */}
        <div
          className="flex pl-9 mb-0.5"
          style={{ gap: CELL_GAP }}
        >
          {years.map((y) => (
            <div
              key={y}
              className="shrink-0 text-[10px] text-muted-foreground text-center"
              style={{ width: CELL_SIZE }}
            >
              {y % yearLabelStep === 0 ? y : ""}
            </div>
          ))}
        </div>

        <div className="flex" style={{ gap: 0 }}>
          {/* Meses à esquerda (de 2 em 2: Jan, Mar, Mai, Jul, Set, Nov) — altura alinhada às linhas do grid */}
          <div
            className="flex flex-col pr-1 text-[10px] text-muted-foreground w-9 shrink-0"
            style={{ gap: CELL_GAP }}
          >
            {MONTH_NAMES.map((m, i) => (
              <span
                key={m}
                className="leading-none flex items-center shrink-0"
                style={{ height: CELL_SIZE }}
              >
                {i % 2 === 0 ? m : ""}
              </span>
            ))}
          </div>

          {/* Grid: 12 linhas (meses) x N colunas (anos) — células quadradas */}
          <div className="flex flex-col" style={{ gap: CELL_GAP }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => (
              <div key={month} className="flex" style={{ gap: CELL_GAP }}>
                {years.map((year) => {
                  const ym = `${year}-${String(month).padStart(2, "0")}`;
                  const count = countByYearMonth[ym] ?? 0;
                  const level = getLevel(count);
                  const monthName = MONTH_NAMES[month - 1];
                  const titleText =
                    count > 0
                      ? `${count} ${count === 1 ? "caso" : "casos"} em ${monthName} ${year}`
                      : `${monthName} ${year}: nenhum caso`;
                  return (
                    <div
                      key={ym}
                      className={`rounded-sm ${LEVEL_CLASSES[level]} transition-colors cursor-default shrink-0`}
                      style={{ width: CELL_SIZE, height: CELL_SIZE }}
                      title={titleText}
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setTooltip({
                          monthName,
                          year,
                          count,
                          x: rect.left + rect.width / 2,
                          y: rect.top,
                        });
                      }}
                      onMouseLeave={() => setTooltip(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {tooltip && (
          <div
            className="fixed z-50 pointer-events-none rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-md"
            style={{
              left: tooltip.x,
              top: tooltip.y - 32,
              transform: "translate(-50%, 0)",
            }}
          >
            <div className="flex items-center justify-between gap-6">
              <span className="font-semibold text-foreground">
                {tooltip.monthName} {tooltip.year}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {tooltip.count} {tooltip.count === 1 ? "caso" : "casos"}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mt-2 pl-9 text-xs text-muted-foreground">
          <span>Menos</span>
          <div className="flex gap-0.5">
            {[0, 1, 2, 3, 4, 5].map((level) => (
              <div key={level} className={`h-2.5 w-2.5 rounded-sm ${LEVEL_CLASSES[level]}`} />
            ))}
          </div>
          <span>Mais</span>
        </div>
      </div>
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar orientation="horizontal" />
    </ScrollAreaPrimitive.Root>
  );
}
