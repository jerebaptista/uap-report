"use client";

import nextDynamic from "next/dynamic";
import type { CaseMapMarker } from "@/lib/cases-db";
import type { CaseListItem } from "@/data/casos";

const HomeMapClient = nextDynamic(
  () => import("./HomeMapClient").then((mod) => ({ default: mod.HomeMapClient })),
  {
    ssr: false,
    loading: () => (
      <div
        className="fixed inset-0 z-0 flex flex-col items-center justify-center gap-4 bg-background text-muted-foreground"
        role="status"
        aria-live="polite"
        aria-label="Carregando mapa de casos"
      >
        <div className="h-14 w-14 rounded-2xl bg-muted animate-pulse shrink-0" />
        <p className="text-sm">Carregando mapa…</p>
      </div>
    ),
  }
);

export function MapHomeLazy({
  markers,
  caseList,
}: {
  markers: CaseMapMarker[];
  caseList: CaseListItem[];
}) {
  return <HomeMapClient markers={markers} caseList={caseList} />;
}
