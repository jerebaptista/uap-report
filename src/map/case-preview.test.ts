import { describe, expect, it } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";

import { formatCaseDate, formatCasePlace } from "./case-preview";
import { FIXTURE_FAR, FIXTURE_NEARBY_B, FIXTURE_NO_RADIUS, FIXTURE_SHARED_A } from "./test-fixture";

const copy = getDictionary("pt-BR").map.selection;

const date = (
  occurredOn: string,
  datePrecision: "EXACT" | "MONTH" | "YEAR" | "DECADE" | "APPROXIMATE",
  locale = "pt-BR",
) => formatCaseDate({ occurredOn, datePrecision, occurredYear: Number(occurredOn.slice(0, 4)) }, locale, copy);

describe("formatCaseDate", () => {
  it("prints the full date only for an exact date", () => {
    expect(date("2005-07-14", "EXACT")).toBe("14 de julho de 2005");
  });

  it("prints month and year for a month-precision case", () => {
    expect(date("2005-07-01", "MONTH")).toBe("julho de 2005");
  });

  it("prints only the year for a year-only case, not its January anchor", () => {
    expect(date("1998-01-01", "YEAR")).toBe("1998");
  });

  it("prints a decade and an approximate year as such", () => {
    expect(date("1970-01-01", "DECADE")).toBe("Década de 1970");
    expect(date("1998-01-01", "APPROXIMATE")).toBe("Por volta de 1998");
  });

  it("does not shift the day with the machine time zone", () => {
    expect(date("2005-01-01", "EXACT")).toBe("1 de janeiro de 2005");
    expect(date("2005-12-31", "EXACT", "pt-PT")).toBe("31 de dezembro de 2005");
  });
});

describe("formatCasePlace", () => {
  it("joins municipality and state", () => {
    expect(formatCasePlace(FIXTURE_NEARBY_B)).toBe("Cidade Teste Beta, SP");
    expect(formatCasePlace(FIXTURE_SHARED_A)).toBe("Cidade Teste Alfa, MG");
  });

  it("shows the state name for a state-only case", () => {
    expect(formatCasePlace(FIXTURE_FAR)).toBe("Minas Gerais");
  });

  it("is null when the case has no place data", () => {
    expect(formatCasePlace(FIXTURE_NO_RADIUS)).toBeNull();
  });
});
