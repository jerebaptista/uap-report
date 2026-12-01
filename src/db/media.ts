import type { z } from "zod";

import {
  mediaAssetInputSchema,
  mediaAssetRecordSchema,
  type MediaAssetRecord,
} from "@/domain";

import type { Database } from "./client";

export function createMediaRepository(db: Database) {
  return {
    async add(
      caseId: string,
      input: z.input<typeof mediaAssetInputSchema>,
      options: { position?: number } = {},
    ): Promise<MediaAssetRecord> {
      const row = await db.mediaAsset.create({
        data: {
          ...mediaAssetInputSchema.parse(input),
          caseId,
          position: options.position ?? 0,
        },
      });
      return mediaAssetRecordSchema.parse(row);
    },

    async listForCase(
      caseId: string,
      options: { approvedOnly?: boolean } = {},
    ): Promise<MediaAssetRecord[]> {
      const rows = await db.mediaAsset.findMany({
        where: { caseId, ...(options.approvedOnly ? { isApproved: true } : {}) },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      });
      return rows.map((row) => mediaAssetRecordSchema.parse(row));
    },
  };
}

export type MediaRepository = ReturnType<typeof createMediaRepository>;
