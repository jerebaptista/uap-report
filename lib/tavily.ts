/**
 * Tavily Search — busca na internet para reunir fontes sobre um caso.
 * Docs: https://docs.tavily.com/documentation/api-reference/endpoint/search
 */

const TAVILY_API = "https://api.tavily.com/search";

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  raw_content?: string;
  score?: number;
}

export interface TavilyImage {
  url: string;
  description?: string;
}

export interface TavilySearchResponse {
  query: string;
  answer?: string;
  results: TavilyResult[];
  images?: TavilyImage[];
  response_time: number;
}

export interface SearchCaseOptions {
  /** Nome do caso (ex: "Caso Varginha") */
  nomeCaso: string;
  /** Data aproximada para refinar (ex: "1996") */
  data?: string;
  /** Local para refinar (ex: "Varginha MG Brasil") */
  local?: string;
  /** Máximo de resultados (1–20) */
  maxResults?: number;
  /** Priorizar fontes do Brasil */
  country?: "brazil" | "general";
  /** Incluir conteúdo completo da página (mais tokens, relatório mais completo) */
  includeRawContent?: boolean;
  /** Incluir imagens relacionadas à busca (URLs + descrições para a IA e para Photo) */
  includeImages?: boolean;
}

/**
 * Monta a query de busca para o Tavily a partir do nome do caso e filtros opcionais.
 */
export function buildTavilyQuery(options: SearchCaseOptions): string {
  const { nomeCaso, data, local } = options;
  const parts = [nomeCaso, "UFO", "Brasil", "relato", "caso ufológico"];
  if (data) parts.push(data);
  if (local) parts.push(local);
  return parts.join(" ");
}

/**
 * Gera várias queries para cobrir ângulos diferentes (relato, cronologia, testemunhas, documentos).
 * Maximiza a chance de pegar fontes aceitas por estudiosos.
 */
export function buildTavilyQueryVariants(options: SearchCaseOptions): string[] {
  const { nomeCaso, data, local } = options;
  const base = [nomeCaso, "Brasil"];
  if (data) base.push(data);
  if (local) base.push(local);
  const suffix = base.join(" ");
  return [
    `${nomeCaso} ${suffix} UFO relato completo cronologia`,
    `${nomeCaso} ${suffix} testemunhas depoimentos`,
    `${nomeCaso} ${suffix} documentos oficiais FAB militar`,
    `${nomeCaso} ${suffix} caso ufológico análise pesquisadores`,
  ];
}

/**
 * Chama a API Tavily com uma única query.
 */
async function tavilySearch(
  apiKey: string,
  query: string,
  options: {
    maxResults: number;
    country?: "brazil";
    includeRawContent?: boolean;
    includeImages?: boolean;
  }
): Promise<{ results: TavilyResult[]; images: TavilyImage[] }> {
  const res = await fetch(TAVILY_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      chunks_per_source: 3,
      max_results: options.maxResults,
      topic: "general",
      include_answer: false,
      include_raw_content: options.includeRawContent === true ? "markdown" : false,
      include_images: options.includeImages === true,
      include_image_descriptions: options.includeImages === true,
      ...(options.country === "brazil" && { country: "brazil" }),
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Tavily API error ${res.status}: ${err}`);
  }
  const data = (await res.json()) as TavilySearchResponse & {
    results?: (TavilyResult & { raw_content?: string })[];
    images?: TavilyImage[];
  };
  const results = (data.results ?? []).map((r) => ({
    ...r,
    content: r.raw_content && r.raw_content.length > r.content.length
      ? r.raw_content
      : r.content,
  }));
  const images = data.images ?? [];
  return { results, images };
}

/**
 * Busca na internet por fontes sobre o caso usando a API Tavily.
 */
export async function searchCaseSources(
  options: SearchCaseOptions
): Promise<TavilySearchResponse> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error("TAVILY_API_KEY não configurada");

  const query = buildTavilyQuery(options);
  const maxResults = Math.min(options.maxResults ?? 15, 20);

  const { results, images } = await tavilySearch(apiKey, query, {
    maxResults,
    country: options.country,
    includeRawContent: options.includeRawContent ?? false,
    includeImages: options.includeImages ?? false,
  });

  return {
    query,
    results,
    images,
    response_time: 0,
  };
}

const MAX_TOTAL_RESULTS = 25;
const MAX_TOTAL_WITH_RAW = 12;

/**
 * Busca com MÚLTIPLAS queries para máximo de referências (cronologia, testemunhas, documentos, análise).
 * Se includeRawContent: true, usa menos fontes mas com conteúdo completo da página (relatório mais longo).
 */
export async function searchCaseSourcesDeep(
  options: SearchCaseOptions
): Promise<TavilySearchResponse> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error("TAVILY_API_KEY não configurada");

  const useRaw = options.includeRawContent === true;
  const maxTotal = useRaw ? MAX_TOTAL_WITH_RAW : MAX_TOTAL_RESULTS;
  const variants = buildTavilyQueryVariants(options);
  const seen = new Set<string>();
  const all: TavilyResult[] = [];
  const perQuery = useRaw ? 4 : Math.min(10, Math.ceil(maxTotal / variants.length));

  const allImages: TavilyImage[] = [];
  for (const query of variants) {
    if (all.length >= maxTotal) break;
    const { results, images } = await tavilySearch(apiKey, query, {
      maxResults: perQuery,
      country: options.country ?? "brazil",
      includeRawContent: useRaw,
      includeImages: options.includeImages ?? false,
    });
    for (const r of results) {
      const key = r.url.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(r);
      if (all.length >= maxTotal) break;
    }
    if (images.length) allImages.push(...images);
  }

  const seenImg = new Set<string>();
  const imagesDeduped = allImages.filter((img) => {
    const k = img.url.toLowerCase();
    if (seenImg.has(k)) return false;
    seenImg.add(k);
    return true;
  });

  return {
    query: options.nomeCaso,
    results: all,
    images: imagesDeduped,
    response_time: 0,
  };
}
