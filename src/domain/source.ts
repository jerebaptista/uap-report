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

export type CaseSourceInput = z.infer<typeof caseSourceInputSchema>;
