/**
 * Busca em casos por palavra-chave: título, resumo, cidade, estado, tags, raça do ser, etc.
 * Usado na barra de busca do mapa para sugerir e listar casos relevantes.
 */

import type { CaseListItem } from "@/data/casos";

/** Monta um texto único para buscar no caso (lowercase, normalizado). */
function buildSearchText(c: CaseListItem): string {
  const parts: string[] = [
    c.title ?? "",
    c.summary ?? "",
    c.locationName ?? "",
    c.city ?? "",
    c.state ?? "",
    ...(c.phenomenonTags ?? []),
    ...(c.environmentTags ?? []),
  ];
  if (c.entity?.raca?.length) parts.push(...c.entity.raca);
  if (c.entity?.aparencia?.length) parts.push(...c.entity.aparencia);
  if (c.entity?.comportamento?.length) parts.push(...c.entity.comportamento);
  if (c.object?.formato?.length) parts.push(...c.object.formato);
  if (c.object?.comportamento?.length) parts.push(...c.object.comportamento);
  return parts
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Retorna pontuação de relevância: maior = mais relevante. */
function scoreCase(c: CaseListItem, query: string, searchText: string): number {
  const q = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  let score = 0;
  const title = (c.title ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const summary = (c.summary ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const city = (c.city ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const state = (c.state ?? "").toUpperCase();
  for (const word of words) {
    if (title.includes(word)) score += 10;
    if (title.startsWith(word)) score += 5;
    if (summary.includes(word)) score += 3;
    if (city.includes(word)) score += 4;
    if (state.toLowerCase().includes(word)) score += 4;
    if (searchText.includes(word)) score += 1;
  }
  return score;
}

/**
 * Busca casos por texto livre. Retorna ordenado por relevância (maior primeiro).
 * Se markerSlugs for passado, só retorna casos cujo slug está no mapa.
 */
export function searchCases(
  caseList: CaseListItem[],
  query: string,
  options?: { markerSlugs?: Set<string>; limit?: number }
): CaseListItem[] {
  const q = query?.trim();
  if (!q) return [];
  const markerSlugs = options?.markerSlugs;
  const limit = options?.limit ?? 50;
  const searchTextMap = new Map<string, string>();
  const scored = caseList
    .filter((c) => !markerSlugs || markerSlugs.has(c.slug))
    .filter((c) => {
      const text = searchTextMap.get(c.slug) ?? buildSearchText(c);
      searchTextMap.set(c.slug, text);
      const words = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);
      return words.some((w) => text.includes(w));
    })
    .map((c) => ({ case: c, score: scoreCase(c, q, searchTextMap.get(c.slug)!) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.case);
  return scored;
}
