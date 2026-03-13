/**
 * Geração de relatório de caso por IA:
 * 1. Recebe nome do caso (+ data/local opcionais)
 * 2. Tavily busca fontes
 * 3. OpenAI gera relatório estruturado (JSON) com base nas fontes
 * 4. Retorna objeto para salvar no banco (Case + Sources)
 */

import OpenAI from "openai";
import { searchCaseSources, searchCaseSourcesDeep } from "./tavily";
import type { TavilyImage } from "./tavily";
import { searchCaseVideos } from "./youtube";
import { searchCasePodcasts } from "./spotify";
import type { CaseReportFromAI } from "@/types/case-report";
import type { YouTubeVideoItem, SpotifyEpisodeItem } from "@/types/case-sections";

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
  /** true = múltiplas queries e mais fontes (recomendado para relatório de qualidade / estudiosos) */
  maxReferencias?: boolean;
  /** true = conteúdo completo das páginas + prompt para relatório extenso (bem mais longo) */
  relatorioCompleto?: boolean;
}

export interface GenerateCaseReportResult {
  report: CaseReportFromAI;
  tavilyResultsCount: number;
  images: TavilyImage[];
  youtubeVideos: YouTubeVideoItem[];
  spotifyPodcasts: SpotifyEpisodeItem[];
}

function buildContextFromTavily(
  results: { title: string; url: string; content: string }[],
  images: TavilyImage[] = [],
  youtubeVideos: YouTubeVideoItem[] = [],
  spotifyPodcasts: SpotifyEpisodeItem[] = []
): string {
  const fontes = results
    .map((r, i) => {
      return `[Fonte ${i + 1}] ${r.title}\nURL: ${r.url}\n\n${r.content}`;
    })
    .join("\n\n---\n\n");

  let extra = "";
  if (images.length > 0) {
    extra += "\n\nIMAGENS RELACIONADAS À BUSCA (inclua na seção evidencias com URL e descrição quando houver):\n";
    extra += images
      .map((img, i) =>
        img.description
          ? `[Imagem ${i + 1}] URL: ${img.url}\nDescrição: ${img.description}`
          : `[Imagem ${i + 1}] URL: ${img.url}`
      )
      .join("\n");
  }
  if (youtubeVideos.length > 0) {
    extra += "\n\nVÍDEOS DO YOUTUBE SOBRE O CASO (mais visualizações, recentes, longos):\n";
    extra += youtubeVideos
      .map(
        (v, i) =>
          `[Vídeo ${i + 1}] ${v.title} | Canal: ${v.channelTitle} | ${v.viewCount} views | ${v.duration} | ${v.publishedAt} | URL: ${v.url}`
      )
      .join("\n");
  }
  if (spotifyPodcasts.length > 0) {
    extra += "\n\nPODCASTS NO SPOTIFY SOBRE O CASO:\n";
    extra += spotifyPodcasts
      .map(
        (p, i) =>
          `[Podcast ${i + 1}] ${p.title} | ${p.showName} | ${p.durationFormatted} | ${p.releaseDate} | URL: ${p.url}`
      )
      .join("\n");
  }

  return fontes + (extra ? "\n\n---\n\n" + extra : "");
}

