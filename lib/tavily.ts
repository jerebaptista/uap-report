/**
 * Tavily Search — busca na internet para reunir fontes sobre um caso.
 * Docs: https://docs.tavily.com/documentation/api-reference/endpoint/search
 */

const TAVILY_API = "https://api.tavily.com/search";

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score?: number;
}

export interface TavilySearchResponse {
  query: string;
  answer?: string;
  results: TavilyResult[];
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
 * Busca na internet por fontes sobre o caso usando a API Tavily.
 */
export async function searchCaseSources(
  options: SearchCaseOptions
): Promise<TavilySearchResponse> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error("TAVILY_API_KEY não configurada");

  const query = buildTavilyQuery(options);
  const maxResults = Math.min(options.maxResults ?? 15, 20);

  const res = await fetch(TAVILY_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      max_results: maxResults,
      topic: "general",
      include_answer: false,
      include_raw_content: false,
      ...(options.country === "brazil" && { country: "brazil" }),
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Tavily API error ${res.status}: ${err}`);
  }

  return res.json() as Promise<TavilySearchResponse>;
}
