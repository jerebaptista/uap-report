/**
 * Geração de relatório de caso por IA:
 * 1. Recebe nome do caso (+ data/local opcionais)
 * 2. Tavily busca fontes
 * 3. OpenAI gera relatório estruturado (JSON) com base nas fontes
 * 4. Retorna objeto para salvar no banco (Case + Sources)
 */

import OpenAI from "openai";
import { searchCaseSources } from "./tavily";
import type { CaseReportFromAI } from "@/types/case-report";

const PHENOMENON_VALUES: CaseReportFromAI["phenomenonType"][] = [
  "nave",
  "luz_no_ceu",
  "criatura",
  "abducao",
  "radar_militar",
  "video_foto",
];
const ENVIRONMENT_VALUES: CaseReportFromAI["environmentType"][] = [
  "urbano",
  "rural",
  "militar",
  "oceano",
];
const CREDIBILITY_VALUES: CaseReportFromAI["credibilityType"][] = [
  "testemunha_civil",
  "piloto",
  "militar",
  "radar",
];

export interface GenerateCaseReportInput {
  nomeCaso: string;
  data?: string;
  local?: string;
}

export interface GenerateCaseReportResult {
  report: CaseReportFromAI;
  tavilyResultsCount: number;
}

function buildContextFromTavily(results: { title: string; url: string; content: string }[]): string {
  return results
    .map((r, i) => {
      return `[Fonte ${i + 1}] ${r.title}\nURL: ${r.url}\n${r.content}`;
    })
    .join("\n\n---\n\n");
}

function buildPrompt(
  nomeCaso: string,
  data: string | undefined,
  local: string | undefined,
  context: string
): string {
  return `Você é um pesquisador de ufologia. Com base NAS SEGUINTES FONTES da internet, elabore um relatório completo e objetivo sobre o caso "${nomeCaso}".${data ? ` Data de referência: ${data}.` : ""}${local ? ` Local: ${local}.` : ""}

Regras:
- Use APENAS informações que apareçam nas fontes abaixo. Se algo não estiver nas fontes, não invente.
- Para cada afirmação importante, cite a fonte no texto no formato [Fonte N].
- Ao final, liste todas as fontes utilizadas com título e URL exata.
- Escreva em português do Brasil.
- Seja objetivo e factual; evite sensacionalismo.
- Para latitude/longitude: use coordenadas reais do local se conhecidas, senão estime com base na cidade/região.
- Para phenomenonType use exatamente um de: ${PHENOMENON_VALUES.join(", ")}.
- Para environmentType use exatamente um de: ${ENVIRONMENT_VALUES.join(", ")}.
- Para credibilityType use exatamente um de: ${CREDIBILITY_VALUES.join(", ")}.
- MÍNIMO PARA EMBASAMENTO: o relatório deve SEMPRE incluir relato, linhaDoTempo, testemunhos, evidencias, explicacoesCeticas, analise, linksExternos e notaConfiabilidade. Se as fontes não trouxerem informação para alguma delas, use "Não consta nas fontes consultadas" (texto) ou [] (listas). Assim o relatório mantém estrutura completa.
- OPCIONAL: impactoCultural — inclua só se houver repercussão/mídia/cultura nas fontes; caso contrário omita ou deixe string vazia.

FONTES:

${context}

Responda SOMENTE com um JSON válido, sem markdown e sem texto antes/depois. Campos obrigatórios (núcleo + mínimo do relatório): titulo, data, local, latitude, longitude, phenomenonType, environmentType, credibilityType, resumo, notaConfiabilidade, fontes, relato, linhaDoTempo, testemunhos, evidencias, explicacoesCeticas, analise, linksExternos. Opcional: impactoCultural.

{
  "titulo": "string",
  "data": "YYYY-MM-DD ou ano",
  "local": "Cidade, Estado, País",
  "latitude": number,
  "longitude": number,
  "phenomenonType": "um dos valores listados",
  "environmentType": "um dos valores listados",
  "credibilityType": "um dos valores listados",
  "resumo": "2 a 4 frases",
  "notaConfiabilidade": number entre 0 e 10,
  "fontes": [{"title": "string", "url": "string"}],
  "relato": "narrativa principal (obrigatório)",
  "linhaDoTempo": [{"date": "string", "description": "string"}],
  "testemunhos": "texto (obrigatório; se não houver: 'Não consta nas fontes consultadas')",
  "evidencias": "texto (obrigatório; se não houver: 'Não consta nas fontes consultadas')",
  "explicacoesCeticas": ["string"] (obrigatório; pode ser []),
  "analise": "texto (obrigatório)",
  "linksExternos": [{"title": "string", "url": "string"}] (obrigatório; pode ser []),
  "impactoCultural": "texto (opcional; omitir se não houver)"
}`;
}

/**
 * Gera o relatório: busca fontes no Tavily e pede à OpenAI um JSON estruturado.
 */
export async function generateCaseReport(
  input: GenerateCaseReportInput
): Promise<GenerateCaseReportResult> {
  const { nomeCaso, data, local } = input;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada");

  const tavilyResponse = await searchCaseSources({
    nomeCaso,
    data,
    local,
    maxResults: 15,
    country: "brazil",
  });

  if (!tavilyResponse.results?.length) {
    throw new Error("Tavily não retornou nenhuma fonte. Tente outro nome ou filtros.");
  }

  const context = buildContextFromTavily(tavilyResponse.results);
  const prompt = buildPrompt(nomeCaso, data, local, context);

  const openai = new OpenAI({ apiKey });
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.3,
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("OpenAI não retornou conteúdo");

  let report: CaseReportFromAI;
  try {
    report = JSON.parse(raw) as CaseReportFromAI;
  } catch {
    throw new Error("Resposta da IA não é JSON válido: " + raw.slice(0, 200));
  }

  const required = [
    report.titulo,
    report.data,
    report.resumo,
    report.relato,
    report.fontes?.length,
    report.notaConfiabilidade != null,
  ];
  if (required.some((r) => r === undefined || r === null || r === "")) {
    throw new Error(
      "JSON do relatório incompleto: verifique titulo, data, resumo, relato, fontes e notaConfiabilidade"
    );
  }
  if (!Array.isArray(report.linhaDoTempo)) report.linhaDoTempo = [];
  if (!Array.isArray(report.explicacoesCeticas)) report.explicacoesCeticas = [];
  if (!Array.isArray(report.linksExternos)) report.linksExternos = [];
  report.testemunhos = report.testemunhos ?? "";
  report.evidencias = report.evidencias ?? "";
  report.analise = report.analise ?? "";

  return {
    report,
    tavilyResultsCount: tavilyResponse.results.length,
  };
}
