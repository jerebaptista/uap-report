/**
 * Contagens derivadas dos dados do caso: quantidade de seres avistados e de abduzidos.
 * Fonte: CasePageData (beings[], sections.envolvidos[].role).
 */

import type { CasePageData } from "@/types/case-page-data";

/** Quantidade de seres/entidades avistados no caso (beings.length). */
export function getBeingsCount(data: CasePageData): number {
  return data.beings?.length ?? 0;
}

/** Quantidade de objetos avistados no caso (objects.length). */
export function getObjectsCount(data: CasePageData): number {
  return data.objects?.length ?? 0;
}

/** Quantidade de abduzidos no caso (envolvidos com role "abduzido"). */
export function getAbduzidosCount(data: CasePageData): number {
  const refs = data.sections?.envolvidos ?? [];
  return refs.filter((r) => r.role === "abduzido").length;
}
