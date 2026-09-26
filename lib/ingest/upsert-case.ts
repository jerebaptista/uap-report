import type { HynekScaleType } from "@/types/hynek-scale";
import { createManualCase } from "@/lib/create-manual-case";
import type { ManualCaseInput } from "@/types/manual-case";
import type { ExtractedCase, ScrapedPage } from "./types";

const HYNEK_OK = new Set([
  "NL", "DD", "RV",
  "CE_I", "CE_II", "CE_III",
  "CE_III_A", "CE_III_B", "CE_III_C", "CE_III_D", "CE_III_E", "CE_III_F",
  "CE_IV", "CE_V",
]);

export function extractedToManualCase(
  extracted: ExtractedCase,
  scraped: ScrapedPage
): ManualCaseInput | null {
  if (extracted.latitude == null || extracted.longitude == null) {
    return null;
  }
  if (!extracted.occurrenceDate) {
    return null;
  }

  const hynek =
    extracted.hynekScale && HYNEK_OK.has(extracted.hynekScale)
      ? (extracted.hynekScale as HynekScaleType)
      : undefined;

  return {
    name: extracted.title,
    description: extracted.journalisticSummary || extracted.shortSummary,
    locationName: extracted.locationName || [extracted.city, extracted.state].filter(Boolean).join(", ") || "Local não informado",
    latitude: extracted.latitude,
    longitude: extracted.longitude,
    date: extracted.occurrenceDate,
    timeOfDay: extracted.timeOfDayHour,
    hynekScale: hynek,
    phenomenonTags: extracted.phenomenonTags ?? [],
    environmentTags: extracted.environmentTags ?? [],
    address: {
      city: extracted.city ?? undefined,
      state: extracted.state ?? undefined,
    },
    seo: {
      title: extracted.title,
      meta_description: extracted.shortSummary.slice(0, 160),
      meta_title: extracted.title,
      metaTags: [
        ...(extracted.phenomenonTags ?? []),
        ...(extracted.city ? [extracted.city] : []),
        "fenomenum",
      ],
      slug: extracted.slug.startsWith("caso-") ? extracted.slug : `caso-${extracted.slug}`,
    },
    sources: [
      {
        url: scraped.url,
        title: `Fenomenum — ${scraped.title}`,
      },
    ],
    published: true,
  };
}

export async function upsertExtractedCase(
  extracted: ExtractedCase,
  scraped: ScrapedPage
): Promise<{ caseId: string; slug: string } | { skipped: string }> {
  const input = extractedToManualCase(extracted, scraped);
  if (!input) {
    return {
      skipped:
        "Falta occurrenceDate ou lat/lng — mantenha o JSON em tmp/ingest para revisão manual / geocode.",
    };
  }
  return createManualCase(input);
}
