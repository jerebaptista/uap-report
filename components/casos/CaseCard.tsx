"use client";

import Link from "next/link";
import { Item, ItemContent, ItemMedia } from "@/components/ui/item";
import { Badge } from "@/components/ui/badge";
import { getHynekScaleItem } from "@/types/hynek-scale";
import type { CaseListItem } from "@/data/casos";

/** "Cidade, UF": usa city/state do Supabase quando existirem, senão extrai de locationName. */
function formatCityUf(item: { city?: string | null; state?: string | null; locationName?: string | null }): string {
  if (item.city?.trim() && item.state?.trim()) {
    return `${item.city.trim()}/${item.state.trim().toUpperCase()}`;
  }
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
  onNavigate,
}: CaseCardProps) {
  const hynekShort = hynekScale ? getHynekScaleItem(hynekScale)?.label ?? hynekScale : null;
  const cityUf = formatCityUf({ city, state, locationName });

  return (
    <Link
      href={`/casos/${slug}`}
      onClick={(e) => {
        if (onNavigate) {
          e.preventDefault();
          onNavigate();
        }
      }}
      className="block w-full"
    >
      <Item className="h-[160px] flex-row flex-nowrap items-stretch gap-4 py-4 pl-4 pr-10 overflow-hidden transition hover:bg-muted/50 rounded-xl border border-border bg-card w-full">
        <ItemMedia className="w-24 sm:w-28 h-full shrink-0 overflow-hidden rounded-md bg-muted">
          {heroImageUrl ? (
            <div className="h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroImageUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="h-full w-full flex items-center justify-center text-muted-foreground/50 text-xs" aria-hidden>
              
            </div>
          )}
        </ItemMedia>
        <ItemContent className="gap-2 min-w-0 flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex flex-wrap gap-1.5 shrink-0">
            <Badge variant="muted" className="text-xs font-normal">
              {year}
            </Badge>
            {cityUf && (
              <Badge variant="muted" className="text-xs font-normal">
                {cityUf}
              </Badge>
            )}
            {hynekShort && (
              <Badge variant="muted" className="text-xs font-normal">
                {hynekShort}
              </Badge>
            )}
          </div>
          <h3 className="text-xl font-semibold text-foreground leading-tight line-clamp-1 shrink-0 line-clamp-1">
            {title}
          </h3>
          {summary && (
            <p className="text-sm h-full font-normal text-muted-foreground line-clamp-3 min-h-0 overflow-hidden">
              {summary}
            </p>
          )}
        </ItemContent>
      </Item>
    </Link>
  );
}
