// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { CASE_INDEX_COLUMNS, caseIndexRowSchema, toCaseIndexRows } from "./rows";
import { buildCaseIndexUpsertSql } from "./upsert";

const seedRows = z
  .array(caseIndexRowSchema)
  .parse(JSON.parse(readFileSync(join(process.cwd(), "prisma/seed-data/case-index.json"), "utf8")));

describe("prisma/seed-data/case-index.json", () => {
  it("has the 360 cases of the Fenomenum index, each id once", () => {
    expect(seedRows).toHaveLength(360);
    expect(new Set(seedRows.map((row) => row.id)).size).toBe(360);
  });

  it("keeps the 39 cases without a cited city, without city", () => {
    const noCity = seedRows.filter((row) => row.pin_status === "no_city_cited");
    expect(noCity).toHaveLength(39);
    expect(noCity.every((row) => row.city === null && row.pin_ids.length === 0)).toBe(true);
  });

  it("never gives an event date to a case whose date is unknown", () => {
    const unknown = seedRows.filter((row) => row.date_precision === "unknown");
    expect(unknown.length).toBeGreaterThan(0);
    for (const row of unknown) {
      expect([row.occurred_year, row.occurred_month, row.occurred_day]).toEqual([null, null, null]);
    }
  });
});

describe("toCaseIndexRows", () => {
  const index = {
    pins: [
      { pin_id: "br-rosmead", geocode: { needs_human_review: true } },
      { pin_id: "br-other", geocode: { needs_human_review: false } },
    ],
    cases: [
      {
        case_id: "fnm-1",
        name: "Caso Um",
        kind: "individual",
        location: {
          country_code: "BR",
          country: "Brasil",
          continent: "América do Sul",
          region: "Paraná",
          city: "Curitiba",
          neighborhood: null,
          location_precision: "CITY",
          reviewed_by_agent: true,
        },
        event_date: {
          year: 1989,
          month: null,
          day: null,
          date_precision: "YEAR",
          date_note: "Em 1989",
        },
        date_fallback: null,
        sources: {
          fenomenum: [
            { post_id: 1, url: "https://example.com/um/", title: "Um", published: "2022-03-10", role: "primary" },
            { post_id: 2, url: "https://example.com/dois/", title: "Dois", published: "2022-03-11", role: "merged" },
          ],
          external_links: [],
        },
        series_id: null,
        doubt: null,
        flags: [],
        pin_ids: ["br-rosmead", "br-other"],
        pin_status: "pinned",
      },
      {
        case_id: "fnm-3",
        name: "Caso Sem Cidade",
        kind: "individual",
        location: {
          country_code: "AR",
          country: "Argentina",
          continent: null,
          region: null,
          city: null,
          neighborhood: null,
          location_precision: "COUNTRY",
          reviewed_by_agent: false,
        },
        event_date: { year: null, month: null, day: null, date_precision: "UNKNOWN", date_note: null },
        date_fallback: { kind: "publication_date", date: "2022-04-08" },
        sources: {
          fenomenum: [
            { post_id: 3, url: "https://example.com/tres/", title: "Três", published: "2022-04-08", role: "primary" },
          ],
          external_links: ["https://example.com/ext"],
        },
        series_id: null,
        doubt: null,
        flags: [],
        pin_ids: [],
        pin_status: "no_city_cited",
      },
    ],
  };

  it("copies what the index has and flags a pin that needs review", () => {
    const [first] = toCaseIndexRows(index);
    expect(first).toMatchObject({
      id: "fnm-1",
      city: "Curitiba",
      admin_level_1: "Paraná",
      location_precision: "city",
      date_precision: "year",
      occurred_year: 1989,
      occurred_month: null,
      pin_needs_review: true,
      source_post_id: 1,
      merged_post_ids: [2],
    });
  });

  it("keeps an unknown city and date as NULL and labels the publication fallback", () => {
    const [, second] = toCaseIndexRows(index);
    expect(second).toMatchObject({
      city: null,
      admin_level_1: null,
      occurred_year: null,
      date_precision: "unknown",
      publication_date_fallback: "2022-04-08",
      pin_needs_review: null,
    });
  });

  it("rejects a case that cites a pin the index does not have", () => {
    const broken = structuredClone(index);
    broken.cases[0].pin_ids = ["missing"];
    expect(() => toCaseIndexRows(broken)).toThrow(/unknown pin missing/);
  });
});

describe("buildCaseIndexUpsertSql", () => {
  it("upserts every column by id", () => {
    const sql = buildCaseIndexUpsertSql();
    expect(sql).toContain("ON CONFLICT (id) DO UPDATE SET");
    for (const column of CASE_INDEX_COLUMNS) {
      expect(sql).toContain(`"${column}"`);
    }
    expect(sql).not.toContain('"id" = EXCLUDED."id"');
  });
});
