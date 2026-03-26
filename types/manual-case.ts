/**
 * Estrutura para criar/editar um caso manualmente (MVP sem Tavily/IA).
 */

import type { HynekScaleType } from "./index";
import type { CaseCategory } from "./index";

export interface ManualCaseSource {
  url: string;
  title?: string;
}

export interface ManualCasePhoto {
  url: string;
  alt?: string;
  caption?: string;
  category?: string;
  label?: string;
}

export interface ManualCaseMediaLink {
  url: string;
  title?: string;
  type: "youtube" | "spotify" | "photo" | "link";
}

export interface ManualCaseSEO {
  title: string;
  meta_description: string;
  /** Título para SEO/OG (ex.: meta_title da página do caso). */
  meta_title?: string;
  /** Meta tags: Google e busca interna (única fonte). */
  metaTags: string[];
  slug?: string;
}

export interface ManualCaseInput {
  /** Nome do caso */
  name: string;
  /** Descrição/resumo (texto livre) */
  description: string;
  /** Cidade e estado; opcional: rua ou nome do local */
  locationName: string;
  /** Latitude para o mapa */
  latitude: number;
  /** Longitude para o mapa */
  longitude: number;
  /** Data: YYYY-MM-DD ou YYYY-MM ou só ano YYYY */
  date: string;
  /** Mês (1–12); extraído da data ou informado */
  month?: number | null;
  /** Dia (1–31); extraído da data ou informado */
  day?: number | null;
  /** Hora do dia (0–23) */
  timeOfDay?: number | null;
  /** Escala Hynek (opcional) */
  hynekScale?: HynekScaleType;
  /** Objeto(s) avistado(s): formato, tamanho, material, comportamento (arrays) */
  object?: { formato?: string[]; tamanho?: string[]; material?: string[]; comportamento?: string[] };
  /** Entidade/ser(es): raça, aparencia, altura, comunicacao, comportamento (arrays) */
  entity?: { raca?: string[]; aparencia?: string[]; altura?: string[]; comunicacao?: string[]; comportamento?: string[] };
  /** Seres avistados (um por item); para sync com CaseBeing */
  beings?: Array<{ height?: string; appearance?: string; race?: string; sex?: string; behavior?: string; communication?: string }>;
  /** Tags de fenômeno (ex.: pouso, objeto_voador, humanoide) */
  phenomenonTags?: string[];
  /** Tags de ambiente (ex.: zona_rural, hospital, urbano) */
  environmentTags?: string[];
  /** Endereço (cidade/estado para stats por estado e cidade) */
  address?: { city?: string; state?: string };
  /** URL da imagem de capa do caso (hero). */
  heroImageUrl?: string | null;
  /** Pasta de fotos em public/casos (ex.: maria-cintra). Usado quando relatoImages não vem preenchido. */
  photosFolder?: string | null;
  /** Imagens do relato (src + caption). Sobrescreve lista derivada de photosFolder. */
  relatoImages?: Array<{ src: string; caption?: string }>;
  /** Categorias para filtro */
  categories?: CaseCategory[];
  /** SEO */
  seo: ManualCaseSEO;
  /** Nomes dos ufólogos/pesquisadores (serão criados ou vinculados por nome) */
  ufologists?: string[];
  /** Fotos e links de mídia (YouTube, Spotify) */
  media?: {
    photos?: ManualCasePhoto[];
    links?: ManualCaseMediaLink[];
  };
  /** URLs de fontes/artigos */
  sources?: ManualCaseSource[];
  /** Publicar ao criar (publishedAt) */
  published?: boolean;
}
