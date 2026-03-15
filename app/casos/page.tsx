/**
 * Listagem de casos com filtros (ano, escala Hynek, busca).
 * Usa dados locais (sem backend). Cada caso aparece como card com link para a página do relato.
 */

import Link from "next/link";
import { getCasesFiltered, getAllCasesForList } from "@/data/casos";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { HynekScaleType } from "@/types/index";
import { CaseCard } from "@/components/casos/CaseCard";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ ano?: string; hynek?: string; q?: string }>;

export default async function CasosPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const ano = params.ano ? parseInt(params.ano, 10) : undefined;
  const hynek = params.hynek as HynekScaleType | undefined;
  const query = params.q?.trim().toLowerCase() ?? "";

  const allCases = getAllCasesForList();
  const cases = getCasesFiltered({ ano, hynek, q: query });

  const years = [...new Set(allCases.map((c) => c.year))].sort((a, b) => b - a);
  const hynekOptions: HynekScaleType[] = [
    "NL", "DD", "RV",
    "CE_I", "CE_II", "CE_III", "CE_III_A", "CE_III_B", "CE_III_C", "CE_III_D", "CE_III_E", "CE_III_F",
    "CE_IV", "CE_V",
  ];

  function buildUrl(overrides: { ano?: number | string; hynek?: string; q?: string }) {
    const sp = new URLSearchParams();
    const anoVal = overrides.ano ?? ano;
    if (anoVal !== undefined) sp.set("ano", String(anoVal));
    if (overrides.hynek ?? hynek) sp.set("hynek", overrides.hynek ?? hynek ?? "");
    if (overrides.q ?? query) sp.set("q", overrides.q ?? query ?? "");
    const s = sp.toString();
    return s ? `/casos?${s}` : "/casos";
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Casos</h1>
          <p className="text-muted-foreground mt-1">
            {query && (
              <span>
                Busca: &quot;{params.q}&quot; —{" "}
              </span>
            )}
            {cases.length} caso{cases.length !== 1 ? "s" : ""} catalogado{cases.length !== 1 ? "s" : ""}. Filtre por ano ou escala Hynek.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <h2 className="text-lg font-semibold">Filtros</h2>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div>
              <span className="text-sm text-muted-foreground block mb-1">Ano</span>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={buildUrl({ ano: undefined })}
                  className={`text-sm px-3 py-1.5 rounded-md border transition ${
                    ano === undefined ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                  }`}
                >
                  Todos
                </Link>
                {years.map((year) => (
                  <Link
                    key={year}
                    href={buildUrl({ ano: year })}
                    className={`text-sm px-3 py-1.5 rounded-md border transition ${
                      ano === year ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                    }`}
                  >
                    {year}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <span className="text-sm text-muted-foreground block mb-1">Escala Hynek</span>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={buildUrl({ hynek: undefined })}
                  className={`text-sm px-3 py-1.5 rounded-md border transition ${
                    !hynek ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                  }`}
                >
                  Todas
                </Link>
                {hynekOptions.map((h) => (
                  <Link
                    key={h}
                    href={buildUrl({ hynek: h })}
                    className={`text-sm px-3 py-1.5 rounded-md border transition ${
                      hynek === h ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                    }`}
                  >
                    {h.replace("_", "-")}
                  </Link>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {cases.map((c) => (
            <CaseCard key={c.slug} {...c} />
          ))}
        </div>

        {cases.length === 0 && (
          <p className="text-center text-muted-foreground py-8">
            Nenhum caso encontrado com os filtros selecionados.
          </p>
        )}
      </div>
    </div>
  );
}
