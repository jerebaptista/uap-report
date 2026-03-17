/**
 * Forma do campo `sections` do Case.
 * Cada chave é opcional: se não existir, a seção não se aplica a esse caso.
 * Novas seções = adicionar nova chave aqui e no prompt/UI (sem migration).
 */

export type MediaType = "youtube" | "photo" | "spotify";

export interface TimelineMediaItem {
  url: string;
  type: MediaType;
  title?: string;
}

export interface TimelineItem {
  date: string;
  description: string;
  /** Vídeos/fotos que mostram ou embasam este evento (ex.: reportagem do Fantástico) */
  media?: TimelineMediaItem[];
}

export interface MediaEmbasamentoItem {
  /** Ex.: "Reportagem Fantástico", "Depoimento do coronel X" */
  label: string;
  url: string;
  type: MediaType;
  title?: string;
  /** Trecho do relato que esta mídia embasa */
  snippet?: string;
}

export interface ExternalLink {
  title: string;
  url: string;
}

export interface YouTubeVideoItem {
  url: string;
  title: string;
  channelTitle: string;
  viewCount: number;
  publishedAt: string;
  duration: string;
}

export interface SpotifyEpisodeItem {
  url: string;
  title: string;
  showName: string;
  durationFormatted: string;
  releaseDate: string;
}

export interface CaseSections {
  /** Narrativa principal do caso */
  relato?: string;
  /** Linha do tempo de eventos */
  linha_do_tempo?: TimelineItem[];
  /** Testemunhos reunidos */
  testemunhos?: string;
  /** Descrição das evidências (fotos, vídeos, documentos) */
  evidencias?: string;
  /** Explicações céticas / oficiais / principais */
  explicacoes_ceticas?: string[];
  /** "Explicações oficiais" ou "Principais explicações" para o título da seção */
  label_explicacoes?: string;
  /** Impacto na mídia, cultura, ufologia (omitir se não houver) */
  impacto_cultural?: string;
  /** Análise objetiva */
  analise?: string;
  /** Links externos recomendados */
  links_externos?: ExternalLink[];
  /** Vídeos do YouTube (mais views, recentes, longos) */
  youtube_videos?: YouTubeVideoItem[];
  /** Episódios de podcast no Spotify (recentes, longos) */
  spotify_podcasts?: SpotifyEpisodeItem[];
  /** Mídia que embasa trechos do relato: testemunho → vídeo do depoimento; reportagem → link; etc. */
  midia_embasamento?: MediaEmbasamentoItem[];
  /** Pessoas envolvidas (nome e papel) para exibição; ufólogos também ficam em CaseUfologist */
  pessoas_envolvidas?: { name: string; role: string }[];
  /** SEO: título, meta description, tags. Slug do caso fica só no Case.slug (não duplicar aqui). */
  seo?: {
    title: string;
    meta_description: string;
    /** Título para meta/OG (ex.: página do caso). */
    meta_title?: string;
    tags?: string[];
    alternative_titles?: string[];
  };
  /** Imagens do relato (galeria): src + caption. */
  relatoImages?: Array<{ src: string; caption?: string }>;
  /** Palavras-chave para o componente de busca (não são para SEO). */
  keywords?: string[];
  /** Perguntas frequentes */
  faq?: { question: string; answer: string }[];
  /** Schema.org para rich snippets */
  schema_markup?: Record<string, unknown>;
  /** Testemunhas em destaque: nome + foto para avatar */
  testemunhas_destaque?: { name: string; photoUrl?: string }[];
  /** Ufólogos em destaque: nome + foto para avatar */
  ufologos_destaque?: { name: string; photoUrl?: string }[];
}

/** Chaves para exibir como seções na página (seo/schema_markup ficam só em metadata) */
export const SECTION_KEYS: (keyof CaseSections)[] = [
  "relato",
  "linha_do_tempo",
  "testemunhos",
  "evidencias",
  "explicacoes_ceticas",
  "impacto_cultural",
  "analise",
  "testemunhas_destaque",
  "ufologos_destaque",
  "pessoas_envolvidas",
  "midia_embasamento",
  "faq",
  "links_externos",
  "youtube_videos",
  "spotify_podcasts",
];

/**
 * Mínimo para o relatório ter embasamento: a IA deve sempre preencher estas seções.
 * Se não houver informação nas fontes, usar texto explícito (ex.: "Não consta nas fontes consultadas")
 * ou array vazio. A nota de confiabilidade fica no núcleo do Case.
 */
export const REQUIRED_SECTION_KEYS: (keyof CaseSections)[] = [
  "relato",
  "linha_do_tempo",
  "testemunhos",
  "evidencias",
  "explicacoes_ceticas",
  "analise",
  "links_externos",
];

/** Única seção que pode ser omitida quando não se aplica (ex.: caso sem repercussão) */
export const OPTIONAL_SECTION_KEYS: (keyof CaseSections)[] = ["impacto_cultural"];

export const SECTION_LABELS: Record<keyof CaseSections, string> = {
  relato: "Relato",
  linha_do_tempo: "Linha do tempo",
  testemunhos: "Testemunhos",
  evidencias: "Evidências",
  explicacoes_ceticas: "Explicações céticas",
  label_explicacoes: "Explicações",
  impacto_cultural: "Impacto cultural",
  analise: "Análise",
  midia_embasamento: "Mídia que embasa o relato",
  links_externos: "Links externos",
  youtube_videos: "Vídeos (YouTube)",
  spotify_podcasts: "Podcasts (Spotify)",
  pessoas_envolvidas: "Ufólogos e envolvidos",
  faq: "Perguntas frequentes",
  seo: "SEO",
  schema_markup: "Schema",
  testemunhas_destaque: "Testemunhas",
  ufologos_destaque: "Ufólogos",
  keywords: "Palavras-chave",
  relatoImages: "Imagens do relato",
};

/** Categorias de foto para agrupar na UI */
export const PHOTO_CATEGORY_LABELS: Record<string, string> = {
  testemunha: "Testemunhas",
  evidencia: "Evidências",
  militar: "Militares",
  jornalista: "Jornalistas",
  ufologo: "Ufólogos",
  documento: "Documentos",
  outro: "Outras imagens",
};
