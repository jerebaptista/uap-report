/**
 * Página de Estatísticas:
 * Cada área de gráfico usa ChartAreaWithSkeleton: mostra skeleton até montar no cliente.
 * Assim todos os cards exibem skeleton e os gráficos aparecem de forma independente
 * (nenhum espera o mapa carregar). O mapa ainda tem skeleton interno enquanto a lib carrega.
 */

import { getStatsForCharts, getCaseCountByYearMonth, getStatsForWitnesses, getStatsSummary } from "@/lib/stats";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartAreaWithSkeleton } from "@/components/stats/ChartAreaWithSkeleton";
import { StatsAreaChart } from "@/components/stats/StatsAreaChart";
import { StatsMonthAreaChart } from "@/components/stats/StatsMonthAreaChart";
import { StatsHourAreaChart } from "@/components/stats/StatsHourAreaChart";
import { BrazilStatesMap } from "@/components/stats/BrazilStatesMap";
import { TopCitiesBarChart } from "@/components/stats/TopCitiesBarChart";
import { StatsEnvironmentPie } from "@/components/stats/StatsEnvironmentPie";
import { StatsPhenomenonPie } from "@/components/stats/StatsPhenomenonPie";
import { StatsTagPie } from "@/components/stats/StatsTagPie";
import { HynekCardWithDialog } from "@/components/stats/HynekCardWithDialog";
import { CaseHeatmap } from "@/components/stats/CaseHeatmap";
import { Footer } from "@/components/layout/Footer";
import { t } from "@/lib/i18n";
import { FolderOpen, UsersRound, Bot, Radar } from "lucide-react";

export const dynamic = "force-dynamic";

export default function EstatisticasPage() {
  const {
    byYear,
    byMonth,
    byHour,
    byState,
    byCity,
    byEnvironment,
    byPhenomenon,
    byHynek,
    byObjectFormato,
    byObjectTamanho,
    byObjectMaterial,
    byEntityRaca,
    byEntityAparencia,
    byEntityAltura,
    byEntityComunicacao,
    byEntityComportamento,
    total,
  } = getStatsForCharts();
  const { byWitnessSex, byWitnessAgeRange, byWitnessOccupation } = getStatsForWitnesses();
  const countByYearMonth = getCaseCountByYearMonth();
  const { totalCases, totalWitnesses, totalBeings, totalObjects } = getStatsSummary();

  const summaryCards = [
    { label: t("ui.stats.totalCases"), value: totalCases, icon: FolderOpen },
    { label: t("ui.stats.totalWitnesses"), value: totalWitnesses, icon: UsersRound },
    { label: t("ui.stats.totalBeings"), value: totalBeings, icon: Bot },
    { label: t("ui.stats.totalObjects"), value: totalObjects, icon: Radar },
  ] as const;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-8 max-w-screen-2xl flex-1 flex flex-col gap-5">
        <h1 className="text-3xl font-bold text-foreground">{t("ui.stats.title")}</h1>

        {/* Primeira linha: 4 cards de totais (ícone + label + número) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
                <StatsEnvironmentPie data={byEnvironment} />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.phenomenon")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsPhenomenonPie data={byPhenomenon} />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Detalhes da testemunha: sexo, faixa etária, ocupação — antes do objeto */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsWitness")}</div>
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

          {/* Detalhes do Objeto: 3 pies por linha (4 col cada) */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsObject")}</div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.objectFormato")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byObjectFormato} emptyMessage="Nenhum formato registrado." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.objectTamanho")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byObjectTamanho} emptyMessage="Nenhum tamanho registrado." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.objectMaterial")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byObjectMaterial} emptyMessage="Nenhum material registrado." />
              </ChartAreaWithSkeleton>
            </div>
          </div>

          {/* Detalhes da Entidade: 3 pies por linha (4 col cada) */}
          <div className="lg:col-span-12 text-lg font-medium text-foreground px-1">{t("ui.stats.detailsEntity")}</div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityRaca")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byEntityRaca} emptyMessage="Nenhuma raça registrada." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityAparencia")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byEntityAparencia} emptyMessage="Nenhuma aparência registrada." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityAltura")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byEntityAltura} emptyMessage="Nenhuma altura registrada." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityComunicacao")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byEntityComunicacao} emptyMessage="Nenhuma comunicação registrada." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4 flex flex-col h-[360px]">
            <p className="text-sm font-medium text-foreground mb-2 shrink-0">{t("ui.stats.entityComportamento")}</p>
            <div className="flex-1 min-h-0 w-full">
              <ChartAreaWithSkeleton fallback={<Skeleton className="w-full h-full rounded-lg" />}>
                <StatsTagPie data={byEntityComportamento} emptyMessage="Nenhum comportamento registrado." />
              </ChartAreaWithSkeleton>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
