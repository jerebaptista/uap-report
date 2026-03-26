/**
 * Data adapter: maps CaseData (V1 schema) to CasePageData (current UI contract).
 * Not for i18n — translations live in locales/ and lib/i18n.ts.
 */
import type { CaseData, CasePersonRef } from "@/types/case-data-v1";
import type { Person } from "@/types/case-data-v1";
import type {
  CasePageData,
  CasePageAddress,
  CasePageSectionSeo,
  CasePageEnvolvidoRef,
  CasePageObject,
  CasePageObjectItem,
  CasePageEntity,
  CasePageBeing,
  CasePageRelatoImage,
  CasePageSource,
  CasePageYouTubeVideo,
  CasePageSpotifyEpisode,
  CasePageMediaItem,
  CasePageSections,
  CasePageBlogPost,
} from "@/types/case-page-data";
import { getPersonBySlug } from "@/data/people";

const ROLE_V1_TO_PAGE: Record<CasePersonRef["role"], CasePageEnvolvidoRef["role"]> = {
  witness: "testemunha",
  military: "militar",
  victim: "vitima",
  abductee: "abduzido",
  death: "obito",
};

/** Derive precision from presence of day/month (no stored datePrecision). */
function deriveDatePrecision(t: CaseData["time"]): "exact" | "month" | "year" {
  if (t.day != null) return "exact";
  if (t.month != null) return "month";
  return "year";
}

function buildDateString(c: CaseData): string {
  const { year, month, day } = c.time;
  if (month == null) return `${year}-01-01`;
  const m = String(month).padStart(2, "0");
  if (day == null) return `${year}-${m}-01`;
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function toCasePageObjectItem(o: CaseData["objects"][0]): CasePageObjectItem {
  return {
    tipo: o.type,
    formato: o.format,
    tamanho: o.size,
    material: o.material,
    detalhes: o.detailTags?.length ? [...o.detailTags] : undefined,
  };
}

function toCasePageBeing(e: CaseData["entities"][0]): CasePageBeing {
  return {
    height: e.height,
    appearance: e.appearance,
    race: e.race,
    communication: e.communication,
    behavior: e.behavior,
    clothing: e.clothing?.length ? [...e.clothing] : undefined,
  };
}

export function caseDataToCasePageData(c: CaseData): CasePageData {
  const address: CasePageAddress = {
    placeName: c.location.address.placeName ?? c.location.address.customName,
    street: c.location.address.street,
    neighborhood: c.location.address.neighborhood,
    city: c.location.address.city,
    state: c.location.address.state,
    country: c.location.address.country,
  };

  const objects: CasePageObjectItem[] = c.objects.map(toCasePageObjectItem);
  const object: CasePageObject | undefined =
    objects.length > 0
      ? {
          tipo: [...new Set(objects.map((o) => o.tipo).filter(Boolean))] as string[],
          formato: [...new Set(objects.map((o) => o.formato).filter(Boolean))] as string[],
          tamanho: [...new Set(objects.map((o) => o.tamanho).filter(Boolean))] as string[],
          material: [...new Set(objects.map((o) => o.material).filter(Boolean))] as string[],
          detalhes: [...new Set(objects.flatMap((o) => o.detalhes ?? []).filter(Boolean))] as string[],
        }
      : undefined;

  const beings: CasePageBeing[] = c.entities.map(toCasePageBeing);
  const entity: CasePageEntity | undefined =
    beings.length > 0
      ? {
          raca: [...new Set(beings.map((b) => b.race).filter(Boolean))] as string[],
          aparencia: [...new Set(beings.map((b) => b.appearance).filter(Boolean))] as string[],
          altura: [...new Set(beings.map((b) => b.height).filter(Boolean))] as string[],
          comunicacao: [...new Set(beings.map((b) => b.communication).filter(Boolean))] as string[],
          comportamento: [...new Set(beings.map((b) => b.behavior).filter(Boolean))] as string[],
          clothing: [...new Set(beings.flatMap((b) => b.clothing ?? []).filter(Boolean))] as string[],
        }
      : undefined;

  const envolvidos: CasePageEnvolvidoRef[] = c.envolved.map((ref) => ({
    slug: ref.personSlug,
    role: ROLE_V1_TO_PAGE[ref.role],
    age: ref.age,
    ageRange: ref.ageRange,
    deceased: ref.role === "death" ? undefined : ref.deceased,
  }));

  const relatoImages: CasePageRelatoImage[] = (c.content.casePhotos ?? []).map((p) => ({
    src: p.src,
    caption: p.caption ?? "",
  }));

  const youtubeVideos: CasePageYouTubeVideo[] = (c.content.caseVideos ?? []).map((v) => ({
    url: v.url,
    title: v.title ?? "",
  }));

  const spotifyPodcasts: CasePageSpotifyEpisode[] = (c.content.caseAudios ?? []).map((a) => ({
    url: a.url,
    title: a.title ?? "",
  }));

  const sources: CasePageSource[] = (c.references.external ?? []).map((e) => ({
    url: e.url,
    title: e.pageTitle ?? e.url,
  }));

  const midiaEmbasamento: CasePageMediaItem[] = [
    ...(c.content.caseVideos ?? []).map((v) => ({ url: v.url, type: "youtube" as const, title: v.title })),
    ...(c.content.caseAudios ?? []).map((a) => ({ url: a.url, type: "spotify" as const, title: a.title })),
  ];

  const metaTags = c.seo.metaTags?.length ? c.seo.metaTags : undefined;
  const seo: CasePageSectionSeo = {
    title: c.seo.metaTitle,
    meta_title: c.seo.metaTitle,
    meta_description: c.seo.metaDescription,
    metaTags,
  };

  const sections: CasePageSections = {
    relato: c.report,
    seo,
    envolvidos,
    relatoImages,
    youtube_videos: youtubeVideos,
    spotify_podcasts: spotifyPodcasts,
    midia_embasamento: midiaEmbasamento.length > 0 ? midiaEmbasamento : undefined,
    schema_markup: c.seo.schemaMarkup,
  };

  const blogPosts: CasePageBlogPost[] = (c.references.blogPosts ?? []).map((p, i) => ({
    id: String(i),
    title: p.postName,
    url: p.url,
    publishedAt: new Date().toISOString(),
  }));

  const datePrecision = deriveDatePrecision(c.time);

  return {
    slug: c.slug,
    title: c.caseTitle,
    country: c.location.address.country ?? "BR",
    locationName: c.location.address.customName ?? c.location.address.placeName ?? null,
    address,
    latitude: c.location.coordinates.latitude,
    longitude: c.location.coordinates.longitude,
    heroImageUrl: c.content.heroImage ?? null,
    date: buildDateString(c),
    datePrecision,
    year: c.time.year,
    timeOfDay: c.time.timeOfDay ?? null,
    hynekScale: c.tags.hynekScale,
    phenomenonTags: c.tags.phenomenonTags ?? [],
    environmentTags: c.location.environmentTags ?? [],
    object,
    objects,
    entity,
    beings,
    sections,
    sources,
    blogPosts,
  };
}
