/**
 * Dados dos envolvidos (pessoas ligadas aos casos).
 * Cada envolvido tem seu próprio arquivo; os casos referenciam por slug.
 */
import type { CasePageEnvolvido } from "@/types/case-page-data";
import { mariaJoseCintra } from "./maria-jose-cintra";

const envolvidosBySlug: Record<string, CasePageEnvolvido> = {
  "maria-jose-cintra": mariaJoseCintra,
};

export function getEnvolvidoBySlug(slug: string): CasePageEnvolvido | null {
  return envolvidosBySlug[slug] ?? null;
}
