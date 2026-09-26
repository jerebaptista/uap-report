"use client";

import Link from "next/link";
import { formatCaseLocationDisplay } from "@/lib/format-case-location";
import { MapPin, Calendar, X, Gauge, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getHynekLabel } from "@/lib/i18n";
import type { HynekScaleType } from "@/types/index";
import type { MapMarker } from "@/components/map/MapView";

export type MapCaseDetailContentProps = {
  case: MapMarker;
  onBack?: () => void;
  onClose?: () => void;
};

/** Conteúdo do caso (imagem, título, descrição, meta, link). Pode ser usado dentro do painel de busca ou no drawer fixo. */
export function MapCaseDetailContent({ case: item, onBack, onClose }: MapCaseDetailContentProps) {
  const locationLine = formatCaseLocationDisplay({
    locationName: item.locationName,
    city: item.city,
    state: item.state,
  });

  return (
    <div className="flex flex-col overflow-hidden min-h-0">
      {item.heroImageUrl ? (
        <div className="relative w-full aspect-video shrink-0 bg-muted overflow-hidden">
          <img
            src={item.heroImageUrl}
            alt=""
            className="w-full h-full object-cover"
          />
          {onBack && (
            <div className="absolute left-3 top-3 z-10 h-11 w-11 rounded-xl bg-background/90 backdrop-blur shadow-md">
              <Button
                variant="ghost"
                size="icon"
                className="h-full w-full rounded-xl bg-transparent transition-colors duration-200 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                onClick={onBack}
                aria-label="Voltar aos resultados da busca"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>
      ) : onBack ? (
        <div className="p-4 border-b shrink-0 flex items-center">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 -ml-2 transition-colors duration-200 hover:bg-muted"
            onClick={onBack}
            aria-label="Voltar aos resultados da busca"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>
      ) : null}
      <div className="p-4 border-b shrink-0">
        <h2 className="text-xl font-semibold leading-tight pr-10">
          {item.metaTitle ?? item.title}
        </h2>
      </div>
      <div className="p-4 flex-1 overflow-y-auto space-y-4 min-h-0">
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
            <span>
              {item.dateDisplay ?? String(item.year)}
              {item.timeOfDay != null && item.timeOfDay >= 0 && item.timeOfDay <= 23
                ? `, às ${item.timeOfDay}h`
                : ""}
            </span>
          </div>
        )}
        {locationLine ? (
          <div className="flex gap-3 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
            <span>{locationLine}</span>
          </div>
        ) : null}
      </div>
      <div className="p-4 border-t shrink-0">
        <Button asChild className="w-full" size="lg">
          {item.externalUrl ? (
            <a
              href={item.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center"
            >
              Ver fonte
            </a>
          ) : (
            <Link href={`/casos/${item.slug}`} className="inline-flex items-center justify-center">
              Ler relato
            </Link>
          )}
        </Button>
      </div>
    </div>
  );
}

type MapCaseDrawerProps = {
  case: MapMarker;
  onClose: () => void;
  onBack?: () => void;
};

export function MapCaseDrawer({ case: item, onClose, onBack }: MapCaseDrawerProps) {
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
      <MapCaseDetailContent case={item} onBack={onBack} />
    </aside>
  );
}
