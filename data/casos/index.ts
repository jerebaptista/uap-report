/**
 * Índice de dados dos casos — lê do banco V1 local (data/cases) e expõe como CasePageData.
 * Para adicionar um novo caso: crie em data/cases/caso-<slug>.ts e registre em data/cases/index.ts.
 * Imagens: `public/casos/<pasta>/` — hero, galeria e (recomendado) avatar do envolvido com `profilePic` em data/people apontando para a mesma pasta.
 */
import type { CasePageData, CasePageEnvolvido, CasePageObject, CasePageEntity, CasePageBeing, CasePageObjectItem } from "@/types/case-page-data";
import type { ManualCaseInput } from "@/types/manual-case";
import type { HynekScaleType } from "@/types/hynek-scale";
import type { CasePersonRef } from "@/types/case-data-v1";
import { compareCasesByDateDesc } from "@/lib/case-sort";
import { getAllCasesV1, caseDataToCasePageData } from "@/data/cases";
import { getPersonBySlug } from "@/data/people";
import { getEnvolvidoBySlug } from "@/data/envolvidos";

/** Extrai mês (1–12) da data do caso quando precisão não é só ano. */
function parseMonthFromDate(date: string, precision?: string): number | null {
  if (precision === "year" || !date?.trim()) return null;
  const match = date.trim().match(/^\d{4}-(\d{2})/);
  if (!match) return null;
  const m = parseInt(match[1]!, 10);
  return m >= 1 && m <= 12 ? m : null;
}

const ROLE_V1_TO_OCCUPATION: Record<CasePersonRef["role"], string> = {
  witness: "testemunha",
  military: "militar",
  victim: "vitima",
  abductee: "abduzido",
  death: "obito",
};

const casesBySlug: Record<string, CasePageData> = Object.fromEntries(
  getAllCasesV1().map((c) => [c.slug, caseDataToCasePageData(c)])
);

/** Aliases de slug (ex.: maria-cintra -> caso-maria-cintra) */
const slugAliases: Record<string, string> = {
  "maria-cintra": "caso-maria-cintra",
  "turibio-pereira": "caso-turibio-pereira",
  "joao-prestes-filho": "caso-joao-prestes-filho",
  "antonio-villas-boas": "caso-antonio-villas-boas",
};

/** Converte CasePageData em ManualCaseInput para scripts que sincronizam com o Supabase. */
export function toManualCaseInput(c: CasePageData): ManualCaseInput {
  const month = parseMonthFromDate(c.date, c.datePrecision);
  const dayMatch = c.date?.trim().match(/^\d{4}-\d{2}-(\d{2})/);
  const day = dayMatch ? parseInt(dayMatch[1]!, 10) : null;
  return {
    name: c.title,
    description: (c.sections?.relato as string) ?? "",
    locationName: c.locationName ?? "",
    latitude: c.latitude ?? 0,
    longitude: c.longitude ?? 0,
    date: c.date,
    month: month ?? undefined,
    day: day && day >= 1 && day <= 31 ? day : undefined,
    timeOfDay: c.timeOfDay ?? undefined,
    hynekScale: (c.hynekScale as HynekScaleType | undefined) ?? undefined,
    phenomenonTags: c.phenomenonTags ?? [],
    environmentTags: c.environmentTags ?? [],
    object: c.object,
    entity: c.entity,
    beings: c.beings?.map((b) => ({
      height: b.height,
      appearance: b.appearance,
      race: b.race,
      sex: b.sex,
      behavior: b.behavior,
      communication: b.communication,
      clothing: b.clothing,
    })),
    address: c.address ? { city: c.address.city, state: c.address.state } : undefined,
    heroImageUrl: c.heroImageUrl ?? undefined,
    photosFolder: c.photosFolder ?? undefined,
    relatoImages: (c.sections?.relatoImages as Array<{ src: string; caption?: string }>) ?? undefined,
    seo: {
      title: (c.sections?.seo?.title as string) ?? c.title,
      meta_description: (c.sections?.seo?.meta_description as string) ?? "",
      meta_title: (c.sections?.seo?.meta_title as string) ?? undefined,
      metaTags: (c.sections?.seo?.metaTags as string[]) ?? [],
      slug: c.slug,
    },
    sources: (c.sources ?? []).map((s) => ({ url: s.url, title: s.title ?? s.url })),
    media: {
      links: [
        ...((c.sections?.youtube_videos as Array<{ url: string; title?: string }>) ?? []).map((v) => ({ url: v.url, title: v.title ?? "Vídeo", type: "youtube" as const })),
        ...((c.sections?.spotify_podcasts as Array<{ url: string; title?: string }>) ?? []).map((p) => ({ url: p.url, title: p.title ?? "Podcast", type: "spotify" as const })),
      ],
    },
    published: true,
  };
}

