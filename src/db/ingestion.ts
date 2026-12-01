import type { z } from "zod";

import {
  ingestionBatchInputSchema,
  ingestionBatchRecordSchema,
  sourceDocumentInputSchema,
  sourceDocumentRecordSchema,
  type IngestionBatchRecord,
  type IngestionBatchStatus,
  type SourceDocumentRecord,
} from "@/domain";
import { Prisma, type IngestionBatch } from "@/generated/prisma/client";

import type { Database } from "./client";

export function toIngestionBatchRecord(row: IngestionBatch): IngestionBatchRecord {
  const tokensUsed = Number(row.tokensUsed);
  if (!Number.isSafeInteger(tokensUsed)) {
    throw new RangeError(`tokens_used of batch ${row.id} exceeds a safe integer.`);
  }
  return ingestionBatchRecordSchema.parse({
    ...row,
    budgetLimitUsd: row.budgetLimitUsd.toFixed(2),
    tokensUsed,
  });
}

const FINISHED_STATUSES: ReadonlySet<IngestionBatchStatus> = new Set([
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);

export function createIngestionRepository(db: Database) {
  return {
    async createBatch(
      input: z.input<typeof ingestionBatchInputSchema>,
    ): Promise<IngestionBatchRecord> {
      const row = await db.ingestionBatch.create({
        data: ingestionBatchInputSchema.parse(input),
      });
      return toIngestionBatchRecord(row);
    },

    async findBatch(id: string): Promise<IngestionBatchRecord | null> {
      const row = await db.ingestionBatch.findUnique({ where: { id } });
      return row === null ? null : toIngestionBatchRecord(row);
    },

    async setBatchStatus(
      id: string,
      status: IngestionBatchStatus,
      at: Date = new Date(),
    ): Promise<IngestionBatchRecord> {
      const row = await db.ingestionBatch.update({
        where: { id },
        data: {
          status,
          ...(status === "RUNNING" ? { startedAt: at } : {}),
          ...(FINISHED_STATUSES.has(status) ? { finishedAt: at } : {}),
        },
      });
      return toIngestionBatchRecord(row);
    },

    async addTokensUsed(id: string, tokens: number): Promise<IngestionBatchRecord> {
      if (!Number.isSafeInteger(tokens) || tokens < 0) {
        throw new RangeError("tokens must be a non-negative integer.");
      }
      const row = await db.ingestionBatch.update({
        where: { id },
        data: { tokensUsed: { increment: BigInt(tokens) } },
      });
      return toIngestionBatchRecord(row);
    },

    // Documents are keyed by content_hash: saving the same text twice returns the
    // stored document and leaves it untouched, so it is never processed or paid
    // for again.
    async saveSourceDocument(
      input: z.input<typeof sourceDocumentInputSchema>,
    ): Promise<{ document: SourceDocumentRecord; created: boolean }> {
      const data = sourceDocumentInputSchema.parse(input);
      try {
        const row = await db.sourceDocument.create({ data });
        return { document: sourceDocumentRecordSchema.parse(row), created: true };
      } catch (error) {
        if (
          !(error instanceof Prisma.PrismaClientKnownRequestError) ||
          error.code !== "P2002"
        ) {
          throw error;
        }
        const row = await db.sourceDocument.findUniqueOrThrow({
          where: { contentHash: data.contentHash },
        });
        return { document: sourceDocumentRecordSchema.parse(row), created: false };
      }
    },

    async findSourceDocumentByHash(contentHash: string): Promise<SourceDocumentRecord | null> {
      const row = await db.sourceDocument.findUnique({ where: { contentHash } });
      return row === null ? null : sourceDocumentRecordSchema.parse(row);
    },
  };
}

export type IngestionRepository = ReturnType<typeof createIngestionRepository>;
