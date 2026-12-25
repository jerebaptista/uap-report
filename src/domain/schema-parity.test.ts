// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import type { z } from "zod";

import * as enums from "./enums";

const schema = readFileSync(join(process.cwd(), "prisma/schema.prisma"), "utf8");
const migration = readFileSync(
  join(process.cwd(), "prisma/migrations/20261201003000_init_domain_schema/migration.sql"),
  "utf8",
);

function prismaEnumValues(name: string): string[] {
  const body = new RegExp(`enum ${name} \\{([^}]*)\\}`).exec(schema)?.[1];
  if (body === undefined) throw new Error(`enum ${name} not found in schema.prisma`);
  return body
    .split("\n")
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((value) => value && !value.startsWith("@@") && !value.startsWith("//"));
}

const zodEnums: Record<string, z.ZodEnum> = {
  CaseStatus: enums.caseStatusSchema,
  HynekScale: enums.hynekScaleSchema,
  ValleeClassification: enums.valleeClassificationSchema,
  LocationPrecision: enums.locationPrecisionSchema,
  GeocodeSource: enums.geocodeSourceSchema,
  DatePrecision: enums.datePrecisionSchema,
  TimePrecision: enums.timePrecisionSchema,
  DayPeriod: enums.dayPeriodSchema,
  PhysicalEffect: enums.physicalEffectSchema,
  EnvironmentTag: enums.environmentTagSchema,
  EvidenceKind: enums.evidenceKindSchema,
  SourceKind: enums.sourceKindSchema,
  MediaKind: enums.mediaKindSchema,
  LicenseType: enums.licenseTypeSchema,
  PersonSex: enums.personSexSchema,
  WitnessRole: enums.witnessRoleSchema,
  TagStatus: enums.tagStatusSchema,
  TagProposalStatus: enums.tagProposalStatusSchema,
  IngestionBatchStatus: enums.ingestionBatchStatusSchema,
};

describe("domain enums mirror prisma/schema.prisma", () => {
  it.each(Object.entries(zodEnums))("%s", (name, zodEnum) => {
    expect([...zodEnum.options].sort()).toEqual(prismaEnumValues(name).sort());
  });
});

describe("prisma/schema.prisma", () => {
  it("declares every table with an explicit snake_case @@map", () => {
    const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)];
    expect(models.length).toBeGreaterThan(0);
    for (const [, name, body] of models) {
      const table = /@@map\("([a-z_]+)"\)/.exec(body)?.[1];
      expect(table, `model ${name} needs @@map`).toBeDefined();
    }
  });

  it("maps every camelCase column to snake_case", () => {
    const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)];
    const modelNames = new Set(models.map(([, name]) => name));
    const unmapped: string[] = [];
    for (const [, model, body] of models) {
      for (const line of body.split("\n")) {
        const field = /^\s+([a-z]\w*)\s+(\w+)/.exec(line);
        if (!field) continue;
        const [, name, type] = field;
        const isRelation = modelNames.has(type);
        if (/[A-Z]/.test(name) && !isRelation && !line.includes("@map(")) {
          unmapped.push(`${model}.${name}`);
        }
      }
    }
    expect(unmapped).toEqual([]);
  });

  it("keeps coordinates as a PostGIS geography point with a GiST index", () => {
    expect(schema).toContain('Unsupported("geography(Point, 4326)")');
    expect(schema).toContain("@@index([coordinates], type: Gist)");
    expect(migration).toContain("CREATE EXTENSION IF NOT EXISTS postgis");
    expect(migration).toContain('USING GIST ("coordinates")');
  });

  it("enforces the January bias invariant in the database", () => {
    expect(migration).toMatch(
      /"date_precision" IN \('year', 'decade'\) AND "occurred_month" IS NULL/,
    );
  });

  it("keeps a witness source on the same case with a composite foreign key", () => {
    expect(migration).toMatch(
      /FOREIGN KEY \("case_id", "source_id"\) REFERENCES "case_sources"\("case_id", "id"\) ON DELETE NO ACTION/,
    );
  });

  it("maps the Obsidian sync columns and editorial_articles", () => {
    expect(schema).toContain('caseCode         String?    @map("case_code")');
    expect(schema).toContain('fenomId          String?    @map("fenom_id")');
    expect(schema).toContain('obsidianMarkdown String?    @map("obsidian_markdown")');
    expect(schema).toContain('openQuestions    String?    @map("open_questions")');
    expect(schema).toContain('@@map("editorial_articles")');
    expect(schema).toContain('map: "cases_fenom_id_idx"');
    expect(schema).toContain("@@unique([caseId, version])");
  });

  it("keeps the drift migrations idempotent", () => {
    const casesMigration = readFileSync(
      join(
        process.cwd(),
        "prisma/migrations/20261222140000_add_obsidian_sync_fields_to_cases/migration.sql",
      ),
      "utf8",
    );
    const articlesMigration = readFileSync(
      join(
        process.cwd(),
        "prisma/migrations/20261222150000_create_editorial_articles/migration.sql",
      ),
      "utf8",
    );
    expect(casesMigration).toContain('ADD COLUMN IF NOT EXISTS "case_code"');
    expect(casesMigration).toContain("CREATE UNIQUE INDEX IF NOT EXISTS \"cases_case_code_unique_idx\"");
    expect(articlesMigration).toContain('CREATE TABLE IF NOT EXISTS "editorial_articles"');
    expect(articlesMigration).toContain("editorial_articles_case_id_fkey");
  });

  it("creates required list columns as NOT NULL with an empty default", () => {
    for (const column of ["physical_effects", "environment_tags", "evidence_kinds"]) {
      expect(migration).toMatch(
        new RegExp(`"${column}" "\\w+"\\[\\] NOT NULL DEFAULT ARRAY\\[\\]`),
      );
    }
  });
});
