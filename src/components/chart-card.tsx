"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type ChartCardView = "chart" | "table";

type ChartCardProps = {
  title: string;
  coverageNote: string;
  excludedCount?: number;
  excludedLabel?: string;
  excludedDetail?: string;
  chartLabel: string;
  tableLabel: string;
  viewToggleLabel: string;
  controls?: React.ReactNode;
  chart: React.ReactNode;
  table: React.ReactNode;
};

export function ChartCard({
  title,
  coverageNote,
  excludedCount = 0,
  excludedLabel,
  excludedDetail,
  chartLabel,
  tableLabel,
  viewToggleLabel,
  controls,
  chart,
  table,
}: ChartCardProps) {
  const [view, setView] = useState<ChartCardView>("chart");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{coverageNote}</CardDescription>
        <CardAction className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">
          {excludedCount > 0 && excludedLabel ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge
                  variant="outline"
                  className="h-auto max-w-full shrink whitespace-normal text-left"
                  aria-label={excludedDetail ?? excludedLabel}
                >
                  {excludedLabel}
                </Badge>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs whitespace-normal text-left">
                {excludedDetail ?? excludedLabel}
              </TooltipContent>
            </Tooltip>
          ) : null}
          {controls}
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(value) => {
              if (value === "chart" || value === "table") setView(value);
            }}
            variant="outline"
            size="sm"
            spacing={0}
            aria-label={viewToggleLabel}
          >
            <ToggleGroupItem value="chart" aria-label={chartLabel}>
              {chartLabel}
            </ToggleGroupItem>
            <ToggleGroupItem value="table" aria-label={tableLabel}>
              {tableLabel}
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent>{view === "chart" ? chart : table}</CardContent>
    </Card>
  );
}
