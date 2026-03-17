import { getCasesForMapFromDb, getCasesFromDb } from "@/lib/cases-db";
import { getCasesForMap, getAllCasesForList } from "@/data/casos";
import { HomeMapClient } from "./HomeMapClient";
import type { CaseMapMarker } from "@/lib/cases-db";
import type { CaseListItem } from "@/data/casos";

export const dynamic = "force-dynamic";

/** Marcadores do Supabase + casos locais ainda não sincronizados (slug do Supabase prevalece). */
function mergeMapMarkers(
  dbMarkers: CaseMapMarker[],
  localMarkers: CaseMapMarker[]
): CaseMapMarker[] {
  const dbSlugs = new Set(dbMarkers.map((m) => m.slug));
  const localOnly = localMarkers.filter((m) => !dbSlugs.has(m.slug));
  return [...dbMarkers, ...localOnly].sort((a, b) => b.year - a.year);
}

/** Lista de casos para busca no mapa: Supabase + locais (slug do DB prevalece). */
function mergeCaseLists(dbList: CaseListItem[], localList: CaseListItem[]): CaseListItem[] {
  const dbSlugs = new Set(dbList.map((c) => c.slug));
  const localOnly = localList.filter((c) => !dbSlugs.has(c.slug));
  return [...dbList, ...localOnly].sort((a, b) => b.year - a.year);
}

export default async function HomePage() {
  let dbMarkers: CaseMapMarker[] = [];
  let dbCases: CaseListItem[] = [];
  try {
    [dbMarkers, dbCases] = await Promise.all([getCasesForMapFromDb(), getCasesFromDb()]);
  } catch {
    // Supabase inacessível: só casos locais
  }
  const markers = mergeMapMarkers(dbMarkers, getCasesForMap());
  const caseList = mergeCaseLists(dbCases, getAllCasesForList());
  return <HomeMapClient markers={markers} caseList={caseList} />;
}
