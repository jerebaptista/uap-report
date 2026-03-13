/**
 * Estrutura do relatório gerado por IA (resposta JSON do LLM).
 * Alinhado aos campos do modelo Case no Prisma.
 */

export type PhenomenonType =
  | "nave"
  | "luz_no_ceu"
  | "criatura"
  | "abducao"
  | "radar_militar"
  | "video_foto";

export type EnvironmentType = "urbano" | "rural" | "militar" | "oceano";

export type CredibilityType =
  | "testemunha_civil"
  | "piloto"
  | "militar"
  | "radar";

export type MediaType = "youtube" | "photo" | "spotify";

export interface TimelineMediaItem {
  url: string;
  type: MediaType;
  title?: string;
}

export interface TimelineItem {
  date: string; // "1996-01-20" ou "Janeiro de 1996"
  description: string;
  media?: TimelineMediaItem[];
}

export interface MediaEmbasamentoItem {
  label: string;
  url: string;
  type: MediaType;
  title?: string;
  snippet?: string;
}

export interface InvolvedPerson {
  name: string;
  role: string; // "ufólogo", "militar", "jornalista", "testemunha", etc.
}

export interface CategorizedImage {
  url: string;
  category: "testemunha" | "evidencia" | "militar" | "jornalista" | "ufologo" | "documento" | "outro";
  label?: string;
}

export interface ExternalLink {
  title: string;
  url: string;
}

export interface CaseReportFromAI {
  /** Nome do caso */
  titulo: string;
  /** Data do evento (YYYY-MM-DD quando possível) */
  data: string;
  /** Cidade, estado, país */
  local: string;
  /** Latitude (ex: -21.5514) */
  latitude: number;
  /** Longitude (ex: -45.4303) */
  longitude: number;
  /** Categorias inferidas do relato */
  phenomenonType: PhenomenonType;
  environmentType: EnvironmentType;
  credibilityType: CredibilityType;
  /** Resumo em 2–4 frases (obrigatório) */
  resumo: string;
  /** Narrativa principal do caso (obrigatório) */
  relato: string;
  /** Nota de 0 a 10 */
  notaConfiabilidade: number;
  /** Lista de fontes usadas (para criar registros Source) */
  fontes: Array<{ title: string; url: string }>;
  /** Mínimo para embasamento: sempre preencher; se não houver nas fontes, usar placeholder ou [] */
  linhaDoTempo: TimelineItem[];
  testemunhos: string;
  evidencias: string;
  explicacoesCeticas: string[];
  analise: string;
  linksExternos: ExternalLink[];
  /** Única seção opcional */
  impactoCultural?: string;
  /** Pessoas envolvidas no caso (ufólogos, militares, jornalistas, testemunhas) */
  involvedPeople?: InvolvedPerson[];
  /** Mídia que embasa trechos do relato (vídeo do depoimento, reportagem, etc.) */
  midiaEmbasamento?: MediaEmbasamentoItem[];
  /** Imagens categorizadas (só quando há IMAGENS na busca); URL deve bater com as listadas nas fontes */
  imagensCategorizadas?: CategorizedImage[];
}
