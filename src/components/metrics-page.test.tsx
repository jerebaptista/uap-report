import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MetricsLoading } from "@/components/metrics-loading";
import { MetricsPage } from "@/components/metrics-page";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { MetricsCaseList } from "@/db/cases";
import type { MetricsChildRow } from "@/db/metrics-children";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { metricsCase } from "@/metrics/test-fixture";
import { renderWithProviders } from "@/test-utils";

let currentLocale: Locale = defaultLocale;
const loadMetricsCases = vi.fn<() => Promise<MetricsCaseList>>();
const loadMetricsChildren = vi.fn<() => Promise<MetricsChildRow[]>>();
const replace = vi.fn();
const refresh = vi.fn();
const push = vi.fn();

vi.mock("maplibre-gl", () => {
  class FakeMap {
    addControl = vi.fn();
    setStyle = vi.fn();
    setPaintProperty = vi.fn();
    setLayoutProperty = vi.fn();
    getCanvas = () => document.createElement("canvas");
    isStyleLoaded = () => true;
    on() {}
    addSource() {}
    addLayer() {}
    getSource() {
      return { setData: vi.fn() };
    }
    queryRenderedFeatures() {
      return [];
    }
    remove() {}
  }
  class NavigationControl {}
  return { Map: FakeMap, NavigationControl };
});

vi.mock("@/db/metrics-cases", () => ({
  loadMetricsCases: () => loadMetricsCases(),
}));

vi.mock("@/db/metrics-children", () => ({
  loadMetricsChildren: () => loadMetricsChildren(),
}));

vi.mock("@/db/municipality-labels", () => ({
  loadMunicipalityLabels: async () => new Map(),
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh, push }),
}));

beforeEach(() => {
  currentLocale = defaultLocale;
  loadMetricsCases.mockReset();
  loadMetricsChildren.mockReset();
  loadMetricsChildren.mockResolvedValue([]);
  replace.mockReset();
  refresh.mockReset();
  push.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ type: "FeatureCollection", features: [] }),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function renderMetricsPage(
  searchParams: { [key: string]: string | string[] | undefined } = {},
) {
  renderWithProviders(
    <TooltipProvider>{await MetricsPage({ searchParams })}</TooltipProvider>,
    currentLocale,
  );
}

describe("MetricsLoading", () => {
  it("renders the metrics loading skeleton", () => {
    const { container } = render(<MetricsLoading />);

    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(
      container.querySelector("[data-slot='hero-globe-loading']"),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll("[data-slot='skeleton']").length,
    ).toBeGreaterThan(0);
  });
});

