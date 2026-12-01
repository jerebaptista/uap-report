import { z } from "zod";

import { sourceKindSchema } from "./enums";

export const caseSourceInputSchema = z.object({
  kind: sourceKindSchema,
  title: z.string().trim().min(1),
  url: z.url().nullable().default(null),
  archiveUrl: z.url().nullable().default(null),
  publisher: z.string().trim().min(1).nullable().default(null),
  author: z.string().trim().min(1).nullable().default(null),
  referenceCode: z.string().trim().min(1).nullable().default(null),
  publishedOn: z.iso.date().nullable().default(null),
});

export const caseSourceRecordSchema = caseSourceInputSchema.extend({
  id: z.uuid(),
  caseId: z.uuid(),
  sourceDocumentId: z.uuid().nullable(),
  position: z.number().int(),
  createdAt: z.date(),
});

export type CaseSourceInput = z.infer<typeof caseSourceInputSchema>;
export type CaseSourceRecord = z.infer<typeof caseSourceRecordSchema>;
