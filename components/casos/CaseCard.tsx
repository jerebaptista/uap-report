"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getHynekScaleItem } from "@/types/hynek-scale";
import type { CaseListItem } from "@/data/casos";
import { formatCityUfShort } from "@/lib/format-case-location";

/** Badge "Cidade/UF": prioriza address; senão tenta extrair de locationName (legado). */
function formatCityUf(item: { city?: string | null; state?: string | null; locationName?: string | null }): string {
  const direct = formatCityUfShort(item.city, item.state);
  if (direct) return direct;
  const locationName = item.locationName;
  if (!locationName?.trim()) return "";
  const s = locationName.trim();
  const parts = s.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return s;
  const lastPart = parts[parts.length - 1];
  let city: string;
  let uf: string;
  if (lastPart.includes(" - ")) {
    const [c, u] = lastPart.split(" - ").map((x) => x.trim());
    city = c ?? "";
    uf = (u ?? "").toUpperCase();
  } else {
    uf = lastPart.toUpperCase();
    city = parts.length >= 2 ? parts[parts.length - 2] : "";
  }
  if (!uf) return s;
  return city ? `${city}/${uf}` : uf;
}

interface CaseCardProps extends CaseListItem {
  /** Chamado ao navegar (ex.: fechar drawer). */
  onNavigate?: () => void;
  /**
   * vertical: imagem em destaque (listagem / grelha).
   * horizontal: faixa compacta (mapa, drawer, listas estreitas).
   */
  variant?: "vertical" | "horizontal";
}

export function CaseCard({
  slug,
  title,
  summary,
  year,
  city,
  state,
  locationName,
  heroImageUrl,
  hynekScale,
  timeOfDay,
  onNavigate,
  variant = "vertical",
}: CaseCardProps) {
  const hynekShort = hynekScale ? getHynekScaleItem(hynekScale)?.label ?? hynekScale : null;
  const cityUf = formatCityUf({ city, state, locationName });

  const media = (
    <div
      className={cn(
        "relative bg-muted overflow-hidden shrink-0",
        variant === "vertical"
          ? "w-full aspect-video"
          : "w-40 sm:w-48 shrink-0 aspect-video"
      )}
    >
      {heroImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={heroImageUrl}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/40 text-xs" aria-hidden />
      )}
    </div>
  );

  const meta = (
    <>
      <div className="flex flex-wrap gap-1.5 shrink-0">
        {year > 0 && (
          <Badge variant="muted" className="text-xs font-normal">
            {year}
          </Badge>
        )}
        {cityUf && (
          <Badge variant="muted" className="text-xs font-normal">
            {cityUf}
          </Badge>
        )}
        {timeOfDay != null && timeOfDay >= 0 && timeOfDay <= 23 && (
          <Badge variant="muted" className="text-xs font-normal">
            ~{timeOfDay}h
          </Badge>
        )}
        {hynekShort && (
          <Badge variant="muted" className="text-xs font-normal">
            {hynekShort}
          </Badge>
        )}
      </div>
      <h3
        className={cn(
          "font-semibold text-foreground leading-tight group-hover:text-primary transition-colors",
          variant === "vertical" ? "text-lg line-clamp-2" : "text-base line-clamp-2"
        )}
      >
        {title}
      </h3>
      {summary && variant === "vertical" && (
        <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{summary}</p>
      )}
      {summary && variant === "horizontal" && (
        <p className="text-xs text-muted-foreground line-clamp-2">{summary}</p>
      )}
    </>
  );

  return (
    <Link
      href={`/casos/${slug}`}
      onClick={(e) => {
        if (onNavigate) {
          e.preventDefault();
          onNavigate();
        }
      }}
      className={cn("block w-full h-full", variant === "horizontal" && "max-w-full")}
    >
      <Card
        className={cn(
          "group h-full overflow-hidden border border-border bg-card shadow-sm transition-shadow hover:shadow-md p-0",
          variant === "vertical" && "flex flex-col",
          variant === "horizontal" && "flex flex-row items-center min-h-0"
        )}
      >
        {variant === "vertical" ? (
          <>
            {media}
            <CardContent className="flex flex-col gap-2 p-4 pt-4 flex-1 min-h-0">{meta}</CardContent>
          </>
        ) : (
          <>
            {media}
            <CardContent className="flex flex-col justify-center gap-1.5 py-3 px-3 flex-1 min-w-0 min-h-0">
              {meta}
            </CardContent>
          </>
        )}
      </Card>
    </Link>
  );
}
