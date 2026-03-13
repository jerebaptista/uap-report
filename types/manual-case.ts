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
  keywords: string[];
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
  /** Escala Hynek (opcional) */
  hynekScale?: HynekScaleType;
  /** Categorias para filtro */
  categories?: CaseCategory[];
  /** Fenômeno, ambiente, credibilidade (enums do Prisma) */
  phenomenonType: "nave" | "luz_no_ceu" | "criatura" | "abducao" | "radar_militar" | "video_foto";
  environmentType: "urbano" | "rural" | "militar" | "oceano";
  credibilityType: "testemunha_civil" | "piloto" | "militar" | "radar";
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
