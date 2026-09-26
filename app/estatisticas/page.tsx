import { getStatsForCharts, getCaseCountByYearMonth, getStatsForWitnesses, getStatsSummary, getStatsForObjectByType, getStatsForEntityByType } from "@/lib/stats";
import { getAllCasesForList } from "@/data/casos";
import type { CaseListItem } from "@/data/casos";
import { getCasesFromDb } from "@/lib/cases-db";
import { getFenomenumLeanCaseList } from "@/lib/fenomenum-lean-map";
import { compareCasesByDateDesc } from "@/lib/case-sort";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartAreaWithSkeleton } from "@/components/stats/ChartAreaWithSkeleton";
import { StatsAreaChart } from "@/components/stats/StatsAreaChart";
import { StatsMonthAreaChart } from "@/components/stats/StatsMonthAreaChart";
import { StatsHourAreaChart } from "@/components/stats/StatsHourAreaChart";
import { BrazilStatesMap } from "@/components/stats/BrazilStatesMap";
import { TopCitiesBarChart } from "@/components/stats/TopCitiesBarChart";
import { StatsEnvironmentBar } from "@/components/stats/StatsEnvironmentBar";
import { StatsPhenomenonBar } from "@/components/stats/StatsPhenomenonBar";
import { StatsTagPie } from "@/components/stats/StatsTagPie";
import { HynekCardWithDialog } from "@/components/stats/HynekCardWithDialog";
import { CaseHeatmap } from "@/components/stats/CaseHeatmap";
import { StatsObjectStackedBar } from "@/components/stats/StatsObjectStackedBar";
import { StatsEntityStackedBar } from "@/components/stats/StatsEntityStackedBar";
import { Footer } from "@/components/layout/Footer";
import { t } from "@/lib/i18n";
import { FolderOpen, Radar, Bot, Binoculars, UsersRound, UserRound, Skull } from "lucide-react";

export const dynamic = "force-dynamic";

function mergeCaseLists(dbList: CaseListItem[], localList: CaseListItem[]): CaseListItem[] {
  const dbSlugs = new Set(dbList.map((c) => c.slug));
  const localOnly = localList.filter((c) => !dbSlugs.has(c.slug));
  return [...dbList, ...localOnly].sort(compareCasesByDateDesc);
}

