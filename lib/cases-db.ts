/**
 * Busca casos e envolvidos no Supabase (via Prisma).
 * Usado por: estatísticas, página do caso, home (mapa + drawer).
 */
import { prisma } from "@/lib/db";
import type { CaseListItem } from "@/data/casos";
import type {
  CasePageData,
  CasePageObject,
  CasePageEntity,
  CasePageBeing,
  CasePageObjectItem,
  CasePageSections,
  CasePageAddress,
  CasePageSource,
  CasePageEnvolvidoRef,
  CasePageSectionSeo,
} from "@/types/case-page-data";

/** Uma linha de testemunha/envolvido para agregação de stats (sexo, idade, ocupação). */
export interface WitnessRow {
  sex: string | null;
  age: number | null;
  occupation: string;
}

function dateToDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Dados antigos: `sections.keywords` ou `seo.tags` → único `seo.metaTags`. */
function normalizeCasePageSectionsMetaTags(sections: CasePageSections, raw: Record<string, unknown> | null): void {
  const rawSeo = (raw?.seo as Record<string, unknown> | undefined) ?? {};
  const existing = (sections.seo ?? {}) as Record<string, unknown>;
  const pick = (a: unknown): string[] => (Array.isArray(a) ? (a as string[]) : []);
  const merged = [
    ...pick(existing.metaTags),
    ...pick(rawSeo.metaTags),
    ...pick(rawSeo.tags),
    ...pick(raw?.keywords),
  ]
    .map((s) => String(s).trim())
    .filter(Boolean);
  const unique = [...new Set(merged)];
  const { tags: _dropTags, ...seoWithoutLegacyTags } = { ...rawSeo, ...existing };
  sections.seo = {
    ...seoWithoutLegacyTags,
    ...(unique.length > 0 ? { metaTags: unique } : {}),
  } as CasePageSectionSeo;
  delete (sections as Record<string, unknown>).keywords;
}

/** Converte object (JSON) do Case em objects[] no formato CaseListItem. */
function objectJsonToObjects(obj: unknown): CasePageObjectItem[] | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const o = obj as Record<string, unknown>;
  const formato = o.formato as string[] | undefined;
  const tamanho = o.tamanho as string[] | undefined;
  const material = o.material as string[] | undefined;
  const comportamento = o.comportamento as string[] | undefined;
  if (!formato?.length && !tamanho?.length && !material?.length && !comportamento?.length) return undefined;
  const len = Math.max(
    formato?.length ?? 0,
    tamanho?.length ?? 0,
    material?.length ?? 0,
    comportamento?.length ?? 0,
    1
  );
  const items: CasePageObjectItem[] = [];
  for (let i = 0; i < len; i++) {
    items.push({
      formato: formato?.[i],
      tamanho: tamanho?.[i],
      material: material?.[i],
      comportamento: comportamento?.[i],
    });
  }
  return items.length ? items : undefined;
}

/** Converte object (JSON) do Case em CasePageObject (arrays) para compatibilidade com stats. */
function objectJsonToCasePageObject(obj: unknown): CasePageObject | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const o = obj as Record<string, unknown>;
  return {
    formato: (o.formato as string[] | undefined) ?? [],
    tamanho: (o.tamanho as string[] | undefined) ?? [],
    material: (o.material as string[] | undefined) ?? [],
    comportamento: (o.comportamento as string[] | undefined) ?? [],
  };
}

function entityJsonToCasePageEntity(entity: unknown): CasePageEntity | undefined {
  if (!entity || typeof entity !== "object") return undefined;
  const e = entity as Record<string, unknown>;
  return {
    raca: (e.raca as string[] | undefined) ?? [],
    aparencia: (e.aparencia as string[] | undefined) ?? [],
    altura: (e.altura as string[] | undefined) ?? [],
    comunicacao: (e.comunicacao as string[] | undefined) ?? [],
    comportamento: (e.comportamento as string[] | undefined) ?? [],
  };
}

