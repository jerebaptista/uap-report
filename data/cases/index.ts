/**
 * Banco de casos (V1) — fonte de verdade local.
 * Para a UI atual, use data/casos (que consome daqui via adapter).
 * Catálogo vazio: adicione casos em data/cases/caso-<slug>.ts e registre abaixo.
 */
import type { CaseData } from "@/types/case-data-v1";
import { caseDataToCasePageData } from "./adapter-to-case-page";

const casesBySlug: Record<string, CaseData> = {};

/** Slug alternativo (ex.: maria-cintra -> caso-maria-cintra). */
const slugAliases: Record<string, string> = {};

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
