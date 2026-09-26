import type { Metadata } from "next";
import { getCasesForMapFromDb, getCasesFromDb } from "@/lib/cases-db";
import { getCasesForMap, getAllCasesForList } from "@/data/casos";
import type { CaseMapMarker } from "@/lib/cases-db";
import type { CaseListItem } from "@/data/casos";
import { compareCasesByDateDesc } from "@/lib/case-sort";
import {
  getFenomenumLeanCaseList,
  getFenomenumLeanMapMarkers,
} from "@/lib/fenomenum-lean-map";
import { MapHomeLazy } from "./MapHomeLazy";

export const dynamic = "force-dynamic";

const mapTitle = "Mapa de casos ufológicos | UAP Report";
const mapDescription =
  "Mapa interativo com casos ufológicos no Brasil. Busque por nome ou região, explore os pins e abra relatos documentados com fontes.";

export const metadata: Metadata = {
  title: mapTitle,
  description: mapDescription,
  openGraph: {
    title: mapTitle,
    description: mapDescription,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: mapTitle,
    description: mapDescription,
  },
};

function mergeMapMarkers(
  dbMarkers: CaseMapMarker[],
  localMarkers: CaseMapMarker[]
): CaseMapMarker[] {
  const dbSlugs = new Set(dbMarkers.map((m) => m.slug));
  const localOnly = localMarkers.filter((m) => !dbSlugs.has(m.slug));
  return [...dbMarkers, ...localOnly].sort((a, b) => b.year - a.year);
}

function mergeCaseLists(dbList: CaseListItem[], localList: CaseListItem[]): CaseListItem[] {
  const dbSlugs = new Set(dbList.map((c) => c.slug));
  const localOnly = localList.filter((c) => !dbSlugs.has(c.slug));
  return [...dbList, ...localOnly].sort(compareCasesByDateDesc);
}

export default async function HomePage() {
  let dbMarkers: CaseMapMarker[] = [];
  let dbCases: CaseListItem[] = [];
  try {
    [dbMarkers, dbCases] = await Promise.all([getCasesForMapFromDb(), getCasesFromDb()]);
  } catch {
    // Supabase inacessível: só casos locais
  }
  const leanMarkers = getFenomenumLeanMapMarkers();
  const leanList = getFenomenumLeanCaseList();
  const markers = mergeMapMarkers(
    mergeMapMarkers(dbMarkers, getCasesForMap()),
    leanMarkers
  );
  const caseList = mergeCaseLists(
    mergeCaseLists(dbCases, getAllCasesForList()),
    leanList
  );
  return <MapHomeLazy markers={markers} caseList={caseList} />;
}
