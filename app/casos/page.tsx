/**
 * Listagem de casos com filtros (categoria, ano, escala Hynek).
 * Usa dados locais (sem backend). Cada caso aparece como card com link para a página do relato.
 */

import Link from "next/link";
import { getAllCasesForList } from "./[slug]/data";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HYNEK_SCALE_LABELS, CASE_CATEGORY_LABELS } from "@/types/index";
import type { HynekScaleType, CaseCategory } from "@/types/index";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ categoria?: string; ano?: string; hynek?: string; q?: string }>;

export default async function CasosPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const categoria = params.categoria as CaseCategory | undefined;
  const ano = params.ano ? parseInt(params.ano, 10) : undefined;
  const hynek = params.hynek as HynekScaleType | undefined;
  const query = params.q?.trim().toLowerCase() ?? "";

  const allCases = getAllCasesForList();
  const cases = allCases.filter((c) => {
    if (categoria && !c.categories.includes(categoria)) return false;
    if (ano !== undefined && c.year !== ano) return false;
    if (hynek && c.hynekScale !== hynek) return false;
    if (query) {
      const text = `${c.title ?? ""} ${c.summary ?? ""}`.toLowerCase();
      if (!text.includes(query)) return false;
    }
    return true;
  });

  const years = [...new Set(allCases.map((c) => c.year))].sort((a, b) => b - a);
  const allCategories: CaseCategory[] = [
    "avistamento",
    "contato_imediato",
    "abducao",
    "queda",
    "radar",
    "documento_oficial",
    "militar",
    "outro",
  ];
  const hynekOptions: HynekScaleType[] = ["CE_I", "CE_II", "CE_III", "CE_IV"];

  function buildUrl(overrides: { categoria?: string; ano?: number | string; hynek?: string; q?: string }) {
    const sp = new URLSearchParams();
    if (overrides.categoria ?? categoria) sp.set("categoria", overrides.categoria ?? categoria ?? "");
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
            {cases.length} caso{cases.length !== 1 ? "s" : ""} catalogado{cases.length !== 1 ? "s" : ""}. Filtre por categoria, ano ou escala Hynek.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <h2 className="text-lg font-semibold">Filtros</h2>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div>
              <span className="text-sm text-muted-foreground block mb-1">Categoria</span>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={buildUrl({ categoria: undefined })}
                  className={`text-sm px-3 py-1.5 rounded-md border transition ${
                    !categoria ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                  }`}
                >
                  Todas
                </Link>
                {allCategories.map((c) => (
                  <Link
                    key={c}
                    href={buildUrl({ categoria: c })}
                    className={`text-sm px-3 py-1.5 rounded-md border transition ${
                      categoria === c ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
                    }`}
                  >
                    {CASE_CATEGORY_LABELS[c]}
                  </Link>
                ))}
              </div>
            </div>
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
            <Link key={c.slug} href={`/casos/${c.slug}`}>
              <Card className="h-full transition hover:bg-muted/50 hover:border-primary/30">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">{c.year}</Badge>
                    {c.locationName && (
                      <Badge variant="outline" className="text-xs">
                        {c.locationName}
                      </Badge>
                    )}
                    {c.hynekScale && (
                      <Badge variant="outline" className="text-xs">
                        {HYNEK_SCALE_LABELS[c.hynekScale as HynekScaleType].split("—")[0].trim()}
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mt-2 line-clamp-2">{c.title}</h3>
                </CardHeader>
                <CardContent className="pt-0">
                  {c.summary && (
                    <p className="text-sm text-muted-foreground line-clamp-3">{c.summary}</p>
                  )}
                  {c.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {c.categories.map((cat) => (
                        <Badge key={cat} variant="outline" className="text-xs capitalize">
                          {CASE_CATEGORY_LABELS[cat as CaseCategory] ?? cat}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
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
