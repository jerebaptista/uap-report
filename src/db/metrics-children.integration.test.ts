// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

import { createCaseRepository } from "./cases";
import type { Database } from "./client";
import { listMetricsChildren } from "./metrics-children";
import { createPeopleRepository } from "./people";
import { createSourceRepository } from "./sources";
import {
  createTestDatabase,
  describeWithDatabase,
  truncateDomainTables,
} from "./testing";

const withChildren = {
  slug: "fixture-objects-beings",
  title: "FIXTURE objects and beings (not a real case)",
  caseCode: "2001",
  occurredOn: "2001-01-01",
  datePrecision: "YEAR",
  occurredYear: 2001,
  status: "DRAFT",
} as const;

const withoutChildren = {
  slug: "fixture-no-children",
  title: "FIXTURE without child rows (not a real case)",
  caseCode: "2002",
  occurredOn: "2002-01-01",
  datePrecision: "YEAR",
  occurredYear: 2002,
  status: "PUBLISHED",
} as const;

const uncodedWithChildren = {
  slug: "fixture-uncoded-children",
  title: "FIXTURE uncoded objects (not a real case)",
  occurredOn: "2003-01-01",
  datePrecision: "YEAR",
  occurredYear: 2003,
  status: "DRAFT",
} as const;

describeWithDatabase("metrics children reads on PostgreSQL", () => {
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

  it("counts child rows and returns only the restricted witness fields", async () => {
    const cases = createCaseRepository(db);
    const filled = await cases.create(withChildren);
    await cases.create(withoutChildren);

    await db.caseObject.create({ data: { caseId: filled.id, shape: "disc" } });
    await db.caseBeing.create({
      data: { caseId: filled.id, archetype: "humanoid" },
    });
    await db.caseBeing.create({
      data: { caseId: filled.id, archetype: "humanoid" },
    });

    const source = await createSourceRepository(db).add(filled.id, {
      kind: "ARTICLE",
      title: "Fonte fixture",
    });
    const person = await createPeopleRepository(db).create({
      slug: "fixture-witness",
      displayName: "Fixture Witness",
      description: "Synthetic person for tests",
      sex: "FEMALE",
      birthYear: 1970,
    });
    await createPeopleRepository(db).addWitness(filled.id, {
      personId: person.id,
      sourceId: source.id,
      role: "WITNESS",
      occupation: "teacher",
      ageYears: 34,
      sex: "FEMALE",
      account: "Synthetic account stays out of the metrics read",
    });

    const uncoded = await cases.create(uncodedWithChildren);
    await db.caseObject.create({
      data: { caseId: uncoded.id, shape: "disc" },
    });

    const rows = await listMetricsChildren(db);
    expect(rows.map((row) => row.slug)).toEqual([
      "fixture-no-children",
      "fixture-objects-beings",
      "fixture-uncoded-children",
    ]);
    expect(rows.find((row) => row.slug === "fixture-objects-beings")).toMatchObject({
      caseCode: "2001",
      objectCount: 1,
      beingCount: 2,
    });
    expect(rows.find((row) => row.slug === "fixture-no-children")).toMatchObject({
      caseCode: "2002",
      objectCount: 0,
      beingCount: 0,
    });
    expect(
      rows.find((row) => row.slug === "fixture-uncoded-children"),
    ).toMatchObject({
      caseCode: null,
      objectCount: 1,
      beingCount: 0,
    });
    expect(
      rows.find((row) => row.slug === "fixture-objects-beings")?.witnesses,
    ).toEqual([
      {
        sex: "FEMALE",
        personSex: "FEMALE",
        ageYears: 34,
        ageBracket: null,
        occupation: "teacher",
        redactedAt: null,
        personRedactedAt: null,
      },
    ]);
    expect(JSON.stringify(rows)).not.toContain("Fixture Witness");
    expect(JSON.stringify(rows)).not.toContain("fixture-witness");
    expect(JSON.stringify(rows)).not.toContain("Synthetic account");
    expect(JSON.stringify(rows)).not.toContain("Synthetic person");
    expect(JSON.stringify(rows)).not.toContain("1970");
  });

  it("keeps redacted witness rows in the per-case list used for counts", async () => {
    const cases = createCaseRepository(db);
    const people = createPeopleRepository(db);
    const filled = await cases.create(withChildren);
    const source = await createSourceRepository(db).add(filled.id, {
      kind: "ARTICLE",
      title: "Fonte fixture",
    });
    const first = await people.create({
      slug: "fixture-witness-redacted",
      displayName: "Fixture Witness Redacted",
      description: "Synthetic person for tests",
      sex: "UNKNOWN",
    });
    const second = await people.create({
      slug: "fixture-witness-kept",
      displayName: "Fixture Witness Kept",
      description: "Synthetic person for tests",
      sex: "MALE",
    });
    const redacted = await people.addWitness(filled.id, {
      personId: first.id,
      sourceId: source.id,
      role: "WITNESS",
      account: "Synthetic redacted account stays out of the metrics read",
    });
    await people.addWitness(filled.id, {
      personId: second.id,
      sourceId: source.id,
      role: "WITNESS",
    });
    await people.redactWitness(redacted.id);

    const rows = await listMetricsChildren(db);
    const witnesses = rows.find((row) => row.slug === "fixture-objects-beings")
      ?.witnesses;

    expect(witnesses).toHaveLength(2);
    expect(witnesses?.some((witness) => witness.redactedAt !== null)).toBe(true);
    expect(JSON.stringify(rows)).not.toContain("Fixture Witness");
    expect(JSON.stringify(rows)).not.toContain("Synthetic redacted account");
  });
});
