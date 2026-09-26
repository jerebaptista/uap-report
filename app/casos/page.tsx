/**
 * Listagem de casos.
 * Dados: Supabase + casos locais + inventário lean Fenomenum.
 */

import type { Metadata } from "next";
import { getCasesFromDb } from "@/lib/cases-db";
import { getAllCasesForList } from "@/data/casos";
import { getFenomenumLeanCaseList } from "@/lib/fenomenum-lean-map";
import { CaseCard } from "@/components/casos/CaseCard";
import { Footer } from "@/components/layout/Footer";
import type { CaseListItem } from "@/data/casos";
import { compareCasesByDateDesc } from "@/lib/case-sort";

export const dynamic = "force-dynamic";

const casosTitle = "Casos ufológicos no Brasil | UAP Report";
const casosDescription =
  "Lista de relatos ufológicos documentados: ano, local, fenômeno e acesso ao relato completo. Explore também no mapa interativo.";

export const metadata: Metadata = {
  title: casosTitle,
  description: casosDescription,
  openGraph: {
    title: casosTitle,
    description: casosDescription,
    url: "/casos",
  },
  twitter: {
    card: "summary",
    title: casosTitle,
    description: casosDescription,
  },
};

/** Junta lista do Supabase com casos locais; slugs do Supabase têm prioridade (evita duplicata). */
function mergeCaseLists(dbList: CaseListItem[], localList: CaseListItem[]): CaseListItem[] {
  const dbSlugs = new Set(dbList.map((c) => c.slug));
  const localOnly = localList.filter((c) => !dbSlugs.has(c.slug));
  return [...dbList, ...localOnly].sort(compareCasesByDateDesc);
}

export default async function CasosPage() {
  let dbCases: CaseListItem[] = [];
  try {
    dbCases = await getCasesFromDb();
  } catch {
    // Supabase inacessível: só casos locais
  }
  const cases = mergeCaseLists(
    mergeCaseLists(dbCases, getAllCasesForList()),
    getFenomenumLeanCaseList()
  );

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1 w-full">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Casos</h1>
          <p className="text-muted-foreground mt-1">
            Inventário preliminar: nome, data, horário e local. Relatos completos entram conforme formos
            enriquecendo cada ficha.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
          {cases.map((c) => (
            <CaseCard key={c.slug} {...c} variant="vertical" />
          ))}
        </div>

        {cases.length === 0 && (
          <p className="text-center text-muted-foreground py-8">
            Nenhum caso no momento.
          </p>
        )}
      </div>
      <Footer />
    </div>
  );
}
