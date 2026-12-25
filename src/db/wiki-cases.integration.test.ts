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
import { loadWikiCasePage, loadWikiList } from "./wiki-cases";

describeWithDatabase("wiki reads on PostgreSQL with PostGIS", () => {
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

  it("loads a draft article, sources, pending media, and a Drive document", async () => {
    const cases = createCaseRepository(db);
    const created = await cases.create({
      slug: "fixture-wiki-case",
      title: "FIXTURE wiki case (not a real case)",
      caseCode: "2001",
      occurredOn: "2001-04-01",
      datePrecision: "MONTH",
      occurredYear: 2001,
      occurredMonth: 4,
      status: "DRAFT",
      obsidianMarkdown: "# fixture\nSee [[2001]].",
    });
    await createSourceRepository(db).add(created.id, {
      kind: "ARTICLE",
      title: "Fonte fixture",
      url: "https://example.org/fonte",
    });
    await createMediaRepository(db).add(created.id, {
      kind: "PHOTO",
      storageUrl: "https://storage.example.org/pending.jpg",
      isApproved: false,
    });
    await createMediaRepository(db).add(created.id, {
      kind: "OFFICIAL_DOCUMENT",
      storageUrl: "https://drive.google.com/file/d/fixture/view",
      isApproved: false,
    });
    await db.editorialArticle.create({
      data: {
        caseId: created.id,
        linearIssueIdentifier: "HEN-0",
        title: "Artigo fixture",
        slug: "artigo-fixture",
        bodyMarkdown: "Corpo do artigo fixture.",
        editorialStatus: "draft",
        approver: "Henrique",
        editorialNotes: "Nota interna que não vai à wiki.",
      },
    });

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    try {
      const page = await loadWikiCasePage("2001");
      expect(page).toMatchObject({
        slug: "fixture-wiki-case",
        caseCode: "2001",
        obsidianMarkdown: "# fixture\nSee [[2001]].",
      });
      expect(page?.article).toMatchObject({
        title: "Artigo fixture",
        editorialStatus: "draft",
      });
      expect(page?.article).not.toHaveProperty("linearIssueIdentifier");
      expect(page?.article).not.toHaveProperty("authorAgent");
      expect(page?.article).not.toHaveProperty("approver");
      expect(page?.article).not.toHaveProperty("editorialNotes");
      expect(page?.sources.map((source) => source.title)).toEqual(["Fonte fixture"]);
      expect(
        page?.media.map((asset) => ({ url: asset.storageUrl, approved: asset.isApproved })),
      ).toEqual([
        { url: "https://storage.example.org/pending.jpg", approved: false },
        { url: "https://drive.google.com/file/d/fixture/view", approved: false },
      ]);
      for (const asset of page?.media ?? []) {
        expect(asset).not.toHaveProperty("reviewedBy");
      }

      const listed = await loadWikiList();
      expect(listed.articleSlugs).toEqual(["fixture-wiki-case"]);
      expect(listed.tags).toEqual({ tags: [], tagsBySlug: {} });
    } finally {
      process.env.DATABASE_URL = previous;
    }
  });

  it("lists article badges only for cases with a non-superseded article", async () => {
    const cases = createCaseRepository(db);
    const active = await cases.create({
      slug: "fixture-active-article",
      title: "FIXTURE active article (not a real case)",
      caseCode: "2003",
      occurredOn: "2003-01-01",
      datePrecision: "YEAR",
      occurredYear: 2003,
      status: "DRAFT",
    });
    const supersededOnly = await cases.create({
      slug: "fixture-superseded-only",
      title: "FIXTURE superseded only (not a real case)",
      caseCode: "2004",
      occurredOn: "2004-01-01",
      datePrecision: "YEAR",
      occurredYear: 2004,
      status: "DRAFT",
    });
    const mixed = await cases.create({
      slug: "fixture-superseded-with-active",
      title: "FIXTURE superseded with active (not a real case)",
      caseCode: "2005",
      occurredOn: "2005-01-01",
      datePrecision: "YEAR",
      occurredYear: 2005,
      status: "DRAFT",
    });

    await db.editorialArticle.create({
      data: {
        caseId: active.id,
        linearIssueIdentifier: "HEN-593-A",
        title: "Artigo ativo",
        slug: "artigo-ativo",
        bodyMarkdown: "# ativo",
        editorialStatus: "approved",
        version: 1,
      },
    });
    await db.editorialArticle.create({
      data: {
        caseId: supersededOnly.id,
        linearIssueIdentifier: "HEN-593-B",
        title: "Somente superseded",
        slug: "artigo-superseded",
        bodyMarkdown: "# superseded",
        editorialStatus: "superseded",
        version: 1,
      },
    });
    await db.editorialArticle.create({
      data: {
        caseId: mixed.id,
        linearIssueIdentifier: "HEN-593-C",
        title: "Versão ativa",
        slug: "artigo-misto",
        bodyMarkdown: "# ativo v1",
        editorialStatus: "approved",
        version: 1,
      },
    });
    await db.editorialArticle.create({
      data: {
        caseId: mixed.id,
        linearIssueIdentifier: "HEN-593-C",
        title: "Versão superseded",
        slug: "artigo-misto",
        bodyMarkdown: "# superseded v2",
        editorialStatus: "superseded",
        version: 2,
      },
    });

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    try {
      await expect(loadWikiList()).resolves.toMatchObject({
        articleSlugs: ["fixture-active-article", "fixture-superseded-with-active"],
      });
      await expect(loadWikiCasePage("2004")).resolves.toMatchObject({
        caseCode: "2004",
        article: null,
      });
      await expect(loadWikiCasePage("2005")).resolves.toMatchObject({
        caseCode: "2005",
        article: { title: "Versão ativa", version: 1, editorialStatus: "approved" },
      });
    } finally {
      process.env.DATABASE_URL = previous;
    }
  });

  it("lists tags only after a case is tagged", async () => {
    const cases = createCaseRepository(db);
    const tags = createTagRepository(db);
    const created = await cases.create({
      slug: "fixture-tagged-case",
      title: "FIXTURE tagged case (not a real case)",
      caseCode: "2002",
      occurredOn: "2002-01-01",
      datePrecision: "YEAR",
      occurredYear: 2002,
      status: "DRAFT",
    });
    const tag = await tags.create({
      namespace: "tema",
      slug: "noite",
      labelPtBr: "Noite",
    });
    await tags.attachToCase(created.id, tag.id);

    const previous = process.env.DATABASE_URL;
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    try {
      await expect(loadWikiList()).resolves.toMatchObject({
        tags: {
          tags: [{ slug: "tema:noite", labelPtBr: "Noite", labelPtPt: null }],
          tagsBySlug: { "fixture-tagged-case": ["tema:noite"] },
        },
      });
    } finally {
      process.env.DATABASE_URL = previous;
    }
  });
});
