/**
 * Inventário lean Fenomenum → mapa, lista /casos e página mínima de caso.
 * Coordenadas: centróide da UF quando não há lat/lng.
 */
import leanSnapshot from "@/data/fenomenum-lean-inventory.json";
import { getStateCentroid, jitterFromSlug } from "@/lib/br-state-centroids";
import type { CaseMapMarker } from "@/lib/cases-db";
import type { CaseListItem } from "@/data/casos";
import type { LeanCaseInventory } from "@/lib/ingest/types";
import type { CasePageData } from "@/types/case-page-data";

type LeanFile = {
  inventory: LeanCaseInventory[];
};

function isMapWorthy(item: LeanCaseInventory): boolean {
  if (item.country !== "BR") return false;
  if (item.status !== "lean_extracted" && item.status !== "upserted") return false;
  const n = item.name.toLowerCase();
  if (/^entrevista\b/.test(n)) return false;
  if (/filmes e document|reportagens de jornal|depoimentos de testemunhas/.test(n)) return false;
  if (/força aérea brasileira e os ufos/.test(n)) return false;
  if (item.extractionNotes?.includes("Entrevista (meta)")) return false;
  return true;
}

function yearFromDate(d: string | null): number {
  if (!d) return 0;
  const y = parseInt(d.slice(0, 4), 10);
  return Number.isFinite(y) ? y : 0;
}

function datePrecision(d: string | null): "exact" | "month" | "year" {
  if (!d) return "year";
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return "exact";
  if (/^\d{4}-\d{2}$/.test(d)) return "month";
  return "year";
}

function formatLeanDateDisplay(d: string | null): string {
  if (!d) return "";
  const prec = datePrecision(d);
  if (prec === "exact") {
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
  }
  if (prec === "month") {
    const [y, m] = d.split("-");
    return `${m}/${y}`;
  }
  return d.slice(0, 4);
}

function formatLeanSummary(item: LeanCaseInventory): string {
  const parts: string[] = [];
  const date = formatLeanDateDisplay(item.occurrenceDate);
  if (date) parts.push(date);
  if (item.timeOfDayHour != null) parts.push(`~${item.timeOfDayHour}h`);
  else if (item.timeNote) parts.push(item.timeNote);
  if (item.city && item.state) parts.push(`${item.city}/${item.state}`);
  else if (item.state) parts.push(item.state);
  else if (item.locationName) parts.push(item.locationName);
  return parts.length > 0 ? parts.join(" · ") : "Inventário preliminar";
}

function dateDisplay(d: string | null, timeHour: number | null, timeNote: string | null): string {
  if (!d) return "Data a confirmar";
  let base = formatLeanDateDisplay(d) || d;
  if (timeHour != null) return `${base}, ~${timeHour}h`;
  if (timeNote) return `${base} (${timeNote})`;
  return base;
}

function mapSlug(item: LeanCaseInventory): string {
  const raw = (item.slug || "caso").replace(/^caso-/, "");
  return `fenomenum-${raw}`;
}

function normalizeDateField(item: LeanCaseInventory, year: number): string {
  const d = item.occurrenceDate;
  if (!d) return year > 0 ? `${year}-01-01` : "0000-01-01";
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  if (/^\d{4}-\d{2}$/.test(d)) return `${d}-01`;
  if (/^\d{4}$/.test(d)) return `${d}-01-01`;
  return d;
}

