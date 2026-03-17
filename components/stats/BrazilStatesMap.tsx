"use client";

import { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { StatsByState } from "@/lib/stats";

const BRAZIL_STATES_TOPOLOGY_URL =
  "https://gist.githubusercontent.com/ruliana/1ccaaab05ea113b0dff3b22be3b4d637/raw/br-states.json";

/** Tipos usados para o dynamic import de react-simple-maps (sem tipos oficiais). */
interface BrazilMapComponents {
  ComposableMap: React.ComponentType<{
    projection?: string;
    projectionConfig?: { scale?: number; center?: [number, number] };
    style?: React.CSSProperties;
    children?: React.ReactNode;
  }>;
  Geographies: React.ComponentType<{
    geography: string | object;
    children: (props: { geographies: Array<{ id: string; properties?: { nome?: string } }> }) => React.ReactNode;
  }>;
  Geography: React.ComponentType<{
    geography: object;
    fill?: string;
    fillOpacity?: number;
    stroke?: string;
    strokeWidth?: number;
    onMouseEnter?: (evt: React.MouseEvent) => void;
    onMouseMove?: (evt: React.MouseEvent) => void;
    onMouseLeave?: () => void;
    style?: { default?: object; hover?: object; pressed?: object };
  }>;
}

function getFillOpacity(casos: number, maxCasos: number): number {
  if (maxCasos <= 0) return 0.15;
  return 0.2 + (casos / maxCasos) * 0.8;
}

export function BrazilStatesMap({
  data,
  emptyMessage = "Nenhum caso por estado registrado.",
}: {
  data: StatsByState[];
  emptyMessage?: string;
}) {
  const [MapLib, setMapLib] = useState<BrazilMapComponents | null>(null);

  const hasData = data.length > 0 && data.some((d) => d.casos > 0);
  const countByUf = Object.fromEntries(data.map((d) => [d.uf, d.casos]));
  const nomeByUf = Object.fromEntries(data.map((d) => [d.uf, d.nome]));
  const maxCasos = Math.max(1, ...data.map((d) => d.casos));

  useEffect(() => {
    import("react-simple-maps").then((m) => setMapLib(m as BrazilMapComponents)).catch(() => {});
  }, []);

  const [tooltip, setTooltip] = useState<{ nome: string; casos: number; x: number; y: number } | null>(null);

  if (!hasData) {
    return (
      <div className="w-full h-full min-h-[200px] flex items-center justify-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const handleGeographyMouseEnter = (nome: string, casos: number) => (evt: React.MouseEvent) => {
    setTooltip({ nome, casos, x: evt.clientX, y: evt.clientY });
  };
  const handleGeographyMouseMove = (evt: React.MouseEvent) => {
    setTooltip((prev) => (prev ? { ...prev, x: evt.clientX, y: evt.clientY } : null));
  };
  const handleGeographyMouseLeave = () => setTooltip(null);

  if (!MapLib) {
    return <Skeleton className="w-full h-full min-h-[200px] rounded-lg" />;
  }

  const { ComposableMap, Geographies, Geography } = MapLib;

  return (
    <div className="w-full h-full min-h-0 relative rounded-lg flex items-center justify-center overflow-visible">
      {/* Wrapper com aspect-ratio ~7:6 para o mapa não ser cortado; preenche altura ou largura conforme o card */}
      <div className="h-full max-w-full aspect-[7/6] rounded-lg flex-[0_0_auto] min-w-0">
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 860, center: [-54, -16] }}
          style={{ width: "100%", height: "100%" }}
        >
        <Geographies geography={BRAZIL_STATES_TOPOLOGY_URL}>
          {({ geographies }: { geographies: Array<{ id: string; properties?: { nome?: string } }> }) => {
            if (!geographies?.length) return null;
            return geographies.map((geo) => {
              const uf = geo.id ?? "";
              const casos = countByUf[uf] ?? 0;
              const nome = nomeByUf[uf] ?? geo.properties?.nome ?? uf;
              const opacity = getFillOpacity(casos, maxCasos);
              return (
                <Geography
                  key={geo.id}
                  geography={geo}
                  fill={casos > 0 ? "hsl(var(--primary))" : "hsl(var(--muted))"}
                  fillOpacity={casos > 0 ? opacity : 0.1}
                  stroke="hsl(var(--border))"
                  strokeWidth={casos > 0 ? 1 : 2}
                  onMouseEnter={handleGeographyMouseEnter(nome, casos)}
                  onMouseMove={handleGeographyMouseMove}
                  onMouseLeave={handleGeographyMouseLeave}
                  style={{
                    default: { outline: "none" },
                    hover: { outline: "none", cursor: "pointer" },
                    pressed: { outline: "none" },
                  }}
                />
              );
            });
          }}
        </Geographies>
      </ComposableMap>
      </div>
      {tooltip && (
        <div
          className="fixed px-3 py-2 rounded-lg border border-border bg-background shadow-sm text-sm pointer-events-none z-50"
          style={{
            left: tooltip.x + 16,
            top: tooltip.y + 16,
          }}
          role="tooltip"
        >
          <div className="flex items-center justify-between gap-6">
            <span className="font-semibold text-foreground">{tooltip.nome}</span>
            <span className="text-muted-foreground tabular-nums">{tooltip.casos} casos</span>
          </div>
        </div>
      )}
    </div>
  );
}