describe.each(locales)("MetricsPage in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("shows the coverage count from every case the reader returns", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "one", occurredYear: 1954 }),
        metricsCase({ slug: "two", occurredYear: 1957 }),
      ],
      failures: [],
    });

    await renderMetricsPage();
    const dictionary = getDictionary(locale);

    expect(
      screen.getByRole("heading", { level: 1, name: dictionary.pages.home.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: dictionary.metrics.gridLabel }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(dictionary.metrics.coverageLabel).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(dictionary.metrics.coverage.replace("{count}", "2"))
        .length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(dictionary.metrics.heroTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: dictionary.metrics.heroGlobeLabel.replace("{count}", "2"),
      }),
    ).toHaveAttribute("data-mapped-count", "2");
    expect(screen.getByText(dictionary.metrics.heroMissing)).toBeInTheDocument();
    const hero = screen.getByText(dictionary.metrics.heroTitle);
    const grid = screen.getByRole("region", { name: dictionary.metrics.gridLabel });
    expect(
      hero.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText(dictionary.metrics.historyTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.seasonalityTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.matrixTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.dailyTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.mapTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.cityRankingTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.hynekTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.environmentTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.objectsTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.beingsTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.witnessesTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.witnessSexTitle)).toBeInTheDocument();
    expect(screen.getByText(dictionary.metrics.witnessAgeTitle)).toBeInTheDocument();
    expect(
      screen.getByText(dictionary.metrics.witnessOccupationTitle),
    ).toBeInTheDocument();
    expect(
      screen.getByText(dictionary.metrics.documentaryTitle),
    ).toBeInTheDocument();
    expect(
      screen.getByText(dictionary.metrics.documentarySourceClassNote, {
        exact: false,
      }),
    ).toBeInTheDocument();
  });

  it("keeps every documentary backing decade when decade is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "fifties",
          occurredYear: 1954,
          sourceCount: 1,
          mediaCount: 1,
        }),
        metricsCase({
          slug: "seventies",
          occurredYear: 1977,
          sourceCount: 1,
          mediaCount: 0,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ decade: "1950" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();
    const backingCard = screen
      .getByText(copy.documentaryTitle)
      .closest("[data-slot='card']");
    expect(backingCard).not.toBeNull();
    await user.click(
      backingCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.documentaryDecadeLabel
          .replace("{decade}", "1950")
          .replace("{withSource}", "1")
          .replace("{withMedia}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.documentaryDecadeLabel
          .replace("{decade}", "1970")
          .replace("{withSource}", "1")
          .replace("{withMedia}", "0"),
      }),
    ).toBeInTheDocument();
  });

  it("slices the city ranking by UF and keeps every city when city is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "curitiba",
          adminLevel1: "PR",
          adminLevel2: null,
          ibgeMunicipalityCode: "4106902",
        }),
        metricsCase({
          slug: "varginha",
          adminLevel1: "MG",
          adminLevel2: "Varginha",
          ibgeMunicipalityCode: "3170701",
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ uf: "PR" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();
    const rankingCard = screen
      .getByText(copy.cityRankingTitle)
      .closest("[data-slot='card']");
    expect(rankingCard).not.toBeNull();
    await user.click(
      rankingCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "4106902").replace("{uf}", "PR"),
          )
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "Varginha").replace("{uf}", "MG"),
          )
          .replace("{count}", "1"),
      }),
    ).not.toBeInTheDocument();
  });

  it("slices the city ranking by region", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "curitiba",
          adminLevel1: "PR",
          adminLevel2: null,
          ibgeMunicipalityCode: "4106902",
        }),
        metricsCase({
          slug: "varginha",
          adminLevel1: "MG",
          adminLevel2: "Varginha",
          ibgeMunicipalityCode: "3170701",
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ region: "sul" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();
    const rankingCard = screen
      .getByText(copy.cityRankingTitle)
      .closest("[data-slot='card']");
    expect(rankingCard).not.toBeNull();
    await user.click(
      rankingCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "4106902").replace("{uf}", "PR"),
          )
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "Varginha").replace("{uf}", "MG"),
          )
          .replace("{count}", "1"),
      }),
    ).not.toBeInTheDocument();
  });

  it("marks the city menu when the ranking city code is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "varginha",
          adminLevel1: "MG",
          adminLevel2: "Varginha",
          ibgeMunicipalityCode: "3170701",
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ city: "3170701" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: `${copy.city} (1)`, expanded: false }));
    expect(screen.getByRole("menuitemcheckbox", { name: "Varginha" })).toBeChecked();
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Varginha" }));
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });

  it("keeps every ranked city when city is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "curitiba",
          adminLevel1: "PR",
          adminLevel2: null,
          ibgeMunicipalityCode: "4106902",
        }),
        metricsCase({
          slug: "varginha",
          adminLevel1: "MG",
          adminLevel2: "Varginha",
          ibgeMunicipalityCode: "3170701",
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ city: "3170701" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();
    const rankingCard = screen
      .getByText(copy.cityRankingTitle)
      .closest("[data-slot='card']");
    expect(rankingCard).not.toBeNull();
    await user.click(
      rankingCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "4106902").replace("{uf}", "PR"),
          )
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.cityRankingCityLabel
          .replace(
            "{city}",
            copy.cityRankingPlace.replace("{city}", "Varginha").replace("{uf}", "MG"),
          )
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every UF on the origin map when uf is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "minas", adminLevel1: "MG" }),
        metricsCase({ slug: "paulo", adminLevel1: "SP" }),
      ],
      failures: [],
    });

    await renderMetricsPage({ uf: "MG" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(
      screen.getByRole("img", {
        name: copy.heroGlobeLabel.replace("{count}", "2"),
      }),
    ).toHaveAttribute("data-mapped-count", "2");
    expect(screen.getByText(copy.mapTitle)).toBeInTheDocument();
    const mapCard = screen.getByText(copy.mapTitle).closest("[data-slot='card']");
    expect(mapCard).not.toBeNull();
    await user.click(
      mapCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.mapUfLabel.replace("{uf}", "MG").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.mapUfLabel.replace("{uf}", "SP").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("shows the year series and the missing-year badge from the URL grain", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "one", occurredYear: 1954 }),
        {
          ...metricsCase({ slug: "two", occurredYear: 1957 }),
          occurredYear: Number.NaN,
        },
      ],
      failures: [],
    });

    await renderMetricsPage({ series: "year" });
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.historyTitle)).toBeInTheDocument();
    expect(
      screen.getByText(copy.historyExcluded.replace("{count}", "1")),
    ).toBeInTheDocument();
  });

  it("keeps every month on the seasonality chart when month is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "january",
          occurredYear: 1996,
          occurredMonth: 1,
        }),
        metricsCase({
          slug: "june",
          datePrecision: "MONTH",
          occurredYear: 1960,
          occurredMonth: 6,
          occurredDay: null,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ month: "1" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(screen.getByText(copy.seasonalityTitle)).toBeInTheDocument();
    const seasonalityCard = screen
      .getByText(copy.seasonalityTitle)
      .closest("[data-slot='card']");
    expect(seasonalityCard).not.toBeNull();
    await user.click(
      seasonalityCard!.querySelector(
        `[aria-label='${copy.tableView}']`,
      ) as HTMLElement,
    );
    expect(screen.getByRole("button", { name: copy.months["1"] })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.months["6"] })).toBeInTheDocument();
  });

  it("keeps every day period when period is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "dawn",
          dayPeriod: "DAWN",
          timeOfDayHour: 5,
        }),
        metricsCase({
          slug: "night",
          dayPeriod: "NIGHT",
          timeOfDayHour: 21,
        }),
        metricsCase({
          slug: "unknown",
          dayPeriod: "UNKNOWN",
          timeOfDayHour: null,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ period: "NIGHT" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(screen.getByText(copy.periodTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.periodCoverage.replace("{included}", "2").replace("{total}", "3"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        copy.periodExcluded
          .replace("{count}", "1")
          .replace("{reasons}", `${copy.periodReasons.missingPeriod} 1`),
      ),
    ).toBeInTheDocument();

    const periodCard = screen
      .getByText(copy.periodTitle)
      .closest("[data-slot='card']");
    expect(periodCard).not.toBeNull();
    await user.click(
      periodCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.periodBarLabel
          .replace("{period}", copy.periods.DAWN)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.periodBarLabel
          .replace("{period}", copy.periods.NIGHT)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every hour on the 24h clock when hour is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "dawn",
          dayPeriod: "DAWN",
          timeOfDayHour: 5,
        }),
        metricsCase({
          slug: "night",
          dayPeriod: "NIGHT",
          timeOfDayHour: 21,
        }),
        metricsCase({
          slug: "unknown",
          dayPeriod: "UNKNOWN",
          timeOfDayHour: null,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ hour: "21" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(screen.getByText(copy.hourTitle)).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.hourCoverage.replace("{included}", "2").replace("{total}", "3"),
      ),
    ).toBeInTheDocument();

    const hourCard = screen.getByText(copy.hourTitle).closest("[data-slot='card']");
    expect(hourCard).not.toBeNull();
    await user.click(
      hourCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "05h").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hourBarLabel.replace("{hour}", "21h").replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every year-month cell when ym is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "january",
          occurredYear: 1996,
          occurredMonth: 1,
        }),
        metricsCase({
          slug: "june",
          datePrecision: "MONTH",
          occurredYear: 1960,
          occurredMonth: 6,
          occurredDay: null,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ ym: "1996-01" });
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.matrixTitle)).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["1"])
          .replace("{year}", "1996")
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.matrixCell
          .replace("{month}", copy.months["6"])
          .replace("{year}", "1960")
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every occupied day on the daily chart when md is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "january",
          occurredYear: 1996,
          occurredMonth: 1,
          occurredDay: 20,
        }),
        metricsCase({
          slug: "june",
          occurredYear: 1960,
          occurredMonth: 6,
          occurredDay: 12,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({ md: "01-20" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();

    expect(screen.getByText(copy.dailyTitle)).toBeInTheDocument();
    const dailyCard = screen.getByText(copy.dailyTitle).closest("[data-slot='card']");
    expect(dailyCard).not.toBeNull();
    await user.click(
      dailyCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.dailyDayLabel
          .replace("{day}", "20")
          .replace("{month}", copy.months["1"]),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.dailyDayLabel
          .replace("{day}", "12")
          .replace("{month}", copy.months["6"]),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every Hynek bar when hynek is already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "nl", hynekScale: "NL", valleeClassification: "AN" }),
        metricsCase({ slug: "dd", hynekScale: "DD", valleeClassification: "MA" }),
      ],
      failures: [],
    });

    await renderMetricsPage({ hynek: "NL" });
    const copy = getDictionary(locale).metrics;
    const user = userEvent.setup();
    const hynekCard = screen.getByText(copy.hynekTitle).closest("[data-slot='card']");
    expect(hynekCard).not.toBeNull();
    await user.click(
      hynekCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    expect(
      screen.getByRole("button", {
        name: copy.hynekBarLabel
          .replace("{scale}", copy.hynekScales.NL)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hynekBarLabel
          .replace("{scale}", copy.hynekScales.DD)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("keeps every Hynek by Vallée cell when hynek and vallee are already in the URL", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "nl", hynekScale: "NL", valleeClassification: "AN" }),
        metricsCase({
          slug: "ce-iii",
          hynekScale: "CE_III",
          valleeClassification: "CE",
        }),
        metricsCase({
          slug: "curitiba",
          caseCode: "1475",
          hynekScale: "DD",
          valleeClassification: null,
        }),
      ],
      failures: [],
    });

    await renderMetricsPage({
      hynek: "NL",
      vallee: "AN",
      hynekView: "matrix",
    });
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.hynekMatrixTitle)).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        copy.hynekMatrixExcluded
          .replace("{count}", "1")
          .replace(
            "{reasons}",
            `${copy.hynekMatrixReasons.missingVallee} 1`,
          ),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hynekMatrixCell
          .replace("{hynek}", copy.hynekScales.NL)
          .replace("{vallee}", copy.valleeClasses.AN)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: copy.hynekMatrixCell
          .replace("{hynek}", copy.hynekScales.CE_III)
          .replace("{vallee}", copy.valleeClasses.CE)
          .replace("{count}", "1"),
      }),
    ).toBeInTheDocument();
  });

  it("joins child counts on the server and keeps URL filters on the objects report", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "with-objects", caseCode: "2001", occurredYear: 1954 }),
        metricsCase({ slug: "later", caseCode: "2002", occurredYear: 1977 }),
      ],
      failures: [],
    });
    loadMetricsChildren.mockResolvedValue([
      {
        caseCode: "2001",
        slug: "with-objects",
        objectCount: 1,
        beingCount: 2,
        witnesses: [],
      },
      {
        caseCode: "2002",
        slug: "later",
        objectCount: 0,
        beingCount: 0,
        witnesses: [],
      },
    ]);

    await renderMetricsPage({ year: "1954" });
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(
        copy.objectsCoverage.replace("{included}", "1").replace("{total}", "1"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.beingsCoverage.replace("{included}", "1").replace("{total}", "1"),
      ),
    ).toBeInTheDocument();
    const environment = screen.getByText(copy.environmentTitle);
    const objects = screen.getByText(copy.objectsTitle);
    expect(
      environment.compareDocumentPosition(objects) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("joins witness counts on the server, counts redacted rows, and keeps URL filters", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "with-witnesses", caseCode: "7383", occurredYear: 1954 }),
        metricsCase({ slug: "later", caseCode: "2002", occurredYear: 1977 }),
      ],
      failures: [],
    });
    loadMetricsChildren.mockResolvedValue([
      {
        caseCode: "7383",
        slug: "with-witnesses",
        objectCount: 0,
        beingCount: 0,
        witnesses: [
          {
            sex: null,
            personSex: "UNKNOWN",
            ageYears: null,
            ageBracket: null,
            occupation: null,
            redactedAt: new Date("2020-01-01T00:00:00.000Z"),
            personRedactedAt: new Date("2020-01-01T00:00:00.000Z"),
          },
          {
            sex: null,
            personSex: "UNKNOWN",
            ageYears: null,
            ageBracket: null,
            occupation: null,
            redactedAt: null,
            personRedactedAt: null,
          },
        ],
      },
      {
        caseCode: "2002",
        slug: "later",
        objectCount: 0,
        beingCount: 0,
        witnesses: [],
      },
    ]);

    await renderMetricsPage({ year: "1954" });
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(
        copy.witnessesCoverage.replace("{included}", "1").replace("{total}", "1"),
      ),
    ).toBeInTheDocument();
    const objects = screen.getByText(copy.objectsTitle);
    const witnesses = screen.getByText(copy.witnessesTitle);
    expect(
      objects.compareDocumentPosition(witnesses) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByText(/zero testemunhas/i)).not.toBeInTheDocument();

    const user = userEvent.setup();
    const witnessCard = witnesses.closest("[data-slot='card']");
    expect(witnessCard).not.toBeNull();
    await user.click(
      witnessCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    const multipleRow = screen
      .getByRole("cell", { name: copy.witnessCountBuckets.multiple })
      .closest("tr");
    const singleRow = screen
      .getByRole("cell", { name: copy.witnessCountBuckets.single })
      .closest("tr");
    expect(multipleRow).toHaveTextContent("1");
    expect(singleRow).toHaveTextContent("0");
  });

  it("places the witness profile after the witness count card and keeps URL filters", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({ slug: "with-profile", caseCode: "2001", occurredYear: 1954 }),
        metricsCase({ slug: "later", caseCode: "2002", occurredYear: 1977 }),
      ],
      failures: [],
    });
    loadMetricsChildren.mockResolvedValue([
      {
        caseCode: "2001",
        slug: "with-profile",
        objectCount: 0,
        beingCount: 0,
        witnesses: [
          {
            sex: "MALE",
            personSex: "UNKNOWN",
            ageYears: 24,
            ageBracket: null,
            occupation: "Role One",
            redactedAt: null,
            personRedactedAt: null,
          },
          {
            sex: "UNKNOWN",
            personSex: "MALE",
            ageYears: null,
            ageBracket: null,
            occupation: null,
            redactedAt: null,
            personRedactedAt: null,
          },
          {
            sex: "MALE",
            personSex: "MALE",
            ageYears: null,
            ageBracket: null,
            occupation: null,
            redactedAt: new Date("2020-01-01T00:00:00.000Z"),
            personRedactedAt: null,
          },
        ],
      },
      {
        caseCode: "2002",
        slug: "later",
        objectCount: 0,
        beingCount: 0,
        witnesses: [
          {
            sex: "FEMALE",
            personSex: "FEMALE",
            ageYears: 40,
            ageBracket: null,
            occupation: "Role Two",
            redactedAt: null,
            personRedactedAt: null,
          },
        ],
      },
    ]);

    await renderMetricsPage({ year: "1954" });
    const copy = getDictionary(locale).metrics;

    const witnesses = screen.getByText(copy.witnessesTitle);
    const sex = screen.getByText(copy.witnessSexTitle);
    expect(
      witnesses.compareDocumentPosition(sex) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getAllByText(
        copy.witnessProfileCoverage
          .replace("{witnesses}", "3")
          .replace("{cases}", "1")
          .replace("{total}", "1"),
      ).length,
    ).toBe(3);
    expect(screen.queryByText("Role Two")).not.toBeInTheDocument();
    expect(screen.queryByText("Fixture Witness")).not.toBeInTheDocument();

    const user = userEvent.setup();
    const sexCard = sex.closest("[data-slot='card']");
    expect(sexCard).not.toBeNull();
    await user.click(
      sexCard!.querySelector(`[aria-label='${copy.tableView}']`) as HTMLElement,
    );
    const maleRow = screen
      .getByRole("cell", { name: copy.witnessSexBuckets.male })
      .closest("tr");
    const femaleRow = screen
      .getByRole("cell", { name: copy.witnessSexBuckets.female })
      .closest("tr");
    expect(maleRow).toHaveTextContent("2");
    expect(femaleRow).toHaveTextContent("0");
  });

  it("keeps child counts for a metrics case whose caseCode is null", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [
        metricsCase({
          slug: "uncoded-with-objects",
          caseCode: null,
          occurredYear: 1954,
        }),
      ],
      failures: [],
    });
    loadMetricsChildren.mockResolvedValue([
      {
        caseCode: null,
        slug: "uncoded-with-objects",
        objectCount: 1,
        beingCount: 2,
        witnesses: [],
      },
    ]);

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(
        copy.objectsCoverage.replace("{included}", "1").replace("{total}", "1"),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        copy.beingsCoverage.replace("{included}", "1").replace("{total}", "1"),
      ),
    ).toBeInTheDocument();
  });

  it("shows the empty state when the reader returns no cases", async () => {
    loadMetricsCases.mockResolvedValue({ cases: [], failures: [] });

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.emptyDescription)).toBeInTheDocument();
    expect(screen.queryByText(copy.heroTitle)).not.toBeInTheDocument();
  });

  it("shows the read error without treating it as an empty archive", async () => {
    loadMetricsCases.mockRejectedValue(new Error("read failed"));

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(screen.getByText(copy.errorTitle)).toBeInTheDocument();
    expect(screen.queryByText(copy.heroTitle)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.retry })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: copy.retry })).not.toBeInTheDocument();
    expect(screen.queryByText(copy.emptyTitle)).not.toBeInTheDocument();
  });

  it("refreshes the route when retry is clicked after a read error", async () => {
    const user = userEvent.setup();
    loadMetricsCases.mockRejectedValue(new Error("read failed"));

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    await user.click(screen.getByRole("button", { name: copy.retry }));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("lists validation failures with case code and field", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [],
      failures: [
        { caseCode: "1001", field: "occurredMonth", message: "required" },
      ],
    });

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(copy.excluded.replace("{count}", "1")),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(copy.coverage.replace("{count}", "0")).length,
    ).toBeGreaterThan(0);
  });

  it("counts uncoded failures separately and coded failures once", async () => {
    loadMetricsCases.mockResolvedValue({
      cases: [],
      failures: [
        { caseCode: null, field: "occurredMonth", message: "required" },
        { caseCode: null, field: "occurredMonth", message: "required" },
        { caseCode: "", field: "slug", message: "required" },
        { caseCode: "1001", field: "occurredMonth", message: "required" },
        { caseCode: "1001", field: "slug", message: "required" },
      ],
    });

    await renderMetricsPage();
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByText(copy.excluded.replace("{count}", "4")),
    ).toBeInTheDocument();
  });
});
