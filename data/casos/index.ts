/**
 * Índice de dados dos casos (sem backend).
 * Cada caso fica em data/casos/caso-<slug>.ts.
 * Para adicionar um novo caso: crie o arquivo em data/casos e importe aqui.
 */
import type { CasePageData, CasePageEnvolvido, CasePageObject, CasePageEntity, CasePageBeing, CasePageObjectItem } from "@/types/case-page-data";
import { getEnvolvidoBySlug } from "@/data/envolvidos";
import { casoMariaCintra } from "./caso-maria-cintra";

/** Extrai mês (1–12) da data do caso quando precisão não é só ano. */
function parseMonthFromDate(date: string, precision?: string): number | null {
  if (precision === "year" || !date?.trim()) return null;
  const match = date.trim().match(/^\d{4}-(\d{2})/);
  if (!match) return null;
  const m = parseInt(match[1]!, 10);
  return m >= 1 && m <= 12 ? m : null;
}

const casesBySlug: Record<string, CasePageData> = {
  "caso-maria-cintra": casoMariaCintra,
};

/** Aliases de slug (ex.: maria-cintra -> caso-maria-cintra) */
const slugAliases: Record<string, string> = {
  "maria-cintra": "caso-maria-cintra",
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
  country: string;
  city: string | null;
  state: string | null;
  month: number | null;
  date: string;
  datePrecision: "exact" | "month" | "year";
  timeOfDay: number | null;
  heroImageUrl: string | null;
  hynekScale: string | null;
  phenomenonTags: string[];
  environmentTags: string[];
  object?: CasePageObject;
  entity?: CasePageEntity;
  /** Para stats: contagem por ser (ex.: comportamento calmo: 2 seres, 1 caso). */
  beings?: CasePageBeing[];
  /** Para stats: contagem por objeto (ex.: formato sino: 2 objetos, 1 caso). */
  objects?: CasePageObjectItem[];
}

export function getAllCasesForList(): CaseListItem[] {
  return Object.values(casesBySlug)
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      summary: c.sections?.seo?.meta_description ?? null,
      year: c.year,
      country: c.country,
      locationName: c.locationName,
      city: c.address?.city ?? null,
      state: c.address?.state ?? null,
      month: parseMonthFromDate(c.date, c.datePrecision),
      date: c.date,
      datePrecision: c.datePrecision,
      timeOfDay: c.timeOfDay ?? null,
      heroImageUrl: c.heroImageUrl ?? null,
      hynekScale: c.hynekScale,
      phenomenonTags: c.phenomenonTags ?? [],
      environmentTags: c.environmentTags ?? [],
      object: c.object,
      entity: c.entity,
      beings: c.beings,
      objects: c.objects,
    }))
    .sort((a, b) => b.year - a.year);
}

export interface CaseListFilters {
  ano?: number;
  hynek?: string;
  q?: string;
  country?: string;
  phenomenonTag?: string;
  environmentTag?: string;
}

export function getCasesFiltered(filters: CaseListFilters = {}): CaseListItem[] {
  const all = getAllCasesForList();
  const { ano, hynek, q, country, phenomenonTag, environmentTag } = filters;

  return all.filter((c) => {
    if (ano !== undefined && c.year !== ano) return false;
    if (hynek && c.hynekScale !== hynek) return false;
    if (country && c.country !== country) return false;
    if (phenomenonTag && !c.phenomenonTags.includes(phenomenonTag)) return false;
    if (environmentTag && !c.environmentTags.includes(environmentTag)) return false;
    if (q?.trim()) {
      const text = `${c.title ?? ""} ${c.summary ?? ""}`.toLowerCase();
      if (!text.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });
}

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

export interface CaseMapItem {
  slug: string;
  title: string;
  year: number;
  latitude: number;
  longitude: number;
  locationName: string | null;
  dateDisplay: string;
  metaTitle: string;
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
      metaDescription: c.sections?.seo?.meta_description ?? null,
      heroImageUrl: c.heroImageUrl ?? null,
      hynekScale: c.hynekScale ?? null,
    }))
    .sort((a, b) => b.year - a.year);
}

export interface EnvolvidoWithCases extends CasePageEnvolvido {
  caseSlugs: string[];
}

function buildEnvolvidoToCasesMap(): Map<string, EnvolvidoWithCases> {
  const map = new Map<string, EnvolvidoWithCases>();
  for (const [caseSlug, caseData] of Object.entries(casesBySlug)) {
    const refs = caseData.sections?.envolvidos ?? [];
    for (const ref of refs) {
      const env = getEnvolvidoBySlug(ref.slug);
      if (!env) continue;
      const key = (env.slug ?? env.name).trim();
      const existing = map.get(key);
      if (existing) {
        if (!existing.caseSlugs.includes(caseSlug)) existing.caseSlugs.push(caseSlug);
        if ((env.description ?? "").trim() && !(existing.description ?? "").trim())
          existing.description = env.description;
        if (env.imageUrl && !existing.imageUrl) existing.imageUrl = env.imageUrl;
        if (env.fontes?.length && !(existing.fontes?.length)) existing.fontes = [...(env.fontes ?? [])];
      } else {
        map.set(key, { ...env, caseSlugs: [caseSlug] });
      }
    }
  }
  return map;
}

let _envolvidoMap: Map<string, EnvolvidoWithCases> | null = null;

function getEnvolvidoMap(): Map<string, EnvolvidoWithCases> {
  if (!_envolvidoMap) _envolvidoMap = buildEnvolvidoToCasesMap();
  return _envolvidoMap;
}

export function getEnvolvidoWithCases(identifier: string): EnvolvidoWithCases | null {
  return getEnvolvidoMap().get(identifier.trim()) ?? null;
}
