import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ChartCard } from "@/components/chart-card";
import { TooltipProvider } from "@/components/ui/tooltip";

function renderChartCard(
  props: Partial<React.ComponentProps<typeof ChartCard>> = {},
) {
  return render(
    <TooltipProvider>
      <ChartCard
        title="Casos na base"
        coverageNote="2 casos lidos, sem filtro de status."
        chartLabel="Gráfico"
        tableLabel="Tabela"
        viewToggleLabel="Alternar gráfico ou tabela"
        chart={<p>visão do gráfico</p>}
        table={<p>visão da tabela</p>}
        {...props}
      />
    </TooltipProvider>,
  );
}

describe("ChartCard", () => {
  it("shows the chart view first and switches to the accessible table", async () => {
    const user = userEvent.setup();
    renderChartCard();

    expect(screen.getByText("visão do gráfico")).toBeInTheDocument();
    expect(screen.queryByText("visão da tabela")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Tabela" }));

    expect(screen.getByText("visão da tabela")).toBeInTheDocument();
    expect(screen.queryByText("visão do gráfico")).not.toBeInTheDocument();
  });

  it("shows the excluded badge when cases are left out", () => {
    renderChartCard({
      excludedCount: 1,
      excludedLabel: "1 fora da métrica",
    });

    expect(screen.getByText("1 fora da métrica")).toBeInTheDocument();
  });

  it("keeps a compact excluded badge and shows the full detail in the tooltip", async () => {
    const user = userEvent.setup();
    renderChartCard({
      excludedCount: 4,
      excludedLabel: "4 de fora",
      excludedDetail:
        "4 de fora: precisão só de ano 1, precisão só de década 1, data aproximada 1, sem mês 1",
    });

    const badge = screen.getByText("4 de fora");
    expect(badge).toHaveClass("whitespace-normal", "max-w-full");
    expect(badge).toHaveAttribute(
      "aria-label",
      "4 de fora: precisão só de ano 1, precisão só de década 1, data aproximada 1, sem mês 1",
    );

    await user.hover(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "4 de fora: precisão só de ano 1, precisão só de década 1, data aproximada 1, sem mês 1",
    );
  });
});
