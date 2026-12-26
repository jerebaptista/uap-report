"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { meshLevel } from "@/metrics/aggregate";

const MESH_CLASS = {
  0: "bg-mesh-0 hover:bg-mesh-0 dark:hover:bg-mesh-0",
  1: "bg-mesh-1 hover:bg-mesh-1 dark:hover:bg-mesh-1",
  2: "bg-mesh-2 hover:bg-mesh-2 dark:hover:bg-mesh-2",
  3: "bg-mesh-3 hover:bg-mesh-3 dark:hover:bg-mesh-3",
  4: "bg-mesh-4 hover:bg-mesh-4 dark:hover:bg-mesh-4",
} as const;

export type CrossMatrixCell = {
  key: string;
  count: number;
};

export type CrossMatrixRow = {
  key: string;
  label: string;
  cells: CrossMatrixCell[];
};

export type CrossMatrixProps = {
  rows: CrossMatrixRow[];
  columnKeys: readonly string[];
  columnLabel: (key: string) => string;
  gridLabel: string;
  rowHeaderLabel: string;
  cellLabel: (rowKey: string, columnKey: string, count: number) => string;
  isSelected: (rowKey: string, columnKey: string) => boolean;
  onSelectCell: (rowKey: string, columnKey: string) => void;
  empty: boolean;
  emptyMessage: string;
  cellIdPrefix?: string;
  rowHeaderMinWidth?: string;
};

function resolveFocus(
  rows: CrossMatrixRow[],
  columnKeys: readonly string[],
  focus: { row: string; column: string },
) {
  if (rows.length === 0 || columnKeys.length === 0) {
    return { row: "", column: columnKeys[0] ?? "" };
  }
  const row = rows.find((item) => item.key === focus.row) ?? rows[0];
  const column = row.cells.some((cell) => cell.key === focus.column)
    ? focus.column
    : (row.cells[0]?.key ?? columnKeys[0]);
  return { row: row.key, column };
}

export function CrossMatrix({
  rows,
  columnKeys,
  columnLabel,
  gridLabel,
  rowHeaderLabel,
  cellLabel,
  isSelected,
  onSelectCell,
  empty,
  emptyMessage,
  cellIdPrefix = "cross",
  rowHeaderMinWidth = "8rem",
}: CrossMatrixProps) {
  const [focus, setFocus] = useState({
    row: rows[0]?.key ?? "",
    column: columnKeys[0] ?? "",
  });
  const activeFocus = resolveFocus(rows, columnKeys, focus);
  const gridRef = useRef<HTMLDivElement>(null);
  const maxCount = rows.reduce(
    (max, row) => Math.max(max, ...row.cells.map((cell) => cell.count)),
    0,
  );

  function cellDomId(rowKey: string, columnKey: string) {
    return `${cellIdPrefix}-${rowKey}-${columnKey}`;
  }

  function moveFocus(rowIndex: number, columnIndex: number) {
    const row = rows[rowIndex]?.key;
    const column = rows[rowIndex]?.cells[columnIndex]?.key;
    if (!row || !column) return;
    setFocus({ row, column });
    gridRef.current
      ?.querySelector<HTMLElement>(`#${cellDomId(row, column)}`)
      ?.focus();
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const rowIndex = rows.findIndex((row) => row.key === activeFocus.row);
    const columnIndex = rows[rowIndex]?.cells.findIndex(
      (cell) => cell.key === activeFocus.column,
    );
    if (rowIndex < 0 || columnIndex === undefined || columnIndex < 0) return;
    const lastColumn = columnKeys.length - 1;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (columnIndex < lastColumn) moveFocus(rowIndex, columnIndex + 1);
      else if (rowIndex < rows.length - 1) moveFocus(rowIndex + 1, 0);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (columnIndex > 0) moveFocus(rowIndex, columnIndex - 1);
      else if (rowIndex > 0) moveFocus(rowIndex - 1, lastColumn);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (rowIndex < rows.length - 1) moveFocus(rowIndex + 1, columnIndex);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (rowIndex > 0) moveFocus(rowIndex - 1, columnIndex);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(rowIndex, 0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(rowIndex, lastColumn);
    }
  }

  if (empty) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto scroll-smooth">
      <div
        ref={gridRef}
        role="grid"
        aria-label={gridLabel}
        className="inline-grid min-w-max gap-1"
        style={{
          gridTemplateColumns: `minmax(${rowHeaderMinWidth}, auto) repeat(${columnKeys.length}, 2.25rem)`,
        }}
        onKeyDown={onGridKeyDown}
      >
        <div role="row" className="contents">
          <div role="columnheader" className="sr-only">
            {rowHeaderLabel}
          </div>
          {columnKeys.map((column) => (
            <div
              key={column}
              role="columnheader"
              className="text-center text-xs text-muted-foreground"
            >
              {columnLabel(column)}
            </div>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.key} role="row" className="contents">
            <div
              role="rowheader"
              className="pr-2 text-right text-xs text-muted-foreground"
            >
              {row.label}
            </div>
            {row.cells.map((cell) => {
              const selected = isSelected(row.key, cell.key);
              const focused =
                activeFocus.row === row.key && activeFocus.column === cell.key;
              return (
                <div key={cell.key} role="gridcell">
                  <Button
                    id={cellDomId(row.key, cell.key)}
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    tabIndex={focused ? 0 : -1}
                    aria-label={cellLabel(row.key, cell.key, cell.count)}
                    aria-pressed={selected}
                    className={`size-8 rounded-sm p-0 hover:opacity-90 ${MESH_CLASS[meshLevel(cell.count, maxCount)]} ${selected ? "ring-2 ring-ring" : ""}`}
                    onFocus={() => setFocus({ row: row.key, column: cell.key })}
                    onClick={() => onSelectCell(row.key, cell.key)}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
