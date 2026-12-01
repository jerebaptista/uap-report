import { z } from "zod";

import { tagProposalStatusSchema, tagStatusSchema } from "./enums";
import { slugSchema } from "./slug";

export const tagInputSchema = z.object({
  namespace: slugSchema,
  slug: slugSchema,
  labelPtBr: z.string().trim().min(1),
  labelPtPt: z.string().trim().min(1).nullable().default(null),
  description: z.string().trim().min(1).nullable().default(null),
  isCore: z.boolean().default(false),
  status: tagStatusSchema.default("ACTIVE"),
  mergedIntoTagId: z.uuid().nullable().default(null),
});

export const tagRecordSchema = tagInputSchema.extend({
  id: z.uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const tagProposalInputSchema = z.object({
  caseId: z.uuid().nullable().default(null),
  batchId: z.uuid().nullable().default(null),
  namespace: slugSchema,
  proposedSlug: slugSchema,
  exampleExcerpt: z.string().trim().min(1).nullable().default(null),
  occurrenceCount: z.number().int().min(1).default(1),
});

export const tagProposalRecordSchema = tagProposalInputSchema.extend({
  id: z.uuid(),
  status: tagProposalStatusSchema,
  resolvedTagId: z.uuid().nullable(),
  createdAt: z.date(),
  resolvedAt: z.date().nullable(),
});

// Approving or merging a proposal points it at the tag that absorbs it.
export const tagProposalResolutionSchema = z
  .object({
    status: tagProposalStatusSchema.exclude(["PENDING"]),
    resolvedTagId: z.uuid().nullable().default(null),
  })
  .superRefine((resolution, ctx) => {
    const needsTag = resolution.status !== "REJECTED";
    if (needsTag !== (resolution.resolvedTagId !== null)) {
      ctx.addIssue({
        code: "custom",
        path: ["resolvedTagId"],
        message: needsTag ? "tagProposal.resolvedTagRequired" : "tagProposal.rejectedHasNoTag",
      });
    }
  });

export type TagInput = z.infer<typeof tagInputSchema>;
export type TagProposalResolution = z.infer<typeof tagProposalResolutionSchema>;
export type TagRecord = z.infer<typeof tagRecordSchema>;
export type TagProposalInput = z.infer<typeof tagProposalInputSchema>;
export type TagProposalRecord = z.infer<typeof tagProposalRecordSchema>;
