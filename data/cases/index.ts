/**
 * Banco de casos (V1) — fonte de verdade local.
 * Para a UI atual, use data/casos (que consome daqui via adapter).
 */
import type { CaseData } from "@/types/case-data-v1";
import { casoMariaCintra } from "./caso-maria-cintra";
import { casoTuribioPereira } from "./caso-turibio-pereira";
import { casoJoaoPrestesFilho } from "./caso-joao-prestes-filho";
import { casoAntonioVillasBoas } from "./caso-antonio-villas-boas";
import { caseDataToCasePageData } from "./adapter-to-case-page";

const casesBySlug: Record<string, CaseData> = {
  "caso-maria-cintra": casoMariaCintra,
  "caso-turibio-pereira": casoTuribioPereira,
  "caso-joao-prestes-filho": casoJoaoPrestesFilho,
  "caso-antonio-villas-boas": casoAntonioVillasBoas,
};

/** Slug alternativo (ex.: maria-cintra -> caso-maria-cintra). */
const slugAliases: Record<string, string> = {
  "maria-cintra": "caso-maria-cintra",
  "turibio-pereira": "caso-turibio-pereira",
  "joao-prestes-filho": "caso-joao-prestes-filho",
  "antonio-villas-boas": "caso-antonio-villas-boas",
};

export function getCaseBySlugV1(slug: string): CaseData | null {
  const key = slugAliases[slug] ?? slug;
  return casesBySlug[key] ?? null;
}

export function getAllCasesV1(): CaseData[] {
  return Object.values(casesBySlug);
}

/** Retorna CasePageData para compatibilidade com a UI atual. */
export function getCaseBySlugAsPageData(slug: string): ReturnType<typeof caseDataToCasePageData> | null {
  const c = getCaseBySlugV1(slug);
  return c ? caseDataToCasePageData(c) : null;
}

export { caseDataToCasePageData };
