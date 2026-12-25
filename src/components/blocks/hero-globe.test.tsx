import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HeroGlobe } from "@/components/blocks/hero-globe";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { metricsCase } from "@/metrics/test-fixture";
import { renderWithProviders } from "@/test-utils";

const brazil = metricsCase({ slug: "varginha", caseCode: "1001" });
const paraguay = metricsCase({
  slug: "leverger",
  caseCode: "1016",
  countryCode: "PY",
  adminLevel1: "Asuncion",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: "Asuncion",
  coordinates: { latitude: -25.3, longitude: -57.63 },
});
const missing = metricsCase({
  slug: "sem-ponto",
  coordinates: null,
  locationPrecision: "UNKNOWN",
});

const demoCopy = [
  "San Francisco",
  "New York",
  "London",
  "Lagos",
  "Singapore",
  "Tokyo",
  "Start deploying",
  "See the network map",
  "Deploy once",
  "Orbit",
];

function renderHero(locale: Locale, cases = [brazil, paraguay, missing]) {
  return renderWithProviders(<HeroGlobe cases={cases} />, locale);
}

describe.each(locales)("HeroGlobe in %s", (locale) => {
  it("maps stored coordinates, keeps Paraguay, and counts cases without a point", () => {
    renderHero(locale);
    const copy = getDictionary(locale).metrics;
    const globe = screen.getByRole("img", {
      name: copy.heroGlobeLabel.replace("{count}", "2"),
    });

    expect(screen.getByRole("heading", { name: copy.heroTitle })).toBeInTheDocument();
    expect(screen.getByText(copy.heroDescription)).toBeInTheDocument();
    expect(screen.getByText(copy.heroMapped)).toBeInTheDocument();
    expect(screen.getByText(copy.heroMissing)).toBeInTheDocument();
    expect(globe).toHaveAttribute("data-mapped-count", "2");
    expect(globe).toHaveAttribute("data-missing-count", "1");
    expect(screen.getAllByText("2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1").length).toBeGreaterThan(0);
  });

  it("shows a zero count when every case has coordinates", () => {
    renderHero(locale, [brazil, paraguay]);
    const copy = getDictionary(locale).metrics;

    expect(
      screen.getByRole("img", {
        name: copy.heroGlobeLabel.replace("{count}", "2"),
      }),
    ).toHaveAttribute("data-missing-count", "0");
    expect(screen.getByText(copy.heroMissing)).toBeInTheDocument();
    expect(screen.getAllByText("0").length).toBeGreaterThan(0);
  });

  it("does not copy Velora demo cities, arcs or calls to action", () => {
    renderHero(locale);

    for (const text of demoCopy) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the split layout and stacks the globe under the copy on a narrow screen", () => {
    const { container } = renderHero(defaultLocale);
    const grid = container.querySelector("[data-slot='hero-globe'] > div:last-child");

    expect(grid?.className).toContain("lg:grid-cols-2");
    expect(grid?.className).toContain("grid");
  });
});
