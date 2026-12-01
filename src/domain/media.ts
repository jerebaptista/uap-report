import { z } from "zod";

import { licenseTypeSchema, mediaKindSchema } from "./enums";

export const mediaAssetInputSchema = z
  .object({
    kind: mediaKindSchema,
    storageUrl: z.url(),
    sourceUrl: z.url().nullable().default(null),
    archiveUrl: z.url().nullable().default(null),
    authorOrCollection: z.string().trim().min(1).nullable().default(null),
    licenseType: licenseTypeSchema.default("RESTRICTED_PENDING"),
    attributionText: z.string().trim().min(1).nullable().default(null),
    caption: z.string().trim().min(1).nullable().default(null),
    isApproved: z.boolean().default(false),
  })
  .superRefine((media, ctx) => {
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
  });

export type MediaAssetInput = z.infer<typeof mediaAssetInputSchema>;
