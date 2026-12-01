import { z } from "zod";

import { licenseTypeSchema, mediaKindSchema } from "./enums";

const baseMediaAssetInputSchema = z.object({
  kind: mediaKindSchema,
  storageUrl: z.url(),
  sourceUrl: z.url().nullable().default(null),
  archiveUrl: z.url().nullable().default(null),
  authorOrCollection: z.string().trim().min(1).nullable().default(null),
  licenseType: licenseTypeSchema.default("RESTRICTED_PENDING"),
  attributionText: z.string().trim().min(1).nullable().default(null),
  caption: z.string().trim().min(1).nullable().default(null),
  isApproved: z.boolean().default(false),
});

function checkMediaInvariants(
  media: z.infer<typeof baseMediaAssetInputSchema>,
  ctx: z.RefinementCtx,
) {
  if (media.isApproved && media.licenseType === "RESTRICTED_PENDING") {
    ctx.addIssue({
      code: "custom",
      path: ["licenseType"],
      message: "media.approvedNeedsLicense",
    });
  }
  if (media.licenseType === "AI_ILLUSTRATIVE" && media.kind !== "ILLUSTRATION") {
    ctx.addIssue({
      code: "custom",
      path: ["kind"],
      message: "media.aiLicenseNeedsIllustration",
    });
  }
}

export const mediaAssetInputSchema =
  baseMediaAssetInputSchema.superRefine(checkMediaInvariants);

export const mediaAssetRecordSchema = baseMediaAssetInputSchema
  .extend({
    id: z.uuid(),
    caseId: z.uuid(),
    reviewedBy: z.string().nullable(),
    position: z.number().int(),
    createdAt: z.date(),
  })
  .superRefine(checkMediaInvariants);

export type MediaAssetInput = z.infer<typeof mediaAssetInputSchema>;
export type MediaAssetRecord = z.infer<typeof mediaAssetRecordSchema>;