/** Casos no formato ManualCaseInput para scripts (update-manual-case, seed-manual-case). Chave: slug ou alias (ex.: maria-cintra). */
export const manualCasesForDb: Record<string, ManualCaseInput> = Object.fromEntries(
  Object.entries(casesBySlug).flatMap(([slug, c]) => [
    [slug, toManualCaseInput(c)],
    ...(slug === "caso-maria-cintra" ? [["maria-cintra", toManualCaseInput(c)]] as const : []),
    ...(slug === "caso-turibio-pereira" ? [["turibio-pereira", toManualCaseInput(c)]] as const : []),
    ...(slug === "caso-joao-prestes-filho" ? [["joao-prestes-filho", toManualCaseInput(c)]] as const : []),
    ...(slug === "caso-antonio-villas-boas" ? [["antonio-villas-boas", toManualCaseInput(c)]] as const : []),
  ])
);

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
  /** Meta tags (Google + busca interna). */
  metaTags?: string[];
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
      metaTags: c.sections?.seo?.metaTags ?? [],
    }))
    .sort(compareCasesByDateDesc);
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
      const qn = q.trim().toLowerCase();
      const meta = (c.metaTags ?? []).join(" ").toLowerCase();
      const text = `${c.title ?? ""} ${c.summary ?? ""} ${meta}`;
      if (!text.includes(qn)) return false;
    }
    return true;
  });
}

const MONTHS_DISPLAY_LIST = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

function formatCaseDateDisplay(
  date: string,
  datePrecision: "exact" | "month" | "year"
): string {
  const iso = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const year = iso ? parseInt(iso[1]!, 10) : new Date(date).getFullYear();
  if (datePrecision === "year") return String(year);
  const monthNum = iso ? parseInt(iso[2]!, 10) : new Date(date).getMonth() + 1;
  const month = MONTHS_DISPLAY_LIST[monthNum - 1];
  if (datePrecision === "month") return `${month} de ${year}`;
  const day = iso ? parseInt(iso[3]!, 10) : new Date(date).getDate();
  return `${day} de ${month} de ${year}`;
}

export interface CaseMapItem {
  slug: string;
  title: string;
  year: number;
  latitude: number;
  longitude: number;
  locationName: string | null;
  city?: string | null;
  state?: string | null;
  dateDisplay: string;
  timeOfDay?: number | null;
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
      city: c.address?.city ?? null,
      state: c.address?.state ?? null,
      dateDisplay: formatCaseDateDisplay(c.date, c.datePrecision),
      timeOfDay: c.timeOfDay ?? null,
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
      const occupation = ref.role ?? env.occupation;
      const existing = map.get(key);
      if (existing) {
        if (!existing.caseSlugs.includes(caseSlug)) existing.caseSlugs.push(caseSlug);
        if ((env.description ?? "").trim() && !(existing.description ?? "").trim())
          existing.description = env.description;
        if (env.imageUrl && !existing.imageUrl) existing.imageUrl = env.imageUrl;
        if (env.fontes?.length && !(existing.fontes?.length)) existing.fontes = [...(env.fontes ?? [])];
        if (occupation && occupation !== "outro") existing.occupation = occupation;
      } else {
        map.set(key, { ...env, occupation, caseSlugs: [caseSlug] });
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
