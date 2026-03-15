"use client";

import Link from "next/link";
import { MapPin, Calendar, X, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getHynekLabel } from "@/lib/i18n";
import type { HynekScaleType } from "@/types/index";
import type { MapMarker } from "@/components/map/MapView";

type MapCaseDrawerProps = {
  case: MapMarker;
  onClose: () => void;
};

export function MapCaseDrawer({ case: item, onClose }: MapCaseDrawerProps) {
  return (
    <aside
      className="fixed z-[100] w-full max-w-sm rounded-xl border bg-background text-foreground shadow-xl flex flex-col overflow-hidden map-case-drawer"
      style={{
        top: 72,
        left: 16,
        bottom: 16,
        height: "min(calc(100vh - 84px), 778px)",
      }}
      role="dialog"
      aria-label="Detalhes do caso"
    >
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-4 right-4 z-10 shrink-0 rounded-md bg-background/50 backdrop-blur hover:bg-background/80"
        onClick={onClose}
        aria-label="Fechar"
      >
        <X className="h-5 w-5" />
      </Button>
      {item.heroImageUrl ? (
        <div className="w-full aspect-video shrink-0 bg-muted overflow-hidden">
          <img
            src={item.heroImageUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      ) : null}
      <div className="p-4 border-b">
        <h2 className="text-xl font-semibold leading-tight pr-10">
          {item.metaTitle ?? item.title}
        </h2>
      </div>
      <div className="p-4 flex-1 overflow-y-auto space-y-4">
        {item.metaDescription && (
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            {item.metaDescription}
          </p>
        )}
        {item.hynekScale && getHynekLabel(item.hynekScale as HynekScaleType) && (
            <div className="flex gap-3 text-sm text-muted-foreground">
              <Gauge className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
              <span>{getHynekLabel(item.hynekScale as HynekScaleType)}</span>
            </div>
          )}
        {(item.dateDisplay ?? item.year) && (
          <div className="flex gap-3 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
            <span>{item.dateDisplay ?? String(item.year)}</span>
          </div>
        )}
        {item.locationName && (
          <div className="flex gap-3 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
            <span>{item.locationName}</span>
          </div>
        )}
      </div>
      <div className="p-4 border-t">
        <Button asChild className="w-full" size="lg">
          <Link href={`/casos/${item.slug}`} className="inline-flex items-center justify-center">
            Ler relato
          </Link>
        </Button>
      </div>
    </aside>
  );
}