function buildPrompt(
  nomeCaso: string,
  data: string | undefined,
  local: string | undefined,
  context: string,
  relatorioCompleto: boolean
): string {
  const instrucaoCompletude = relatorioCompleto
    ? `
RELATÓRIO EXTENSO E COMPLETO: Seu objetivo é trazer O MÁXIMO de informação que as fontes entregam. Não resuma: consolide tudo em um único documento rico em detalhes.
- relato: narrativa LONGHA (vários parágrafos). Inclua todos os eventos, locais, nomes de testemunhas, sequência dos fatos, declarações relevantes, ações de autoridades, tudo que as fontes mencionarem.
- linhaDoTempo: TODOS os eventos datados (e com horário quando houver) em ordem cronológica. Não omita eventos.
- testemunhos: todas as testemunhas citadas nas fontes, com seus depoimentos ou declarações quando disponíveis.
- evidencias: todas as evidências mencionadas (fotos, vídeos, documentos, objetos, locais de captura).
- explicacoesCeticas: todas as teorias alternativas ou explicações céticas encontradas nas fontes.
- analise: análise desenvolvida em vários parágrafos, cobrindo os pontos que as fontes discutem.
- impactoCultural: repercussão, mídia, livros, documentários, posição de instituições — tudo que as fontes trouxerem.
Cada seção deve ser desenvolvida. Prefira incluir detalhes a omitir.`
    : "";

  return `Você é um pesquisador de ufologia. Com base NAS SEGUINTES FONTES da internet, elabore um relatório completo e objetivo sobre o caso "${nomeCaso}".${data ? ` Data de referência: ${data}.` : ""}${local ? ` Local: ${local}.` : ""}

OBJETIVO: O relatório deve ser aceitável para estudiosos e pesquisadores do caso: cronologia clara, citação rigorosa das fontes, distinção entre fato (documentado nas fontes) e teoria/interpretação.${instrucaoCompletude}

Regras:
- Use APENAS informações que apareçam nas fontes abaixo. Se algo não estiver nas fontes, não invente.
- LINHA DO TEMPO: priorize cronologia detalhada. Inclua datas e, quando disponíveis nas fontes, horários e ordem dos eventos. Cada evento na linhaDoTempo deve ser sustentado por pelo menos uma fonte [Fonte N].
- Para cada afirmação importante, cite a fonte no texto no formato [Fonte N].
- Ao final, liste todas as fontes utilizadas com título e URL exata.
- Escreva em português do Brasil.
- Seja objetivo e factual; evite sensacionalismo. Diferencie o que é relato documentado do que é interpretação ou teoria.
- Para latitude/longitude: use coordenadas reais do local se conhecidas, senão estime com base na cidade/região.
- Para phenomenonType use exatamente um de: ${PHENOMENON_VALUES.join(", ")}.
- Para environmentType use exatamente um de: ${ENVIRONMENT_VALUES.join(", ")}.
- Para credibilityType use exatamente um de: ${CREDIBILITY_VALUES.join(", ")}.
- MÍNIMO PARA EMBASAMENTO: o relatório deve SEMPRE incluir relato, linhaDoTempo, testemunhos, evidencias, explicacoesCeticas, analise, linksExternos e notaConfiabilidade. Se as fontes não trouxerem informação para alguma delas, use "Não consta nas fontes consultadas" (texto) ou [] (listas). Assim o relatório mantém estrutura completa.
- OPCIONAL: impactoCultural — inclua só se houver repercussão/mídia/cultura nas fontes; caso contrário omita ou deixe string vazia.
- Se houver "IMAGENS RELACIONADAS À BUSCA" nas fontes abaixo, inclua-as na seção evidencias (liste URL e descrição quando houver). Além disso, preencha "imagensCategorizadas" para CADA imagem listada: use category (testemunha | evidencia | militar | jornalista | ufologo | documento | outro) e label (ex.: "Coronel X", "Objeto no local").
- Se houver "VÍDEOS DO YOUTUBE" ou "PODCASTS NO SPOTIFY", use-os para enriquecer o relatório:
  1) Em "linhaDoTempo": em cada evento, se existir um vídeo/podcast que MOSTRE ou TRATE desse evento, adicione em "media" do item: { "url": "URL do vídeo/podcast", "type": "youtube" ou "spotify", "title": "título" }. Ex.: evento "Fantástico exibe reportagem" → inclua o link do vídeo do Fantástico nesse item.
  2) Em "midiaEmbasamento": liste todos os pares (trecho do relato ↔ mídia que o embasa): { "label": "Ex.: Reportagem Fantástico / Depoimento do coronel X", "url": "URL", "type": "youtube"|"spotify"|"photo", "title": "opcional", "snippet": "trecho curto do relato que esta mídia comprova" }. Tudo que for escrito e tiver vídeo ou foto que embase, deve aparecer aqui.
- Liste em "involvedPeople" as pessoas envolvidas no caso: ufólogos, militares, jornalistas, testemunhas. Formato: [ { "name": "Nome completo", "role": "ufólogo" | "militar" | "jornalista" | "testemunha" } ]. Ufólogos serão catalogados para perfil próprio.

FONTES:

${context}

Responda SOMENTE com um JSON válido, sem markdown e sem texto antes/depois. Campos obrigatórios (núcleo + mínimo do relatório): titulo, data, local, latitude, longitude, phenomenonType, environmentType, credibilityType, resumo, notaConfiabilidade, fontes, relato, linhaDoTempo, testemunhos, evidencias, explicacoesCeticas, analise, linksExternos. Opcional: impactoCultural, involvedPeople, midiaEmbasamento, imagensCategorizadas.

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
  "linhaDoTempo": [{"date": "string", "description": "string", "media": [{"url": "string", "type": "youtube|spotify|photo", "title": "string"}]}],
  "testemunhos": "texto (obrigatório)",
  "evidencias": "texto (obrigatório)",
  "explicacoesCeticas": ["string"],
  "analise": "texto (obrigatório)",
  "linksExternos": [{"title": "string", "url": "string"}],
  "impactoCultural": "texto (opcional)",
  "involvedPeople": [{"name": "string", "role": "ufólogo|militar|jornalista|testemunha"}],
  "midiaEmbasamento": [{"label": "string", "url": "string", "type": "youtube|spotify|photo", "title": "string", "snippet": "string"}],
  "imagensCategorizadas": [{"url": "string", "category": "testemunha|evidencia|militar|jornalista|ufologo|documento|outro", "label": "string"}]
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

  const relatorioCompleto = input.relatorioCompleto === true;
  const searchFn = input.maxReferencias || relatorioCompleto
    ? searchCaseSourcesDeep
    : searchCaseSources;
  const includeImages = input.maxReferencias === true || relatorioCompleto;
  const tavilyResponse = await searchFn({
    nomeCaso,
    data,
    local,
    maxResults: input.maxReferencias || relatorioCompleto ? 20 : 15,
    country: "brazil",
    includeRawContent: relatorioCompleto,
    includeImages,
  });

  if (!tavilyResponse.results?.length) {
    throw new Error("Tavily não retornou nenhuma fonte. Tente outro nome ou filtros.");
  }

  const images = tavilyResponse.images ?? [];
  const fetchMedia = input.maxReferencias || relatorioCompleto;
  const [youtubeVideos, spotifyPodcasts] = fetchMedia
    ? await Promise.all([
        searchCaseVideos(nomeCaso, data, local, 10),
        searchCasePodcasts(nomeCaso, 10),
      ])
    : [[], []];

  const youtubeForSections: YouTubeVideoItem[] = youtubeVideos.map((v) => ({
    url: v.url,
    title: v.title,
    channelTitle: v.channelTitle,
    viewCount: v.viewCount,
    publishedAt: v.publishedAt,
    duration: v.duration,
  }));
  const spotifyForSections: SpotifyEpisodeItem[] = spotifyPodcasts.map((p) => ({
    url: p.url,
    title: p.title,
    showName: p.showName,
    durationFormatted: p.durationFormatted,
    releaseDate: p.releaseDate,
  }));

  const context = buildContextFromTavily(
    tavilyResponse.results,
    images,
    youtubeForSections,
    spotifyForSections
  );
  const prompt = buildPrompt(
    nomeCaso,
    data,
    local,
    context,
    relatorioCompleto
  );

  const openai = new OpenAI({ apiKey });
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    temperature: 0.3,
    max_tokens: relatorioCompleto ? 16384 : 4096,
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
  if (!Array.isArray(report.involvedPeople)) report.involvedPeople = [];
  if (!Array.isArray(report.midiaEmbasamento)) report.midiaEmbasamento = [];
  if (!Array.isArray(report.imagensCategorizadas)) report.imagensCategorizadas = [];
  report.testemunhos = report.testemunhos ?? "";
  report.evidencias = report.evidencias ?? "";
  report.analise = report.analise ?? "";

  return {
    report,
    tavilyResultsCount: tavilyResponse.results.length,
    images,
    youtubeVideos: youtubeForSections,
    spotifyPodcasts: spotifyForSections,
  };
}