function leanItems(): LeanCaseInventory[] {
  const file = leanSnapshot as LeanFile;
  const out: LeanCaseInventory[] = [];
  const seen = new Set<string>();
  for (const item of file.inventory) {
    if (!isMapWorthy(item)) continue;
    const year = yearFromDate(item.occurrenceDate);
    if (!year && !item.state) continue;
    const dedupeKey = `${(item.name || "").toLowerCase()}|${item.state ?? ""}|${item.occurrenceDate ?? ""}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    out.push(item);
  }
  return out;
}

export function getFenomenumLeanMapMarkers(): CaseMapMarker[] {
  const out: CaseMapMarker[] = [];

  for (const item of leanItems()) {
    const coords =
      item.latitude != null && item.longitude != null
        ? { latitude: item.latitude, longitude: item.longitude }
        : getStateCentroid(item.state);
    if (!coords) continue;

    const slug = mapSlug(item);
    const jittered =
      item.latitude != null && item.longitude != null
        ? coords
        : jitterFromSlug(slug, coords);

    const year = yearFromDate(item.occurrenceDate);
    out.push({
      slug,
      title: item.name,
      year: year || new Date().getFullYear(),
      latitude: jittered.latitude,
      longitude: jittered.longitude,
      locationName: item.state ? `${item.state} (posição aproximada)` : null,
      city: item.city,
      state: item.state,
      dateDisplay: dateDisplay(item.occurrenceDate, item.timeOfDayHour, item.timeNote),
      timeOfDay: item.timeOfDayHour,
      metaTitle: item.name,
      metaDescription:
        "Inventário preliminar (Fenomenum/Wayback). Posição no mapa = centróide do estado até geocode fino.",
      heroImageUrl: null,
      hynekScale: null,
      externalUrl: item.sourceUrl,
    });
  }

  return out.sort((a, b) => b.year - a.year);
}

export function getFenomenumLeanCaseList(): CaseListItem[] {
  const out: CaseListItem[] = [];

  for (const item of leanItems()) {
    const year = yearFromDate(item.occurrenceDate);
    const date = normalizeDateField(item, year);
    out.push({
      slug: mapSlug(item),
      title: item.name,
      summary: formatLeanSummary(item),
      year: year > 0 ? year : 0,
      locationName: item.locationName ?? (item.state ? item.state : null),
      country: "BR",
      city: item.city,
      state: item.state,
      month:
        datePrecision(item.occurrenceDate) !== "year" && /^\d{4}-\d{2}/.test(date)
          ? parseInt(date.slice(5, 7), 10)
          : null,
      date,
      datePrecision: datePrecision(item.occurrenceDate),
      timeOfDay: item.timeOfDayHour,
      heroImageUrl: null,
      hynekScale: null,
      phenomenonTags: [],
      environmentTags: [],
    });
  }

  return out;
}

/** Página mínima de caso a partir do inventário lean (nome, data, hora, local + fonte). */
export function getFenomenumLeanCaseBySlug(slug: string): CasePageData | null {
  const item = leanItems().find((i) => mapSlug(i) === slug);
  if (!item) return null;

  const year = yearFromDate(item.occurrenceDate);
  const date = normalizeDateField(item, year);
  const precis = datePrecision(item.occurrenceDate);
  const locParts = [item.locationName, item.city, item.state].filter(Boolean);
  const locationLine = locParts.length
    ? locParts.join(", ")
    : item.state
      ? item.state
      : null;

  const timeLine =
    item.timeOfDayHour != null
      ? `Horário aproximado: ${item.timeOfDayHour}h.`
      : item.timeNote
        ? `Horário: ${item.timeNote}.`
        : "Horário não informado na fonte inventariada.";

  const dateLine = item.occurrenceDate
    ? `Data: ${formatLeanDateDisplay(item.occurrenceDate)}.`
    : "Data não informada com precisão.";

  const locBlurb = locationLine
    ? `Local: ${locationLine}.`
    : "Local (UF/cidade) ainda não definido no inventário.";

  const relato = [
    "Ficha preliminar gerada a partir do inventário lean (Fenomenum / Wayback).",
    dateLine,
    timeLine,
    locBlurb,
    "",
    "O relato completo ainda não foi redigido neste site. Use a fonte original abaixo para o texto integral.",
  ].join("\n\n");

  return {
    slug: mapSlug(item),
    title: item.name,
    country: "BR",
    locationName: item.locationName ?? (item.state ? item.state : null),
    address: {
      city: item.city ?? undefined,
      state: item.state ?? undefined,
      country: "BR",
    },
    latitude: item.latitude,
    longitude: item.longitude,
    heroImageUrl: null,
    date,
    datePrecision: precis,
    year: year > 0 ? year : 0,
    timeOfDay: item.timeOfDayHour,
    hynekScale: null,
    phenomenonTags: [],
    environmentTags: [],
    sections: {
      relato,
      seo: {
        title: item.name,
        meta_title: `${item.name} | inventário preliminar`,
        meta_description: formatLeanSummary(item),
      },
      links_externos: item.sourceUrl
        ? [{ url: item.sourceUrl, title: "Fonte (Fenomenum)", label: "Fonte" }]
        : [],
    },
    sources: item.sourceUrl
      ? [{ url: item.sourceUrl, title: "Fenomenum (inventário)" }]
      : [],
    blogPosts: [],
  };
}
