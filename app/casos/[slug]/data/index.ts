/**
 * Índice de dados dos casos (sem backend).
 * Cada caso fica em data/casos/caso-<slug>.ts.
 * Para adicionar um novo caso: crie o arquivo em data/casos e importe aqui.
 */
import type { CasePageData } from "@/types/case-page-data";
import { casoMariaCintra } from "./casos/caso-maria-cintra";
import { casoMascarasDeChumbo } from "./casos/caso-mascaras-de-chumbo";

const casesBySlug: Record<string, CasePageData> = {
  "caso-maria-cintra": casoMariaCintra,
  "caso-mascaras-de-chumbo": casoMascarasDeChumbo,
};

/** Aliases de slug (ex.: maria-cintra -> caso-maria-cintra) */
const slugAliases: Record<string, string> = {
  "maria-cintra": "caso-maria-cintra",
  "mascaras-de-chumbo": "caso-mascaras-de-chumbo",
};

export function getCaseBySlug(slug: string): CasePageData | null {
  const key = slugAliases[slug] ?? slug;
  return casesBySlug[key] ?? null;
}

export function getAllCaseSlugs(): string[] {
  return Object.keys(casesBySlug);
}

/** Dados mínimos para a listagem de casos (sem backend). */
export interface CaseListItem {
  slug: string;
  title: string;
  summary: string | null;
  year: number;
  locationName: string | null;
  hynekScale: string | null;
  categories: string[];
}

export function getAllCasesForList(): CaseListItem[] {
  return Object.values(casesBySlug)
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      summary: c.summary,
      year: c.year,
      locationName: c.locationName,
      hynekScale: c.hynekScale,
      categories: c.categories ?? [],
    }))
    .sort((a, b) => b.year - a.year);
}

/** Formata data do caso para exibição (data completa conforme precisão). */
function formatCaseDateDisplay(
  date: string,
  datePrecision: "exact" | "month" | "year"
): string {
  if (datePrecision === "year") return String(new Date(date + "-01-01").getFullYear());
  const d = new Date(date);
  const months = [
    "janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
  ];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  if (datePrecision === "month") return `${month} de ${year}`;
  const day = d.getDate();
  return `${day} de ${month} de ${year}`;
}

/** Casos com coordenadas para mapa (e futuros charts). Fonte única: data/casos/. */
export interface CaseMapItem {
  slug: string;
  title: string;
  year: number;
  latitude: number;
  longitude: number;
  locationName: string | null;
  dateDisplay: string;
  /** Título para drawer (meta_title ou title). */
  metaTitle: string;
  /** Descrição para drawer (meta_description ou summary). */
  metaDescription: string | null;
  heroImageUrl: string | null;
  hynekScale: string | null;
}

export function getCasesForMap(): CaseMapItem[] {
  return Object.values(casesBySlug)
    .filter((c): c is typeof c & { latitude: number; longitude: number } =>
      c.latitude != null && c.longitude != null
    )
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      year: c.year,
      latitude: c.latitude,
      longitude: c.longitude,
      locationName: c.locationName,
      dateDisplay: formatCaseDateDisplay(c.date, c.datePrecision),
      metaTitle: c.sections?.seo?.meta_title ?? c.title,
      metaDescription: c.sections?.seo?.meta_description ?? c.summary,
      heroImageUrl: c.heroImageUrl ?? null,
      hynekScale: c.hynekScale ?? null,
    }))
    .sort((a, b) => b.year - a.year);
}
