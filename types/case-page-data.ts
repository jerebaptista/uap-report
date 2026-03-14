/**
 * Contrato de dados da página de caso (UI).
 * Usado com dados locais em app/casos/[slug]/data.ts; quando houver backend/API,
 * o endpoint (ex.: GET /api/casos/:slug) deve retornar exatamente CasePageData.
 */

export interface CasePageSectionSeo {
  title?: string;
  meta_title?: string;
  meta_description?: string;
  slug?: string;
  keywords?: string[];
}

export interface CasePageEnvolvido {
  name: string;
  occupation: string;
  imageUrl?: string;
}

export interface CasePageYouTubeVideo {
  url: string;
  title: string;
  channelTitle?: string;
  viewCount?: number;
  duration?: string;
}

export interface CasePageSpotifyEpisode {
  url: string;
  title: string;
  showName?: string;
  durationFormatted?: string;
  releaseDate?: string;
}

export interface CasePageMediaItem {
  url: string;
  type: "youtube" | "spotify" | "photo";
  label?: string;
  title?: string;
}

export interface CasePageRelatoImage {
  src: string;
  caption: string;
}

export interface CasePageSections {
  relato?: string;
  seo?: CasePageSectionSeo;
  envolvidos?: CasePageEnvolvido[];
  relatoImages?: CasePageRelatoImage[];
  tags?: string[];
  youtube_videos?: CasePageYouTubeVideo[];
  spotify_podcasts?: CasePageSpotifyEpisode[];
  midia_embasamento?: CasePageMediaItem[];
  links_externos?: { url: string; title?: string; label?: string }[];
  schema_markup?: Record<string, unknown>;
}

export interface CasePageSource {
  url: string;
  title: string;
}

export interface CasePagePhoto {
  url: string;
  alt?: string;
  caption?: string;
  label?: string;
  order?: number;
}

export interface CasePageUfologist {
  name: string;
  slug: string;
}

export interface CasePageBlogPost {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  publishedAt: string;
}

export interface CasePageData {
  slug: string;
  title: string;
  summary: string | null;
  locationName: string | null;
  /** Lat/lon para mapa e charts. Fonte única: app/casos/[slug]/data/casos/ */
  latitude?: number | null;
  longitude?: number | null;
  heroImageUrl?: string | null;
  date: string;
  datePrecision: "exact" | "month" | "year";
  year: number;
  phenomenonType: string;
  environmentType: string;
  credibilityType: string;
  hynekScale: string | null;
  categories: string[];
  credibilityScore?: number | null;
  sections: CasePageSections;
  sources: CasePageSource[];
  photos: CasePagePhoto[];
  caseUfologists: { ufologist: CasePageUfologist }[];
  blogPosts: CasePageBlogPost[];
}
