// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { createCaseRepository } from "./cases";
import type { Database } from "./client";
import { createMediaRepository } from "./media";
import { createSourceRepository } from "./sources";
import {
  createTestDatabase,
  describeWithDatabase,
  truncateDomainTables,
} from "./testing";

const draft = {
  slug: "fixture-draft-metrics",
  title: "FIXTURE draft metrics (not a real case)",
  caseCode: "1001",
  fenomId: null,
  occurredOn: "2001-01-01",
  datePrecision: "YEAR",
  occurredYear: 2001,
  status: "DRAFT",
  obsidianMarkdown: "# fixture draft\nbody stays off the metrics list",
} as const;

const published = {
  slug: "fixture-published-metrics",
  title: "FIXTURE published metrics (not a real case)",
  caseCode: "1002",
  fenomId: "fnm-1002",
  occurredOn: "2002-06-15",
  datePrecision: "EXACT",
  occurredYear: 2002,
  occurredMonth: 6,
  occurredDay: 15,
  coordinates: { latitude: 0.5, longitude: 0.25 },
  locationPrecision: "CITY_CENTROID",
  status: "PUBLISHED",
  obsidianMarkdown: "# fixture published",
} as const;

describeWithDatabase("metrics case reads on PostgreSQL with PostGIS", () => {
  let db: Database;

  beforeAll(() => {
    db = createTestDatabase();
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  beforeEach(async () => {
    await truncateDomainTables(db);
  });

  it("lists every status, counts sources and media, and keeps Markdown off the list", async () => {
    const cases = createCaseRepository(db);
    const draftCase = await cases.create(draft);
    const publishedCase = await cases.create(published);

    await createSourceRepository(db).add(draftCase.id, {
      kind: "ARTICLE",
      title: "Fonte fixture",
    });
    await createMediaRepository(db).add(draftCase.id, {
      kind: "PHOTO",
      storageUrl: "https://storage.example.org/pending.jpg",
      isApproved: false,
    });

    const listed = await cases.listMetricsCases();
    expect(listed.failures).toEqual([]);
    expect(listed.cases.map((row) => row.slug)).toEqual([
      "fixture-draft-metrics",
      "fixture-published-metrics",
    ]);
    expect(listed.cases[0]).toMatchObject({
      caseCode: "1001",
      fenomId: null,
      status: "DRAFT",
      sourceCount: 1,
      mediaCount: 1,
    });
    expect(listed.cases[0]).not.toHaveProperty("obsidianMarkdown");
    expect(listed.cases[1]).toMatchObject({
      caseCode: "1002",
      fenomId: "fnm-1002",
      status: "PUBLISHED",
      sourceCount: 0,
      mediaCount: 0,
    });

    await expect(cases.findMarkdownBySlug("fixture-draft-metrics")).resolves.toEqual({
      caseCode: "1001",
      slug: "fixture-draft-metrics",
      obsidianMarkdown: draft.obsidianMarkdown,
    });
    await expect(cases.findMarkdownBySlug("missing-case")).resolves.toBeNull();
    expect(publishedCase.status).toBe("PUBLISHED");
  });

  it("keeps a valid case and reports the invalid one by case_code and field", async () => {
    const cases = createCaseRepository(db);
    await cases.create(draft);
    await db.$executeRaw`
      INSERT INTO cases (
        slug, title, case_code, occurred_on, date_precision, occurred_year, status
      ) VALUES (
        'INVALID SLUG',
        'FIXTURE invalid metrics (not a real case)',
        '1003',
        '2003-01-01',
        'year',
        2003,
        'draft'
      )`;

    const listed = await cases.listMetricsCases();
    expect(listed.cases.map((row) => row.caseCode)).toEqual(["1001"]);
    expect(listed.failures).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ caseCode: "1003", field: "slug" }),
      ]),
    );
  });
});