/** Busca todos os casos publicados do banco e mapeia para CaseListItem (formato usado pelas stats). */
export async function getCasesFromDb(): Promise<CaseListItem[]> {
  const rows = await prisma.case.findMany({
    include: { beings: { orderBy: { order: "asc" } } },
    orderBy: { year: "desc" },
  });

  return rows.map((c) => {
    const address = c.address as Record<string, unknown> | null;
    const sections = c.sections as Record<string, unknown> | null;
    const seo = sections?.seo as Record<string, unknown> | undefined;
    const summary = (seo?.meta_description as string) ?? null;
    const metaTags = [
      ...(Array.isArray(seo?.metaTags) ? (seo.metaTags as string[]) : []),
      ...(Array.isArray(seo?.tags) ? (seo.tags as string[]) : []),
      ...(Array.isArray(sections?.keywords) ? (sections.keywords as string[]) : []),
    ]
      .map((s) => String(s).trim())
      .filter(Boolean);
    const metaTagsUnique = [...new Set(metaTags)];
    const city = (address?.city as string) ?? null;
    const state = (address?.state as string) ?? null;
    const obj = c.object as Record<string, unknown> | null;
    const objects = objectJsonToObjects(c.object);
    const object = objectJsonToCasePageObject(c.object);
    const entity = entityJsonToCasePageEntity(c.entity);
    const beings: CasePageBeing[] | undefined = c.beings?.length
      ? c.beings.map((b) => {
          const row = b as { height?: string | null; appearance?: string | null; race?: string | null; sex?: string | null; behavior?: string | null; communication?: string | null };
          return {
            height: row.height ?? undefined,
            appearance: row.appearance ?? undefined,
            race: row.race ?? undefined,
            sex: (row.sex as "masculino" | "feminino") ?? undefined,
            behavior: row.behavior ?? undefined,
            communication: row.communication ?? undefined,
          };
        })
      : undefined;

    return {
      slug: c.slug,
      title: c.title,
      summary,
      year: c.year,
      country: c.country,
      locationName: c.locationName ?? null,
      city,
      state,
      month: c.month,
      date: dateToDateString(c.date),
      datePrecision: c.datePrecision as "exact" | "month" | "year",
      timeOfDay: c.timeOfDay,
      heroImageUrl: c.heroImageUrl ?? null,
      hynekScale: c.hynekScale,
      phenomenonTags: c.phenomenonTags ?? [],
      environmentTags: c.environmentTags ?? [],
      object: object && (object.formato?.length || object.tamanho?.length || object.material?.length || object.comportamento?.length) ? object : undefined,
      entity: entity && (entity.raca?.length || entity.aparencia?.length || entity.altura?.length || entity.comunicacao?.length || entity.comportamento?.length) ? entity : undefined,
      beings,
      objects,
      metaTags: metaTagsUnique.length ? metaTagsUnique : undefined,
    };
  });
}

/** Busca todos os envolvidos vinculados a casos (para stats: sexo, faixa etária, ocupação). Apenas dados do Supabase. */
export async function getWitnessesFromDb(): Promise<WitnessRow[]> {
  const rows = await prisma.caseEnvolvido.findMany({
    include: { envolvido: true },
  });
  return rows.map((r) => {
    const env = r.envolvido as { sex?: string | null; age?: number | null; occupation?: string };
    return {
      sex: env.sex ?? null,
      age: env.age ?? null,
      occupation: env.occupation ?? "outro",
    };
  });
}

const MONTHS_DISPLAY = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

function formatCaseDateDisplay(date: Date | string, datePrecision: string): string {
  let year: number;
  let monthNum: number;
  let day: number;
  if (typeof date === "string") {
    const iso = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      year = parseInt(iso[1]!, 10);
      monthNum = parseInt(iso[2]!, 10);
      day = parseInt(iso[3]!, 10);
    } else {
      const d = new Date(date);
      year = d.getFullYear();
      monthNum = d.getMonth() + 1;
      day = d.getDate();
    }
  } else {
    year = date.getFullYear();
    monthNum = date.getMonth() + 1;
    day = date.getDate();
  }
  if (datePrecision === "year") return String(year);
  const month = MONTHS_DISPLAY[monthNum - 1];
  if (datePrecision === "month") return `${month} de ${year}`;
  return `${day} de ${month} de ${year}`;
}

