// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { createCaseRepository } from "./cases";
import type { Database } from "./client";
import { createMediaRepository } from "./media";
import { createSourceRepository } from "./sources";
import { createTagRepository } from "./tags";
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
    await expect(cases.findMarkdownByRef("1001")).resolves.toMatchObject({
      caseCode: "1001",
      slug: "fixture-draft-metrics",
      obsidianMarkdown: draft.obsidianMarkdown,
    });
    expect(publishedCase.status).toBe("PUBLISHED");
  });

  it("loads wiki detail by case_code with sources, media, tags and the latest article", async () => {
    const cases = createCaseRepository(db);
    const draftCase = await cases.create({
      ...draft,
      openQuestions: "Divergencia fixture",
    });
    await cases.create(published);

    await createSourceRepository(db).add(draftCase.id, {
      kind: "ARTICLE",
      title: "Fonte fixture",
    });
    await createMediaRepository(db).add(draftCase.id, {
      kind: "PHOTO",
      storageUrl: "https://storage.example.org/pending.jpg",
      isApproved: false,
    });
    const tags = createTagRepository(db);
    const tag = await tags.create({
      namespace: "tema",
      slug: "luz",
      labelPtBr: "Luz",
    });
    await tags.attachToCase(draftCase.id, tag.id);
    await db.editorialArticle.create({
      data: {
        caseId: draftCase.id,
        linearIssueIdentifier: "HEN-999",
        title: "Artigo v1",
        slug: "fixture-draft-metrics",
        bodyMarkdown: "# v1",
        version: 1,
      },
    });
    await db.editorialArticle.create({
      data: {
        caseId: draftCase.id,
        linearIssueIdentifier: "HEN-999",
        title: "Artigo v2",
        slug: "fixture-draft-metrics",
        bodyMarkdown: "# v2 latest",
        version: 2,
      },
    });

    const listed = await cases.listMetricsCases();
    expect(listed.cases[0]).not.toHaveProperty("obsidianMarkdown");
    expect(listed.cases[0]).not.toHaveProperty("bodyMarkdown");

    const detail = await cases.findWikiDetailByRef("1001");
    expect(detail).toMatchObject({
      caseCode: "1001",
      slug: "fixture-draft-metrics",
      status: "DRAFT",
      fenomId: null,
      obsidianMarkdown: draft.obsidianMarkdown,
      openQuestions: "Divergencia fixture",
    });
    expect(detail?.sources.map((source) => source.title)).toEqual(["Fonte fixture"]);
    expect(detail?.media.map((asset) => asset.storageUrl)).toEqual([
      "https://storage.example.org/pending.jpg",
    ]);
    expect(detail?.tags.map((item) => item.slug)).toEqual(["luz"]);
    expect(detail?.article).toMatchObject({
      title: "Artigo v2",
      bodyMarkdown: "# v2 latest",
      version: 2,
      editorialStatus: "draft",
    });

    await expect(cases.findWikiDetailByRef("fixture-published-metrics")).resolves.toMatchObject({
      caseCode: "1002",
      article: null,
    });
    await expect(cases.findWikiDetailByRef("missing")).resolves.toBeNull();
  });

  it("skips superseded articles and returns the latest active version instead", async () => {
    const cases = createCaseRepository(db);
    const draftCase = await cases.create(draft);

    await db.editorialArticle.create({
      data: {
        caseId: draftCase.id,
        linearIssueIdentifier: "HEN-593",
        title: "Artigo ativo",
        slug: "fixture-draft-metrics",
        bodyMarkdown: "# active v1",
        editorialStatus: "approved",
        version: 1,
      },
    });
    await db.editorialArticle.create({
      data: {
        caseId: draftCase.id,
        linearIssueIdentifier: "HEN-593",
        title: "Artigo superseded",
        slug: "fixture-draft-metrics",
        bodyMarkdown: "# superseded v2",
        editorialStatus: "superseded",
        version: 2,
      },
    });

    const detail = await cases.findWikiDetailByRef("1001");
    expect(detail?.article).toMatchObject({
      title: "Artigo ativo",
      bodyMarkdown: "# active v1",
      version: 1,
      editorialStatus: "approved",
    });
  });

  it("returns null article when every version is superseded", async () => {
    const cases = createCaseRepository(db);
    const draftCase = await cases.create(draft);

    await db.editorialArticle.create({
      data: {
        caseId: draftCase.id,
        linearIssueIdentifier: "HEN-593",
        title: "Somente superseded",
        slug: "fixture-draft-metrics",
        bodyMarkdown: "# superseded only",
        editorialStatus: "superseded",
        version: 1,
      },
    });

    await expect(cases.findWikiDetailByRef("1001")).resolves.toMatchObject({
      caseCode: "1001",
      article: null,
    });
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
