"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ChartCard } from "@/components/chart-card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useI18n } from "@/i18n/provider";
import {
  documentaryBackingGrid,
  shareOfDenominator,
  type MatrixResult,
} from "@/metrics/aggregate";
import { applySelection } from "@/metrics/filter";
import {
  metricsHref,
  type FilterState,
  type ViewState,
} from "@/metrics/url";

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

function formatShare(count: number, denominator: number) {
  const value = shareOfDenominator(count, denominator);
  return `${Number.isInteger(value) ? String(value) : value.toFixed(1)}%`;
}

function columnTotal(result: MatrixResult, column: "withSource" | "withMedia") {
  return result.cells
    .filter((cell) => cell.column === column)
    .reduce((sum, cell) => sum + cell.count, 0);
}

export function DocumentaryBacking({
  result,
  filters,
  view,
}: {
  result: MatrixResult;
  filters: FilterState;
  view: ViewState;
}) {
  const router = useRouter();
  const { dictionary } = useI18n();
  const copy = dictionary.metrics;
  const rows = documentaryBackingGrid(result);
  const withSource = columnTotal(result, "withSource");
  const withMedia = columnTotal(result, "withMedia");
  const chartConfig = {
    withSource: {
      label: copy.tableWithSource,
      color: "var(--chart-1)",
    },
    withMedia: {
      label: copy.tableWithMedia,
      color: "var(--chart-2)",
    },
  } satisfies ChartConfig;

  function go(nextFilters: FilterState) {
    router.replace(metricsHref(nextFilters, view), { scroll: false });
  }

  function selectDecade(decade: string) {
    go(applySelection(filters, { dimension: "decade", value: decade }));
  }

  function decadeLabel(row: { decade: string; withSource: number; withMedia: number }) {
    return copy.documentaryDecadeLabel
      .replace("{decade}", row.decade)
      .replace("{withSource}", String(row.withSource))
      .replace("{withMedia}", String(row.withMedia));
  }

  const coverageNote = [
    fill(copy.documentaryCoverage, {
      withSource: String(withSource),
      withMedia: String(withMedia),
      total: String(result.denominator),
    }),
    copy.documentaryMediaNote,
    copy.documentarySourceClassNote,
  ].join(" ");

  return (
    <ChartCard
      title={copy.documentaryTitle}
      coverageNote={coverageNote}
      excludedCount={result.unknownCount}
      excludedLabel={
        result.unknownCount > 0
          ? fill(copy.documentaryExcluded, { count: String(result.unknownCount) })
          : undefined
      }
      chartLabel={copy.chartView}
      tableLabel={copy.tableView}
      viewToggleLabel={copy.viewToggle}
      chart={
        rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{copy.documentaryEmpty}</p>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-[2/1] w-full">
            <BarChart data={rows} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="decade" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="withSource"
                fill="var(--color-withSource)"
                radius={4}
                onClick={(entry) => {
                  const payload = entry as {
                    payload?: { decade?: string };
                    decade?: string;
                  };
                  const decade = payload.payload?.decade ?? payload.decade;
                  if (decade) selectDecade(decade);
                }}
              />
              <Bar
                dataKey="withMedia"
                fill="var(--color-withMedia)"
                radius={4}
                onClick={(entry) => {
                  const payload = entry as {
                    payload?: { decade?: string };
                    decade?: string;
                  };
                  const decade = payload.payload?.decade ?? payload.decade;
                  if (decade) selectDecade(decade);
                }}
              />
            </BarChart>
          </ChartContainer>
        )
      }
      table={
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{copy.decade}</TableHead>
              <TableHead>{copy.tableCount}</TableHead>
              <TableHead>{copy.tableWithSource}</TableHead>
              <TableHead>{copy.tableWithMedia}</TableHead>
              <TableHead>{copy.tableShare}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.decade}>
                <TableCell>
                  <button
                    type="button"
                    className="underline-offset-4 hover:underline"
                    aria-label={decadeLabel(row)}
                    onClick={() => selectDecade(row.decade)}
                  >
                    {row.decade}
                  </button>
                </TableCell>
                <TableCell>{row.cases}</TableCell>
                <TableCell>{row.withSource}</TableCell>
                <TableCell>{row.withMedia}</TableCell>
                <TableCell>{formatShare(row.cases, result.denominator)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    />
  );
}
