import OpenAI from "openai";

export type IngestLlmProvider = "xai" | "openai";

export interface IngestLlmClient {
  client: OpenAI;
  provider: IngestLlmProvider;
  model: string;
}

/**
 * Preferência: XAI_API_KEY (Grok) → OPENAI_API_KEY.
 * A API da xAI é compatível com o SDK OpenAI (baseURL diferente).
 */
export function createIngestLlmClient(): IngestLlmClient | null {
  const xai = process.env.XAI_API_KEY?.trim();
  if (xai) {
    return {
      provider: "xai",
      model: process.env.INGEST_XAI_MODEL?.trim() || process.env.INGEST_OPENAI_MODEL?.trim() || "grok-3-mini",
      client: new OpenAI({
        apiKey: xai,
        baseURL: "https://api.x.ai/v1",
      }),
    };
  }

  const openai = process.env.OPENAI_API_KEY?.trim();
  if (openai) {
    return {
      provider: "openai",
      model:
        process.env.INGEST_OPENAI_MODEL?.trim() ||
        process.env.BLOG_OPENAI_MODEL?.trim() ||
        "gpt-4o-mini",
      client: new OpenAI({ apiKey: openai }),
    };
  }

  return null;
}