/** Tipo do marcador do mapa (compatível com MapView/MapCaseDrawer). */
export interface CaseMapMarker {
  slug: string;
  title: string;
  year: number;
  latitude: number;
  longitude: number;
  locationName?: string | null;
  city?: string | null;
  state?: string | null;
  dateDisplay?: string;
  timeOfDay?: number | null;
  metaTitle?: string;
  metaDescription?: string | null;
  heroImageUrl?: string | null;
  hynekScale?: string | null;
  /** Link externo (ex.: inventário lean Fenomenum) — drawer usa em vez de /casos/[slug]. */
  externalUrl?: string | null;
}

/** Busca casos com coordenadas para o mapa (home). Apenas Supabase. */
export async function getCasesForMapFromDb(): Promise<CaseMapMarker[]> {
  const rows = await prisma.case.findMany({
    where: { latitude: { not: null }, longitude: { not: null } },
    orderBy: { year: "desc" },
  });
  return rows
    .filter((c): c is typeof c & { latitude: number; longitude: number } => c.latitude != null && c.longitude != null)
    .map((c) => {
      const sections = c.sections as Record<string, unknown> | null;
      const seo = sections?.seo as Record<string, unknown> | undefined;
      const address = c.address as Record<string, unknown> | null;
      return {
        slug: c.slug,
        title: c.title,
        year: c.year,
        latitude: c.latitude,
        longitude: c.longitude,
        locationName: c.locationName ?? null,
        city: (address?.city as string) ?? null,
        state: (address?.state as string) ?? null,
        dateDisplay: formatCaseDateDisplay(c.date, c.datePrecision),
        timeOfDay: c.timeOfDay ?? null,
        metaTitle: (seo?.meta_title as string) ?? c.title,
        metaDescription: (seo?.meta_description as string) ?? null,
        heroImageUrl: c.heroImageUrl ?? null,
        hynekScale: c.hynekScale,
      };
    });
}

/** Resolve slug para o do banco (ex.: maria-cintra → caso-maria-cintra). */
const SLUG_ALIASES: Record<string, string> = {
  "maria-cintra": "caso-maria-cintra",
  "turibio-pereira": "caso-turibio-pereira",
  "joao-prestes-filho": "caso-joao-prestes-filho",
  "antonio-villas-boas": "caso-antonio-villas-boas",
};

