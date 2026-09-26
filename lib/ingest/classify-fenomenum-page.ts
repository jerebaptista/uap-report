/**
 * Classifica páginas Fenomenum para inventário lean.
 * Evita gastar scrape/agente em entrevista, índice, mídia e artigo geral.
 */

export type FenomenumPageKind =
  | "ocorrencia"
  | "serie_onda"
  | "entrevista"
  | "indice_midia"
  | "artigo_geral"
  | "unknown";

export interface PageClassifyInput {
  url: string;
  title?: string | null;
  text?: string | null;
}

export interface PageClassifyResult {
  kind: FenomenumPageKind;
  confidence: number;
  reasons: string[];
}

const UF =
  "(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)";

/** Slugs claramente meta / não-ocorrência. */
const SLUG_ENTREVISTA = /^(entrevista-|chupa-chupa1[2-6]$)/i;
const SLUG_INDICE =
  /^(filmes-|documentarios-|reportagens-|boletins-|chupa-chupa1[018]$|chupa-chupa11$)/i;
const SLUG_SERIE =
  /^(caso-chupa-chupa|chupa-chupa\d*|operacao-prato|colares-ontem)/i;
const SLUG_OCORRENCIA_HINT =
  /^(caso-|abducao-|avistamento-|contato-|aterrissagem-|pouso-|sequestro-|luzes-|objeto-|esfera-|triangulo-|disco-|fenomeno-)/i;
const SLUG_ARTIGO_GERAL =
  /^(a-forca-aerea|brasil-e-novamente|astrofisico|exoplaneta|apollo|nasa|astronauta|cometa|falece-|previsao-|hawking|congresso|ultimas-vagas|5-000|2026-sera|3-i-atlas|amostras-lunares|a-africa|a-busca-por|a-analise|a-arte-como|a-assustadora|a-batalha-de|a-besta-de)/i;

const TITLE_ENTREVISTA = /\bentrevista\b/i;
const TITLE_INDICE =
  /\b(filmes?|document[aá]rios?|reportagens?|boletins?|depoimentos|menu|assista)\b/i;
const TITLE_SERIE =
  /\b(onda|chupa[-\s]?chupa|opera[cç][aã]o\s+prato|conjunto de ocorr)/i;
const TITLE_OCORRENCIA =
  /\b(caso|abdu[cç][aã]o|avistamento|contato|aterrissagem|pouso|sequestro|ocorr[eê]ncia)\b/i;
const TITLE_COM_UF = new RegExp(`\\(${UF}\\)|\\b${UF}\\b`, "i");

function slugFromUrl(url: string): string {
  try {
    return new URL(url).pathname.replace(/\/$/, "").split("/").pop() || "";
  } catch {
    return url.replace(/\/$/, "").split("/").pop() || "";
  }
}

/**
 * Classificação leve (URL + título + início do texto).
 * Preferir `ocorrencia` só quando há sinal de evento pontual.
 */
export function classifyFenomenumPage(input: PageClassifyInput): PageClassifyResult {
  const slug = slugFromUrl(input.url);
  const title = (input.title || "").trim();
  const textHead = (input.text || "").slice(0, 800);
  const blob = `${slug}\n${title}\n${textHead}`;
  const reasons: string[] = [];

  // Ordem: meta primeiro (mais específico)
  if (SLUG_ENTREVISTA.test(slug) || TITLE_ENTREVISTA.test(title)) {
    reasons.push("padrão entrevista");
    return { kind: "entrevista", confidence: 0.92, reasons };
  }
  if (SLUG_INDICE.test(slug) || (TITLE_INDICE.test(title) && !TITLE_OCORRENCIA.test(title))) {
    reasons.push("padrão índice/mídia/depoimentos");
    return { kind: "indice_midia", confidence: 0.88, reasons };
  }
  if (
    /filmes e document/i.test(title) ||
    /conheça este caso mais detalhadamente acessando nosso menu/i.test(textHead)
  ) {
    reasons.push("hub de links / menu da série");
    return { kind: "indice_midia", confidence: 0.9, reasons };
  }

  // Série/onda (exceto páginas de ocorrência pontual dentro da série, ex. ilha do caranguejo)
  const looksLikeSingleEvent =
    SLUG_OCORRENCIA_HINT.test(slug) ||
    TITLE_OCORRENCIA.test(title) ||
    TITLE_COM_UF.test(title) ||
    /\b(no dia|em \d{1,2} de |ocorrido em|ocorreu em|data e hora)\b/i.test(textHead);

  if (SLUG_SERIE.test(slug) || TITLE_SERIE.test(title) || TITLE_SERIE.test(textHead)) {
    // chupa-chupa1 = Ilha do Caranguejo → ocorrência
    if (/^chupa-chupa1$/i.test(slug) || /ilha do caranguejo/i.test(title)) {
      reasons.push("série chupa mas episódio pontual (Ilha do Caranguejo)");
      return { kind: "ocorrencia", confidence: 0.85, reasons };
    }
    if (!looksLikeSingleEvent || /^caso-chupa-chupa/i.test(slug) || /^chupa-chupa\d+$/i.test(slug)) {
      reasons.push("onda/série multi-evento");
      return { kind: "serie_onda", confidence: 0.8, reasons };
    }
  }

  if (SLUG_ARTIGO_GERAL.test(slug) && !looksLikeSingleEvent) {
    reasons.push("artigo geral / notícia / efeméride");
    return { kind: "artigo_geral", confidence: 0.75, reasons };
  }

  // Noite Oficial = evento datado (mesmo multiestado)
  if (/noite-oficial|noite oficial/i.test(blob)) {
    reasons.push("Noite Oficial (evento datado)");
    return { kind: "ocorrencia", confidence: 0.85, reasons };
  }

  if (SLUG_OCORRENCIA_HINT.test(slug) || (TITLE_OCORRENCIA.test(title) && TITLE_COM_UF.test(title))) {
    reasons.push("slug/título de ocorrência");
    return { kind: "ocorrencia", confidence: 0.88, reasons };
  }

  if (TITLE_OCORRENCIA.test(title) && looksLikeSingleEvent) {
    reasons.push("título caso + sinal de data no texto");
    return { kind: "ocorrencia", confidence: 0.78, reasons };
  }

  if (TITLE_COM_UF.test(title) && /avist|abduc|caso|contato|ufo|ovni/i.test(blob)) {
    reasons.push("UF no título + tema ufológico");
    return { kind: "ocorrencia", confidence: 0.72, reasons };
  }

  // Varginha páginas irmãs = ocorrência (mesmo caso)
  if (/caso-varginha/i.test(slug)) {
    reasons.push("Caso Varginha");
    return { kind: "ocorrencia", confidence: 0.9, reasons };
  }

  if (SLUG_ARTIGO_GERAL.test(slug)) {
    reasons.push("fallback artigo geral");
    return { kind: "artigo_geral", confidence: 0.6, reasons };
  }

  reasons.push("sem sinal forte");
  return { kind: "unknown", confidence: 0.4, reasons };
}

/** Tipos que entram no inventário lean de casos pontuais. */
export function isLeanCandidateKind(kind: FenomenumPageKind): boolean {
  return kind === "ocorrencia";
}
