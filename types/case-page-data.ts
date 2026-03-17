/**
 * Contrato de dados da página de caso (UI).
 * Estrutura organizada: SEO, local, tempo, tags, fotos, links.
 * Quando houver backend/API, o endpoint deve retornar CasePageData (ou equivalente).
 */

// ——— SEO ———
export interface CasePageSectionSeo {
  title?: string;
  meta_title?: string;
  meta_description?: string;
  /** Tags para SEO. */
  tags?: string[];
  /** Palavras-chave (ex.: para ManualCaseSEO). */
  keywords?: string[];
}

// ——— Envolvidos ———
export interface CasePageEnvolvidoFonte {
  url: string;
  title: string;
}

export interface CasePageEnvolvido {
  name: string;
  /** testemunha | ufologo | militar | jornalista | pesquisador | outro */
  occupation: string;
  imageUrl?: string;
  slug?: string;
  description?: string;
  /** Sexo (ex.: para gráficos: "quantidade de testemunhas femininas"). */
  sex?: "feminino" | "masculino";
  /** Idade na época do fato (ex.: Maria Cintra 56). */
  age?: number;
  /** Faixa etária quando não há idade exata (adulto, criança, jovem, idoso). */
  ageRange?: string;
  fontes?: CasePageEnvolvidoFonte[];
}

/** Role in this case (abduzido, testemunha, militar, vitima, outro). Display keys for UI labels. */
export type CasePageEnvolvidoRole = "abduzido" | "testemunha" | "militar" | "vitima" | "outro";

export interface CasePageEnvolvidoRef {
  slug: string;
  role?: CasePageEnvolvidoRole;
  /** Age at time of event (per case). */
  age?: number;
  /** Faixa etária quando não há idade exata (adulto, criança, jovem, idoso). */
  ageRange?: string;
  /** When role is victim: whether the victim is deceased. */
  deceased?: boolean;
}

// ——— Links (YouTube, Spotify, fontes, externos) ———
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

export interface CasePageSource {
  url: string;
  title: string;
}

export interface CasePageExternalLink {
  url: string;
  title?: string;
  label?: string;
}

// ——— Local (endereço + coordenadas) ———
export interface CasePageAddress {
  /** CEP (opcional). */
  cep?: string;
  /** Nome do lugar (ex.: CAIS Clemente Ferreira). */
  placeName?: string;
  /** Logradouro (rua, estrada, avenida). */
  street?: string;
  /** Bairro ou região (ex.: Zona Rural). */
  neighborhood?: string;
  city?: string;
  /** UF (ex.: SP, RJ). */
  state?: string;
  /** País (ISO 3166-1 alpha-2, ex.: BR). */
  country?: string;
  complement?: string;
}

// ——— Tempo (data e hora do ocorrido) ———
export interface CasePageTime {
  /** Data em ISO (YYYY-MM-DD ou YYYY-MM-01). */
  date: string;
  /** Precisão: exact | month | year. */
  datePrecision: "exact" | "month" | "year";
  year: number;
  /** Mês 1–12 (opcional, derivável de date). */
  month?: number;
  /** Dia 1–31 (opcional, derivável de date). */
  day?: number;
  /** Hora 0–23 (opcional). */
  hour?: number | null;
}

// ——— Fotos ———
export interface CasePageRelatoImage {
  src: string;
  caption: string;
}

/** Pasta de fotos: public/casos/<photosFolder>. */
export type CasePagePhotosFolder = string;

// ——— Tags por categoria (fenômeno, ambiente, objeto, entidade) ———
export interface CasePageObject {
  tipo?: string[];
  formato?: string[];
  tamanho?: string[];
  material?: string[];
  comportamento?: string[];
  detalhes?: string[];
}

/** Um objeto avistado no caso. Um caso pode ter vários objetos; quantidade = objects.length. */
export interface CasePageObjectItem {
  tipo?: string;
  formato?: string;
  tamanho?: string;
  material?: string;
  comportamento?: string;
  /** Detalhes adicionais (ex.: cupula_transparente). */
  detalhes?: string[];
}

export interface CasePageEntity {
  raca?: string[];
  aparencia?: string[];
  altura?: string[];
  comunicacao?: string[];
  comportamento?: string[];
  clothing?: string[];
}

// ——— Seres (entidades avistadas no caso) ———
/** Um ser/entidade avistado no caso. Um caso pode ter vários seres, cada um com altura, aparência, etc. */
export interface CasePageBeing {
  /** Altura (ex.: "1,70 m", slug "1_70m"). */
  height?: string;
  /** Aparência (ex.: "feminina", "humanoide"). */
  appearance?: string;
  /** Raça/tipo (ex.: "nordico", "cinza", "reptiliano"). */
  race?: string;
  /** Sexo do ser (ex.: "masculino", "feminino"). */
  sex?: "masculino" | "feminino";
  /** Comportamento (ex.: "calmo", "agressivo"). */
  behavior?: string;
  /** Comunicação (ex.: "telepatica", "verbal_limitada", "sem_comunicacao", "inteligivel"). */
  communication?: string;
  /** Vestuário (ex.: vestido, capa, capuz). Múltiplos itens por ser. */
  clothing?: string[];
  /** Outros atributos livres. */
  attributes?: Record<string, string>;
}

// ——— Conteúdo (relato, keywords, envolvidos, mídia) ———
export interface CasePageSections {
  relato?: string;
  seo?: CasePageSectionSeo;
  envolvidos?: CasePageEnvolvidoRef[];
  relatoImages?: CasePageRelatoImage[];
  keywords?: string[];
  youtube_videos?: CasePageYouTubeVideo[];
  spotify_podcasts?: CasePageSpotifyEpisode[];
  midia_embasamento?: CasePageMediaItem[];
  links_externos?: CasePageExternalLink[];
  schema_markup?: Record<string, unknown>;
}

export interface CasePageBlogPost {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  publishedAt: string;
}

// ——— Caso (estrutura plana para a UI; compatível com app atual) ———
export interface CasePageData {
  slug: string;
  title: string;
  country: string;
  locationName: string | null;
  address?: CasePageAddress;
  latitude?: number | null;
  longitude?: number | null;
  heroImageUrl?: string | null;
  date: string;
  datePrecision: "exact" | "month" | "year";
  year: number;
  /** Hora 0–23. */
  timeOfDay?: number | null;
  hynekScale: string | null;
  phenomenonTags?: string[];
  environmentTags?: string[];
  /** Tags agregadas do(s) objeto(s) — para filtros; pode ser derivado de objects. */
  object?: CasePageObject;
  /** Lista de objetos avistados no caso (formato, tamanho, material, etc.). Quantidade = objects.length. */
  objects?: CasePageObjectItem[];
  /** Tags agregadas do(s) ser(es) — para filtros; pode ser derivado de beings. */
  entity?: CasePageEntity;
  /** Lista de seres/entidades avistados no caso (altura, aparência, etc.). Quantidade = beings.length. */
  beings?: CasePageBeing[];
  credibilityScore?: number | null;
  sections: CasePageSections;
  sources: CasePageSource[];
  photosFolder?: CasePagePhotosFolder;
  blogPosts: CasePageBlogPost[];
}