export default async function EstatisticasPage() {
  let dbCases: CaseListItem[] = [];
  try {
    dbCases = await getCasesFromDb();
  } catch {
    // Supabase inacessível: usa só casos locais
  }
  const cases: CaseListItem[] = mergeCaseLists(
    mergeCaseLists(dbCases, getAllCasesForList()),
    getFenomenumLeanCaseList()
  );
  /** undefined para getStatsForWitnesses/getStatsSummary usarem fallback (envolvidos dos casos locais). */
  const witnesses = undefined;

  const {
    byYear,
    byMonth,
    byHour,
    byState,
    byCity,
    byEnvironment,
    byPhenomenon,
    byHynek,
    byObjectTipo,
    byEntityRaca,
    total,
  } = getStatsForCharts(cases);
  const { byWitnessSex, byWitnessAgeRange, byWitnessOccupation } = getStatsForWitnesses(witnesses);
  const countByYearMonth = getCaseCountByYearMonth(cases);
  const objectByTypeData = getStatsForObjectByType(cases);
  const entityByTypeData = getStatsForEntityByType(cases);
  const { totalCases, totalWitnesses, totalBeings, totalObjects, totalVictims, totalAbduzidos, totalObitos } = getStatsSummary(cases, witnesses);

  const summaryCards = [
    { label: t("ui.stats.totalCases"), value: totalCases, icon: FolderOpen },
    { label: t("ui.stats.totalObjects"), value: totalObjects, icon: Radar },
    { label: t("ui.stats.totalBeings"), value: totalBeings, icon: Bot },
    { label: t("ui.stats.totalWitnesses"), value: totalWitnesses, icon: Binoculars },
    { label: t("ui.stats.totalVictims"), value: totalVictims, icon: UsersRound },
    { label: t("ui.stats.totalAbduzidos"), value: totalAbduzidos, icon: UserRound },
    { label: t("ui.stats.totalObitos"), value: totalObitos, icon: Skull },
  ] as const;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-8 max-w-screen-2xl flex-1 flex flex-col gap-5">
        <h1 className="text-3xl font-bold text-foreground">{t("ui.stats.title")}</h1>

        {/* Primeira linha: 6 cards de totais (ícone + label + número) */}
        <div className="grid grid-cols-2 lg:grid-cols-7 gap-4">
          {summaryCards.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-xl border bg-card p-4 flex flex-col min-h-[100px] justify-center"
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden />
                <p className="text-sm font-medium text-foreground">{label}</p>
              </div>
              <p className="text-3xl font-bold text-foreground tabular-nums mt-1">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Casos por data: heatmap */}
          <div className="lg:col-span-12 rounded-xl border bg-card p-4 flex flex-col min-h-[240px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.casesByDate")}</p>
            <CaseHeatmap countByYearMonth={countByYearMonth} />
          </div>

          {/* Ano | Mês | Horário — 4 colunas cada; chart e skeleton preenchem o card */}
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.casesByYear")}</p>
            <div className="flex-1 min-h-0 w-full overflow-hidden">
              <ChartAreaWithSkeleton fallback={<Skeleton className="h-full w-full rounded-lg" />}>
                <StatsAreaChart data={byYear} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.casesByMonth")}</p>
            <div className="flex-1 min-h-0 w-full overflow-hidden">
              <ChartAreaWithSkeleton fallback={<Skeleton className="h-full w-full rounded-lg" />}>
                <StatsMonthAreaChart data={byMonth} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.casesByHour")}</p>
            <div className="flex-1 min-h-0 w-full overflow-hidden">
              <ChartAreaWithSkeleton fallback={<Skeleton className="h-full w-full rounded-lg" />}>
                <StatsHourAreaChart data={byHour} />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Estado: 6 colunas | Cidade: 6 colunas */}
          <div className="lg:col-span-6 rounded-xl border bg-card p-4 flex flex-col h-[420px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.casesByState")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <BrazilStatesMap data={byState} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-xl border bg-card p-4 flex flex-col h-[420px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.casesByCity")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <TopCitiesBarChart data={byCity} />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Detalhes dos casos: Hynek, Ambiente, Fenômeno */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsCases")}</div>
          <HynekCardWithDialog data={byHynek} />
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.environment")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsEnvironmentBar data={byEnvironment} totalCases={total} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.phenomenon")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsPhenomenonBar data={byPhenomenon} totalCases={total} />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Detalhes das testemunhas e vítimas: sexo, faixa etária, ocupação (inclui testemunhas e vítimas) */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsWitnessAndVictims")}</div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.witnessSex")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byWitnessSex} emptyMessage="Nenhum sexo registrado." showSeres={false} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.witnessAgeRange")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byWitnessAgeRange} emptyMessage="Nenhuma faixa etária registrada." showSeres={false} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.witnessOccupation")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byWitnessOccupation} emptyMessage="Nenhuma ocupação registrada." showSeres={false} />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Detalhes do Objeto: pie tipos + barras por tipo */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsObject")}</div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.objectType")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byObjectTipo} emptyMessage="Nenhum tipo registrado." showSeres={false} showObjetos={true} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-8 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.objectDetailsByType")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsObjectStackedBar data={objectByTypeData} emptyMessage="Nenhum objeto registrado." />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Detalhes da Entidade: pie raças + barras por raça */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsEntity")}</div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityRaces")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byEntityRaca} emptyMessage="Nenhuma raça registrada." showSeres={true} showObjetos={false} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-8 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityDetailsByRace")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsEntityStackedBar data={entityByTypeData} emptyMessage="Nenhum ser registrado." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
