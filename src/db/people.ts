import type { z } from "zod";

import {
  caseWitnessInputSchema,
  caseWitnessRecordSchema,
  personInputSchema,
  personRecordSchema,
  type CaseWitnessRecord,
  type PersonRecord,
} from "@/domain";

import type { Database } from "./client";

export interface WitnessWithPerson {
  witness: CaseWitnessRecord;
  person: PersonRecord;
}

// Reads never return a redacted person or a redacted witness link. The rows stay
// in the database so the removal request can be audited.
export function createPeopleRepository(db: Database) {
  return {
    async create(input: z.input<typeof personInputSchema>): Promise<PersonRecord> {
      const row = await db.person.create({ data: personInputSchema.parse(input) });
      return personRecordSchema.parse(row);
    },

    async findBySlug(slug: string): Promise<PersonRecord | null> {
      const row = await db.person.findFirst({ where: { slug, redactedAt: null } });
      return row === null ? null : personRecordSchema.parse(row);
    },

    async addWitness(
      caseId: string,
      input: z.input<typeof caseWitnessInputSchema>,
    ): Promise<CaseWitnessRecord> {
      const row = await db.caseWitness.create({
        data: { ...caseWitnessInputSchema.parse(input), caseId },
      });
      return caseWitnessRecordSchema.parse(row);
    },

    async listWitnessesForCase(caseId: string): Promise<WitnessWithPerson[]> {
      const rows = await db.caseWitness.findMany({
        where: { caseId, redactedAt: null, person: { redactedAt: null } },
        include: { person: true },
        orderBy: { createdAt: "asc" },
      });
      return rows.map(({ person, ...witness }) => ({
        witness: caseWitnessRecordSchema.parse(witness),
        person: personRecordSchema.parse(person),
      }));
    },

    async listWitnessesForPerson(personId: string): Promise<CaseWitnessRecord[]> {
      const rows = await db.caseWitness.findMany({
        where: { personId, redactedAt: null, person: { redactedAt: null } },
        orderBy: { createdAt: "asc" },
      });
      return rows.map((row) => caseWitnessRecordSchema.parse(row));
    },

    async redactPerson(personId: string, at: Date = new Date()): Promise<void> {
      await db.person.update({ where: { id: personId }, data: { redactedAt: at } });
    },

    async redactWitness(witnessId: string, at: Date = new Date()): Promise<void> {
      await db.caseWitness.update({ where: { id: witnessId }, data: { redactedAt: at } });
    },
  };
}

export type PeopleRepository = ReturnType<typeof createPeopleRepository>;
