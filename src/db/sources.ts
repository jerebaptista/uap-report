import type { z } from "zod";

import {
  caseSourceInputSchema,
  caseSourceRecordSchema,
  type CaseSourceRecord,
} from "@/domain/source";
import type { CaseSource } from "@/generated/prisma/client";

import type { Database } from "./client";
import { fromIsoDate, toIsoDate } from "./dates";

export function toCaseSourceRecord(row: CaseSource): CaseSourceRecord {
  return caseSourceRecordSchema.parse({
    ...row,
    publishedOn: row.publishedOn === null ? null : toIsoDate(row.publishedOn),
  });
}

export interface AddSourceOptions {
  sourceDocumentId?: string | null;
  position?: number;
}

export function createSourceRepository(db: Database) {
  return {
    async add(
      caseId: string,
      input: z.input<typeof caseSourceInputSchema>,
      options: AddSourceOptions = {},
    ): Promise<CaseSourceRecord> {
      const { publishedOn, ...data } = caseSourceInputSchema.parse(input);
      const row = await db.caseSource.create({
        data: {
          ...data,
          caseId,
          publishedOn: publishedOn === null ? null : fromIsoDate(publishedOn),
          sourceDocumentId: options.sourceDocumentId ?? null,
          position: options.position ?? 0,
        },
      });
      return toCaseSourceRecord(row);
    },

    async listForCase(caseId: string): Promise<CaseSourceRecord[]> {
      const rows = await db.caseSource.findMany({
        where: { caseId },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      });
      return rows.map(toCaseSourceRecord);
    },
  };
}

export type SourceRepository = ReturnType<typeof createSourceRepository>;
