/**
 * V1 schema for cases and people (local store).
 * Structure: CASE, SEO, LOCAL, TIME, OBJECT, ENTITIES, ENVOLVED, TAGS, REFERENCES, CONTENT.
 * People (involved + ufologists) in separate store; role per case.
 */

// ——— People store (involved + ufologists) ———
export type PersonType = "involved" | "ufologist";

/** Occupation = profession (e.g. funcionario_hospitalar, ufologo). Keys from witness.occupation i18n. */
export interface Person {
  slug: string;
  name: string;
  type: PersonType;
  /** Profession / job (occupation). Not role in case. */
  occupation?: string;
  profilePic?: string;
  sex?: "female" | "male";
  description?: string;
  externalLinks?: { url: string; title?: string }[];
}

/** Case person role: witness, military, victim, abductee, death (óbito no caso — sem contar também como vítima). */
export type CasePersonRole = "witness" | "military" | "victim" | "abductee" | "death";

/** Faixa etária quando a idade exata não é conhecida. */
export type CasePersonAgeRange = "crianca" | "jovem" | "adulto" | "idoso";

export interface CasePersonRef {
  personSlug: string;
  role: CasePersonRole;
  age?: number;
  /** Faixa etária quando não há idade exata (adulto, criança, jovem, idoso). */
  ageRange?: CasePersonAgeRange;
  /** Legado: vítima que veio a óbito. Preferir role "death" em vez de victim + deceased. */
  deceased?: boolean;
}

// ——— Location ———
export interface CaseLocationAddress {
  /** Name at the time of the event (e.g. old hospital name). */
  customName?: string;
  /** Current place name (e.g. from API). */
  placeName?: string;
  street?: string;
  number?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export interface CaseLocation {
  address: CaseLocationAddress;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  environmentTags?: string[];
}

// ——— Time (dateISO built from day/month/year for filtering; UI shows what is present) ———
export interface CaseTime {
  day?: number | null;
  month?: number | null;
  year: number;
  /** Hour 0–23. */
  timeOfDay?: number | null;
}

// ——— Object (per case; list) ———
export interface CaseObjectItem {
  /** Tipo/categoria do objeto (ex.: prato_disco, sino_pera). Keys em object-tags OBJECT_TIPO_ORDER. */
  type?: string;
  /** Formato/forma (ex.: ovalado, sino_pera). Keys em object-tags OBJECT_FORMATO_ORDER. */
  format?: string;
  size?: string;
  material?: string;
  /** Detalhes adicionais (ex.: cupula_transparente). Keys em object-tags OBJECT_DETALHES_ORDER. */
  detailTags?: string[];
}

// ——— Entity/being (per case; list; appearance instead of sex) ———
export interface CaseEntityItem {
  race?: string;
  appearance?: string;
  height?: string;
  /** Vestuário (ex.: vestido, capa, capuz). Múltiplos itens por ser. */
  clothing?: string[];
  communication?: string;
  behavior?: string;
}

// ——— Case tags ———
export interface CaseTags {
  hynekScale: string | null;
  phenomenonTags: string[];
}

// ——— SEO ———
export interface CaseSeo {
  metaTitle: string;
  metaDescription: string;
  /** Única lista: Google, rich results (schema) e busca interna. */
  metaTags?: string[];
  schemaMarkup?: Record<string, unknown>;
}

// ——— References ———
export interface CaseReferences {
  external?: { url: string; pageTitle?: string }[];
  social?: {
    spotifyLinks?: { url: string; title?: string }[];
    youtubeLinks?: { url: string; title?: string }[];
  };
  blogPosts?: { postName: string; url: string }[];
}

// ——— Content (media) ———
export interface CaseContent {
  heroImage?: string | null;
  casePhotos?: { src: string; caption?: string }[];
  caseVideos?: { url: string; title?: string }[];
  caseAudios?: { url: string; title?: string }[];
}

// ——— Case (main entity) ———
export interface CaseData {
  slug: string;
  caseTitle: string;
  report: string;
  seo: CaseSeo;
  location: CaseLocation;
  time: CaseTime;
  content: CaseContent;
  ufologistSlugs?: string[];
  references: CaseReferences;
  objects: CaseObjectItem[];
  entities: CaseEntityItem[];
  envolved: CasePersonRef[];
  tags: CaseTags;
}
