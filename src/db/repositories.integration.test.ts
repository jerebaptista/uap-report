// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ZodError } from "zod";

import type { CaseRecord } from "@/domain";

import { createCaseRepository } from "./cases";
import type { Database } from "./client";
import { createIngestionRepository } from "./ingestion";
import { createMediaRepository } from "./media";
import { createPeopleRepository } from "./people";
import { createSourceRepository } from "./sources";
import { createTagRepository } from "./tags";
import {
  createTestDatabase,
  describeWithDatabase,
  truncateDomainTables,
} from "./testing";

const varginha = {
  slug: "varginha-1996",
  title: "Varginha",
  occurredOn: "1996-01-20",
  datePrecision: "EXACT",
  occurredYear: 1996,
  occurredMonth: 1,
  occurredDay: 20,
  coordinates: { latitude: -21.5513, longitude: -45.4341 },
  locationPrecision: "CITY_CENTROID",
  uncertaintyRadiusM: 15000,
  adminLevel1: "MG",
  adminLevel2: "Varginha",
  ibgeMunicipalityCode: "3170701",
  geocodeSource: "IBGE_CENTROID",
} as const;

const tresCoracoes = {
  ...varginha,
  slug: "tres-coracoes-1996",
  title: "Três Corações",
  occurredOn: "1996-02-01",
  datePrecision: "MONTH",
  occurredMonth: 2,
  occurredDay: null,
  coordinates: { latitude: -21.6921, longitude: -45.2533 },
  adminLevel2: "Três Corações",
  ibgeMunicipalityCode: "3169307",
} as const;

const colares = {
  ...varginha,
  slug: "colares-1977",
  title: "Colares",
  occurredOn: "1977-10-20",
  occurredYear: 1977,
  occurredMonth: 10,
  occurredDay: 20,
  coordinates: { latitude: -0.9356, longitude: -48.2886 },
  adminLevel1: "PA",
  adminLevel2: "Colares",
  ibgeMunicipalityCode: "1502608",
} as const;

const yearOnly = {
  slug: "year-only-mg-1954",
  title: "Relato de 1954",
  occurredOn: "1954-01-01",
  datePrecision: "YEAR",
  occurredYear: 1954,
  adminLevel1: "MG",
} as const;