/** Busca um caso por slug para a página de detalhe. Apenas Supabase. */
export async function getCaseBySlugFromDb(slug: string): Promise<CasePageData | null> {
  const slugForDb = SLUG_ALIASES[slug] ?? slug;
  const c = await prisma.case.findUnique({
    where: { slug: slugForDb },
    include: {
      sources: true,
      beings: { orderBy: { order: "asc" } },
      caseEnvolvidos: { include: { envolvido: true } },
    },
  });
  if (!c) return null;

  const address = c.address as Record<string, unknown> | null;
  const sectionsRaw = c.sections as Record<string, unknown> | null;
  const envolvidosRefs: CasePageEnvolvidoRef[] = (c.caseEnvolvidos ?? [])
    .filter((ce) => ce.envolvido != null)
    .map((ce) => ({
      slug: ce.envolvido!.slug,
      role: (ce.role as CasePageEnvolvidoRef["role"]) ?? "testemunha",
      deceased: (ce as { obito?: boolean }).obito ?? undefined,
    }));
  const seoRaw = sectionsRaw?.seo as Record<string, unknown> | undefined;
  const sections: CasePageSections = {
    ...(sectionsRaw as CasePageSections),
    envolvidos: envolvidosRefs.length > 0 ? envolvidosRefs : (sectionsRaw?.envolvidos as CasePageEnvolvidoRef[] | undefined) ?? [],
    seo: seoRaw
      ? {
          ...(seoRaw as CasePageSections["seo"]),
          meta_title: (seoRaw.meta_title as string) ?? (seoRaw.meta_description as string) ?? undefined,
        }
      : (sectionsRaw?.seo as CasePageSections["seo"] | undefined),
  };
  normalizeCasePageSectionsMetaTags(sections, sectionsRaw);

  const objects = objectJsonToObjects(c.object);
  const object = objectJsonToCasePageObject(c.object);
  const entity = entityJsonToCasePageEntity(c.entity);
  const beings: CasePageBeing[] | undefined = c.beings?.length
    ? c.beings.map((b) => {
        const row = b as { height?: string | null; appearance?: string | null; race?: string | null; sex?: string | null; behavior?: string | null; communication?: string | null };
        return {
          height: row.height ?? undefined,
          appearance: row.appearance ?? undefined,
          race: row.race ?? undefined,
          sex: (row.sex as "masculino" | "feminino") ?? undefined,
          behavior: row.behavior ?? undefined,
          communication: row.communication ?? undefined,
        };
      })
    : undefined;

  const caseAddress: CasePageAddress | undefined = address
    ? {
        city: address.city as string | undefined,
        state: address.state as string | undefined,
        country: address.country as string | undefined,
        placeName: address.placeName as string | undefined,
        street: address.street as string | undefined,
        neighborhood: address.neighborhood as string | undefined,
      }
    : undefined;

  return {
    slug: c.slug,
    title: c.title,
    country: c.country,
    locationName: c.locationName ?? null,
    address: caseAddress,
    latitude: c.latitude ?? undefined,
    longitude: c.longitude ?? undefined,
    heroImageUrl: c.heroImageUrl ?? null,
    date: dateToDateString(c.date),
    datePrecision: c.datePrecision as "exact" | "month" | "year",
    year: c.year,
    timeOfDay: c.timeOfDay ?? undefined,
    hynekScale: c.hynekScale,
    phenomenonTags: c.phenomenonTags ?? [],
    environmentTags: c.environmentTags ?? [],
    object: object && (object.formato?.length || object.tamanho?.length || object.material?.length || object.comportamento?.length) ? object : undefined,
    entity: entity && (entity.raca?.length || entity.aparencia?.length || entity.altura?.length || entity.comunicacao?.length || entity.comportamento?.length) ? entity : undefined,
    beings,
    objects,
    sections,
    sources: c.sources.map((s) => ({ url: s.url, title: s.title ?? s.url })) as CasePageSource[],
    photosFolder: c.photosFolder ?? undefined,
    blogPosts: [],
  };
}

/** Envolvido + slugs dos casos em que participa (para drawer na página do caso). */
export interface EnvolvidoWithCasesFromDb {
  name: string;
  occupation: string;
  slug?: string;
  imageUrl?: string;
  description?: string;
  fontes?: Array<{ url: string; title: string }>;
  caseSlugs: string[];
}

/** Busca envolvido por slug com lista de casos. Apenas Supabase. */
export async function getEnvolvidoWithCasesFromDb(slug: string): Promise<EnvolvidoWithCasesFromDb | null> {
  const env = await prisma.envolvido.findUnique({
    where: { slug },
    include: { caseEnvolvidos: { select: { caseId: true } } },
  });
  if (!env) return null;
  const caseIds = env.caseEnvolvidos.map((ce) => ce.caseId);
  const cases = await prisma.case.findMany({
    where: { id: { in: caseIds } },
    select: { slug: true },
    orderBy: { year: "desc" },
  });
  const fontes = env.fontes as Array<{ url: string; title: string }> | null;
  return {
    name: env.name,
    occupation: env.occupation,
    slug: env.slug,
    imageUrl: env.imageUrl ?? undefined,
    description: env.description ?? undefined,
    fontes: fontes ?? undefined,
    caseSlugs: cases.map((c) => c.slug),
  };
}
