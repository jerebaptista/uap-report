declare module "react-calendar-heatmap" {
  import type { ComponentType } from "react";

  export interface HeatmapValue {
    date: string;
    count: number;
  }

  export interface CalendarHeatmapProps {
    values: HeatmapValue[];
    startDate?: Date | string | number;
    endDate?: Date | string | number;
    showMonthLabels?: boolean;
    showWeekdayLabels?: boolean;
    showOutOfRangeDays?: boolean;
    horizontal?: boolean;
    gutterSize?: number;
    onClick?: (value: HeatmapValue | undefined) => void;
    onMouseOver?: (event: React.MouseEvent, value: HeatmapValue | undefined) => void;
    onMouseLeave?: (event: React.MouseEvent, value: HeatmapValue | undefined) => void;
    titleForValue?: (value: HeatmapValue | undefined) => string;
    tooltipDataAttrs?: Record<string, unknown> | ((value: HeatmapValue | undefined) => Record<string, unknown>);
    classForValue?: (value: HeatmapValue | undefined) => string;
    monthLabels?: string[];
    weekdayLabels?: string[];
    transformDayElement?: (element: React.ReactElement, value: HeatmapValue | undefined, index: number) => React.ReactElement;
  }

  const CalendarHeatmap: ComponentType<CalendarHeatmapProps>;
  export default CalendarHeatmap;
}
