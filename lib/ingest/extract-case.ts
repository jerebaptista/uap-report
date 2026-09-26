import type OpenAI from "openai";
import type { ExtractedCase, ScrapedPage } from "./types";

const SYSTEM = `És um analista de casos ufológicos (UAP) do catálogo UAP Report (Brasil).

Recebes o texto de uma página-fonte. Extrais metadados factuais em JSON.

REGRAS LEGAIS E EDITORIAIS (obrigatórias):
- NÃO copies frases ou parágrafos do artigo. shortSummary e journalisticSummary devem ser SÍNTESE própria, em português do Brasil, com factos (quando/onde/o quê), sem prosa ornamental do original.
- Sempre assume que a fonte é citada via URL; não inventes factos que não estejam no texto.
- Se um campo for incerto, usa null e explica em extractionNotes.
- occurrenceDate: data DO AVISTAMENTO/EVENTO (não a data de publicação do post), formato YYYY-MM-DD, YYYY-MM ou YYYY.
- hynekScale: um de NL, DD, RV, CE_I, CE_II, CE_III, CE_III_A…CE_III_F, CE_IV, CE_V, ou null.
- latitude/longitude: só se o texto indicar local geograficável com confiança razoável; senão null (não inventes coordenadas).
- country: código ISO curto preferencial (BR, US, …) ou nome do país.
- confidence: 0–1 sobre a qualidade geral da extração.
- slug: kebab-case em português, sem acentos (ex.: caso-carnaubinha).`;

const SCHEMA_HINT = `{
  "title": string,
  "slug": string,
  "occurrenceDate": string | null,
  "timeOfDayHour": number | null,
  "locationName": string | null,
  "city": string | null,
  "state": string | null,
  "country": string | null,
  "latitude": number | null,
  "longitude": number | null,
  "hynekScale": string | null,
  "periodOfDay": "dia" | "noite" | "crepusculo" | null,
  "witnessCount": number | null,
  "independentWitnesses": boolean | null,
  "objectDescription": string | null,
  "objectBehavior": string | null,
  "beingsDescription": string | null,
  "evidenceTypes": string[],
  "caseStatus": "nao_explicado" | "explicado" | "debunkado" | "controverso" | null,
  "shortSummary": string,
  "journalisticSummary": string,
  "phenomenonTags": string[],
  "environmentTags": string[],
  "confidence": number,
  "extractionNotes": string | null
}`;

export async function extractCaseFromScraped(
  scraped: ScrapedPage,
  client: OpenAI,
  model: string
): Promise<ExtractedCase> {
  const user = `URL: ${scraped.url}
Título da página: ${scraped.title}
Publicado em (site): ${scraped.publishedAt ?? "desconhecido"}
Categorias: ${scraped.categories.join(", ") || "—"}

TEXTO:
${scraped.text}

Devolve APENAS um objeto JSON válido com este formato:
${SCHEMA_HINT}`;

  const completion = await client.chat.completions.create({
    model,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: user },
    ],
  });

  const raw = completion.choices[0]?.message?.content?.trim();
  if (!raw) throw new Error("LLM não retornou conteúdo");

  const parsed = JSON.parse(raw) as ExtractedCase;
  if (!parsed.title || !parsed.shortSummary) {
    throw new Error("JSON incompleto: falta title ou shortSummary");
  }
  return parsed;
}
