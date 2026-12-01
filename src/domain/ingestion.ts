import { z } from "zod";

import { ingestionBatchStatusSchema, sourceKindSchema } from "./enums";

// Money stays a decimal string with two places (budget_limit_usd is DECIMAL(10, 2)),
// never a float.
export const usdAmountSchema = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, {
  message: "money.invalidUsd",
});

export const ingestionBatchInputSchema = z.object({
  label: z.string().trim().min(1).nullable().default(null),
  targetCount: z.number().int().min(1),
  budgetLimitUsd: usdAmountSchema,
});

export const ingestionBatchRecordSchema = ingestionBatchInputSchema.extend({
  id: z.uuid(),
  status: ingestionBatchStatusSchema,
  tokensUsed: z.number().int().min(0),
  createdAt: z.date(),
  startedAt: z.date().nullable(),
  finishedAt: z.date().nullable(),
});

export const sourceDocumentInputSchema = z.object({
  batchId: z.uuid().nullable().default(null),
  kind: sourceKindSchema,
  url: z.url(),
  archiveUrl: z.url().nullable().default(null),
  contentHash: z.string().trim().min(1),
  cleanText: z.string().nullable().default(null),
});

export const sourceDocumentRecordSchema = sourceDocumentInputSchema.extend({
  id: z.uuid(),
  fetchedAt: z.date(),
});

export type IngestionBatchInput = z.infer<typeof ingestionBatchInputSchema>;
export type IngestionBatchRecord = z.infer<typeof ingestionBatchRecordSchema>;
export type SourceDocumentInput = z.infer<typeof sourceDocumentInputSchema>;
export type SourceDocumentRecord = z.infer<typeof sourceDocumentRecordSchema>;
