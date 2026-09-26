/**
 * Campos extraídos de uma fonte web (antes do upsert no Prisma).
 * Resumo/texto são síntese factual — nunca cópia literal do artigo.
 */
export type IngestSourceKind = "fenomenum" | "other";

export interface ScrapedPage {
  url: string;
  title: string;
  publishedAt: string | null;
  categories: string[];
  /** Texto limpo do artigo (entrada do LLM). */
  text: string;
  sourceKind: IngestSourceKind;
  scrapedAt: string;
}

export interface ExtractedCase {
  title: string;
  /** Slug sugerido kebab-case (sem prefixo caso- obrigatório). */
  slug: string;
  /** Data da ocorrência: YYYY-MM-DD | YYYY-MM | YYYY | null se desconhecida */
  occurrenceDate: string | null;
  timeOfDayHour: number | null;
  locationName: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  hynekScale: string | null;
  periodOfDay: "dia" | "noite" | "crepusculo" | null;
  witnessCount: number | null;
  independentWitnesses: boolean | null;
  objectDescription: string | null;
  objectBehavior: string | null;
  beingsDescription: string | null;
  evidenceTypes: string[];
  caseStatus: "nao_explicado" | "explicado" | "debunkado" | "controverso" | null;
  /** Resumo curto original (1–3 frases), síntese — não copiar o site. */
  shortSummary: string;
  /** Relato jornalístico curto (parágrafos), síntese própria. */
  journalisticSummary: string;
  phenomenonTags: string[];
  environmentTags: string[];
  confidence: number;
  extractionNotes: string | null;
}

export interface MatchCandidate {
  caseId: string;
  slug: string;
  title: string;
  score: number;
  reason: string;
}

export type MatchDecision =
  | { kind: "new" }
  | { kind: "likely_duplicate"; candidates: MatchCandidate[] }
  | { kind: "possible_match"; candidates: MatchCandidate[] };

export interface IngestResult {
  scraped: ScrapedPage;
  extracted: ExtractedCase | null;
  match: MatchDecision | null;
  error?: string;
}

/**
 * Inventário enxuto (mapa + dedup). Sem relato editorial.
 * Fase 1 do backfill — depois enriquece com ExtractedCase completo.
 */
export type LeanInventoryStatus =
  | "queued"
  | "scraped"
  | "lean_extracted"
  | "upserted"
  | "skipped_not_br"
  | "skipped_no_coords"
  | "error";

export interface LeanCaseInventory {
  sourceUrl: string;
  /** Nome do caso */
  name: string;
  slug: string;
  /** Data da ocorrência: YYYY-MM-DD | YYYY-MM | YYYY | null */
  occurrenceDate: string | null;
  /** Hora local 0–23, se conhecida */
  timeOfDayHour: number | null;
  /** Texto livre da hora, se o artigo disser "por volta das 22h" sem hora exata */
  timeNote: string | null;
  locationName: string | null;
  city: string | null;
  state: string | null;
  /** Sempre BR neste inventário filtrado */
  country: "BR";
  latitude: number | null;
  longitude: number | null;
  confidence: number;
  extractionNotes: string | null;
  status: LeanInventoryStatus;
  updatedAt: string;
}

/** Tipo de página Fenomenum (filtra o que entra no lean de ocorrência). */
export type FenomenumPageKind =
  | "ocorrencia"
  | "serie_onda"
  | "entrevista"
  | "indice_midia"
  | "artigo_geral"
  | "unknown";

export interface FenomenumQueueFile {
  source: "fenomenum" | "fenomenum-wayback";
  createdAt: string;
  updatedAt: string;
  method?: string;
  stats?: Record<string, unknown>;
  waybackNote?: string;
  urls: Array<{
    url: string;
    /** Snapshot Wayback para leitura futura (site original pode estar fora). */
    waybackUrl?: string;
    snapshotTimestamp?: string;
    status: LeanInventoryStatus;
    lastError?: string;
    /** Classificação de página (lote 2+). */
    pageKind?: FenomenumPageKind;
    pageKindConfidence?: number;
    pageKindReasons?: string[];
  }>;
  inventory: LeanCaseInventory[];
}