describeWithDatabase("repositories on PostgreSQL with PostGIS", () => {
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

  describe("cases", () => {
    async function seedCases() {
      const cases = createCaseRepository(db);
      for (const input of [varginha, tresCoracoes, colares, yearOnly]) {
        await cases.create(input);
      }
      return cases;
    }

    const slugs = (records: CaseRecord[]) => records.map((record) => record.slug);

    it("creates a case and reads it back by slug with its point", async () => {
      const cases = createCaseRepository(db);
      const created = await cases.create(varginha);
      const found = await cases.findBySlug("varginha-1996");

      expect(found).toEqual(created);
      expect(found).toMatchObject({
        occurredOn: "1996-01-20",
        locationPrecision: "CITY_CENTROID",
        uncertaintyRadiusM: 15000,
        status: "DRAFT",
        physicalEffects: [],
      });
      expect(found?.coordinates?.latitude).toBeCloseTo(-21.5513, 9);
      expect(found?.coordinates?.longitude).toBeCloseTo(-45.4341, 9);
      expect(await cases.findBySlug("missing")).toBeNull();
    });

    it("keeps occurredMonth null for YEAR cases and refuses a month on write", async () => {
      const cases = createCaseRepository(db);
      const created = await cases.create(yearOnly);
      expect(created.occurredMonth).toBeNull();
      expect(created.coordinates).toBeNull();
      expect(created.locationPrecision).toBe("UNKNOWN");

      await expect(
        cases.create({ ...yearOnly, slug: "year-with-month", occurredMonth: 1 }),
      ).rejects.toBeInstanceOf(ZodError);

      // The database refuses it as well when the repository is bypassed.
      await expect(
        db.case.create({
          data: {
            slug: "raw-year-with-month",
            title: "Raw",
            occurredOn: new Date("1954-01-01T00:00:00.000Z"),
            datePrecision: "YEAR",
            occurredYear: 1954,
            occurredMonth: 1,
          },
        }),
      ).rejects.toThrow(/cases_occurred_month_by_precision_check/);
    });

    it("filters by UF, municipality, period and precision", async () => {
      const cases = await seedCases();

      expect(slugs(await cases.list())).toEqual([
        "year-only-mg-1954",
        "colares-1977",
        "varginha-1996",
        "tres-coracoes-1996",
      ]);
      expect(slugs(await cases.list({ uf: "MG" }))).toEqual([
        "year-only-mg-1954",
        "varginha-1996",
        "tres-coracoes-1996",
      ]);
      expect(slugs(await cases.list({ ibgeMunicipalityCode: "3169307" }))).toEqual([
        "tres-coracoes-1996",
      ]);
      expect(slugs(await cases.list({ yearFrom: 1970, yearTo: 1990 }))).toEqual([
        "colares-1977",
      ]);
      expect(slugs(await cases.list({ locationPrecisions: ["UNKNOWN"] }))).toEqual([
        "year-only-mg-1954",
      ]);
      expect(slugs(await cases.list({ datePrecisions: ["MONTH", "YEAR"] }))).toEqual([
        "year-only-mg-1954",
        "tres-coracoes-1996",
      ]);
      expect(slugs(await cases.list({}, { limit: 2, offset: 1 }))).toEqual([
        "colares-1977",
        "varginha-1996",
      ]);
    });

    it("finds cases inside a bounding box, combined with filters", async () => {
      const cases = await seedCases();
      const minasGerais = { west: -51.1, south: -22.95, east: -39.85, north: -14.2 };

      expect(slugs(await cases.findInBoundingBox(minasGerais))).toEqual([
        "varginha-1996",
        "tres-coracoes-1996",
      ]);
      expect(
        slugs(await cases.findInBoundingBox(minasGerais, { datePrecisions: ["EXACT"] })),
      ).toEqual(["varginha-1996"]);
      await expect(
        cases.findInBoundingBox({ west: 10, south: 0, east: -10, north: 1 }),
      ).rejects.toBeInstanceOf(ZodError);
    });

    it("finds cases within a geodesic radius, nearest first", async () => {
      const cases = await seedCases();
      const results = await cases.findWithinRadius(
        { latitude: -21.5513, longitude: -45.4341 },
        50_000,
      );

      expect(results.map((result) => result.case.slug)).toEqual([
        "varginha-1996",
        "tres-coracoes-1996",
      ]);
      expect(results[0].distanceM).toBeCloseTo(0, 3);
      expect(results[1].distanceM).toBeGreaterThan(20_000);
      expect(results[1].distanceM).toBeLessThan(30_000);

      const filtered = await cases.findWithinRadius(
        { latitude: -21.5513, longitude: -45.4341 },
        50_000,
        { datePrecisions: ["MONTH"] },
      );
      expect(filtered.map((result) => result.case.slug)).toEqual(["tres-coracoes-1996"]);
    });
  });

  it("stores sources in citation order", async () => {
    const { id: caseId } = await createCaseRepository(db).create(varginha);
    const sources = createSourceRepository(db);
    await sources.add(caseId, { kind: "BOOK", title: "Segundo" }, { position: 2 });
    await sources.add(
      caseId,
      {
        kind: "ARTICLE",
        title: "Primeiro",
        url: "https://example.org/a",
        publishedOn: "1996-01-25",
      },
      { position: 1 },
    );

    const listed = await sources.listForCase(caseId);
    expect(listed.map((source) => source.title)).toEqual(["Primeiro", "Segundo"]);
    expect(listed[0]).toMatchObject({ publishedOn: "1996-01-25", caseId, sourceDocumentId: null });
  });

  it("lists media and can restrict it to approved assets", async () => {
    const { id: caseId } = await createCaseRepository(db).create(varginha);
    const media = createMediaRepository(db);
    await media.add(caseId, {
      kind: "PHOTO",
      storageUrl: "https://storage.example.org/approved.jpg",
      licenseType: "PUBLIC_DOMAIN",
      isApproved: true,
    });
    await media.add(caseId, {
      kind: "SKETCH",
      storageUrl: "https://storage.example.org/pending.jpg",
    }, { position: 1 });

    expect(await media.listForCase(caseId)).toHaveLength(2);
    const approved = await media.listForCase(caseId, { approvedOnly: true });
    expect(approved.map((asset) => asset.storageUrl)).toEqual([
      "https://storage.example.org/approved.jpg",
    ]);
    await expect(
      media.add(caseId, {
        kind: "PHOTO",
        storageUrl: "https://storage.example.org/x.jpg",
        isApproved: true,
      }),
    ).rejects.toBeInstanceOf(ZodError);
  });

  it("links witnesses through a source of the same case and hides redacted rows", async () => {
    const cases = createCaseRepository(db);
    const { id: caseId } = await cases.create(varginha);
    const { id: otherCaseId } = await cases.create(colares);
    const sources = createSourceRepository(db);
    const source = await sources.add(caseId, { kind: "ARTICLE", title: "Fonte" });
    const otherSource = await sources.add(otherCaseId, { kind: "ARTICLE", title: "Outra" });
    const people = createPeopleRepository(db);
    const liliane = await people.create({ slug: "liliane", displayName: "Liliane", sex: "FEMALE" });
    const valquiria = await people.create({ slug: "valquiria", displayName: "Valquíria" });
    const katia = await people.create({ slug: "katia", displayName: "Kátia" });

    const witness = await people.addWitness(caseId, {
      personId: liliane.id,
      sourceId: source.id,
      role: "WITNESS",
      ageYears: 16,
    });
    await people.addWitness(caseId, {
      personId: valquiria.id,
      sourceId: source.id,
      role: "WITNESS",
    });
    await expect(
      people.addWitness(caseId, {
        personId: katia.id,
        sourceId: otherSource.id,
        role: "OTHER",
      }),
    ).rejects.toThrow(/foreign key/i);

    const listed = await people.listWitnessesForCase(caseId);
    expect(listed.map(({ person }) => person.slug)).toEqual(["liliane", "valquiria"]);
    expect(listed[0].witness).toMatchObject({ ageYears: 16, occupation: null, redactedAt: null });

    await people.redactWitness(witness.id);
    expect(
      (await people.listWitnessesForCase(caseId)).map(({ person }) => person.slug),
    ).toEqual(["valquiria"]);
    expect(await people.findBySlug("liliane")).not.toBeNull();

    await people.redactPerson(valquiria.id);
    expect(await people.listWitnessesForCase(caseId)).toEqual([]);
    expect(await people.listWitnessesForPerson(valquiria.id)).toEqual([]);
    expect(await people.findBySlug("valquiria")).toBeNull();
  });

  it("exposes only active tags and resolves proposals once", async () => {
    const { id: caseId } = await createCaseRepository(db).create(varginha);
    const tags = createTagRepository(db);
    const active = await tags.create({
      namespace: "phenomenon",
      slug: "luminous-probe",
      labelPtBr: "Sonda luminosa",
    });
    const deprecated = await tags.create({
      namespace: "phenomenon",
      slug: "old-tag",
      labelPtBr: "Antiga",
      status: "DEPRECATED",
    });
    await tags.attachToCase(caseId, active.id);
    await tags.attachToCase(caseId, active.id);
    await tags.attachToCase(caseId, deprecated.id);

    expect((await tags.listActive()).map((tag) => tag.slug)).toEqual(["luminous-probe"]);
    expect((await tags.listActiveForCase(caseId)).map((tag) => tag.slug)).toEqual([
      "luminous-probe",
    ]);
    expect(await tags.findBySlug("phenomenon", "luminous-probe")).toEqual(active);

    const proposal = await tags.propose({
      caseId,
      namespace: "phenomenon",
      proposedSlug: "solid-light-beam",
      exampleExcerpt: "um feixe de luz sólido",
    });
    expect(await tags.listPendingProposals()).toEqual([proposal]);

    const resolved = await tags.resolveProposal(proposal.id, {
      status: "MERGED",
      resolvedTagId: active.id,
    });
    expect(resolved).toMatchObject({ status: "MERGED", resolvedTagId: active.id });
    expect(resolved.resolvedAt).toBeInstanceOf(Date);
    expect(await tags.listPendingProposals()).toEqual([]);
    await expect(
      tags.resolveProposal(proposal.id, { status: "REJECTED" }),
    ).rejects.toThrow(/no record was found/i);
  });

  it("tracks batch budget and status, and never stores a document twice", async () => {
    const ingestion = createIngestionRepository(db);
    const batch = await ingestion.createBatch({ targetCount: 100, budgetLimitUsd: "250.5" });
    expect(batch).toMatchObject({ status: "PENDING", budgetLimitUsd: "250.50", tokensUsed: 0 });

    const running = await ingestion.setBatchStatus(batch.id, "RUNNING");
    expect(running.startedAt).toBeInstanceOf(Date);
    await ingestion.addTokensUsed(batch.id, 1200);
    const counted = await ingestion.addTokensUsed(batch.id, 300);
    expect(counted.tokensUsed).toBe(1500);
    const done = await ingestion.setBatchStatus(batch.id, "COMPLETED");
    expect(done.finishedAt).toBeInstanceOf(Date);
    expect(await ingestion.findBatch(batch.id)).toEqual(done);

    const first = await ingestion.saveSourceDocument({
      batchId: batch.id,
      kind: "ARTICLE",
      url: "https://example.org/article",
      contentHash: "hash-1",
      cleanText: "texto original",
    });
    const second = await ingestion.saveSourceDocument({
      kind: "ARTICLE",
      url: "https://example.org/article?utm=x",
      contentHash: "hash-1",
      cleanText: "texto novo",
    });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.document).toEqual(first.document);
    expect(await ingestion.findSourceDocumentByHash("hash-1")).toEqual(first.document);
  });
});
