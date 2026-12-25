import "server-only";

import type { PersonSex } from "@/domain";

import type { Database } from "./client";
import { getServerDatabase } from "./runtime";

export type MetricsChildWitness = {
  sex: PersonSex | null;
  personSex: PersonSex;
  ageYears: number | null;
  ageBracket: string | null;
  occupation: string | null;
  redactedAt: Date | null;
  personRedactedAt: Date | null;
};

export type MetricsChildRow = {
  caseCode: string;
  objectCount: number;
  beingCount: number;
  witnesses: MetricsChildWitness[];
};

// Per-case child counts and restricted witness fields. Names, slugs, accounts,
// descriptions and birth years stay out of this read.
export async function listMetricsChildren(
  db: Database,
): Promise<MetricsChildRow[]> {
  const rows = await db.case.findMany({
    where: { caseCode: { not: null } },
    select: {
      caseCode: true,
      _count: { select: { objects: true, beings: true } },
      witnesses: {
        select: {
          sex: true,
          ageYears: true,
          ageBracket: true,
          occupation: true,
          redactedAt: true,
          person: { select: { sex: true, redactedAt: true } },
        },
      },
    },
    orderBy: { caseCode: "asc" },
  });

  return rows.flatMap((row) => {
    if (row.caseCode === null) return [];
    return [
      {
        caseCode: row.caseCode,
        objectCount: row._count.objects,
        beingCount: row._count.beings,
        witnesses: row.witnesses.map((witness) => ({
          sex: witness.sex,
          personSex: witness.person.sex,
          ageYears: witness.ageYears,
          ageBracket: witness.ageBracket,
          occupation: witness.occupation,
          redactedAt: witness.redactedAt,
          personRedactedAt: witness.person.redactedAt,
        })),
      },
    ];
  });
}

export async function loadMetricsChildren(): Promise<MetricsChildRow[]> {
  const db = getServerDatabase();
  if (db === null) return [];
  return listMetricsChildren(db);
}
