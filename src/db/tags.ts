import type { z } from "zod";

import {
  tagInputSchema,
  tagProposalInputSchema,
  tagProposalRecordSchema,
  tagProposalResolutionSchema,
  tagRecordSchema,
  type TagProposalRecord,
  type TagRecord,
} from "@/domain";

import type { Database } from "./client";

// Only ACTIVE tags reach public filters and charts.
export function createTagRepository(db: Database) {
  return {
    async create(input: z.input<typeof tagInputSchema>): Promise<TagRecord> {
      const row = await db.tag.create({ data: tagInputSchema.parse(input) });
      return tagRecordSchema.parse(row);
    },

    async findBySlug(namespace: string, slug: string): Promise<TagRecord | null> {
      const row = await db.tag.findUnique({ where: { namespace_slug: { namespace, slug } } });
      return row === null ? null : tagRecordSchema.parse(row);
    },

    async listActive(namespace?: string): Promise<TagRecord[]> {
      const rows = await db.tag.findMany({
        where: { status: "ACTIVE", ...(namespace === undefined ? {} : { namespace }) },
        orderBy: [{ namespace: "asc" }, { slug: "asc" }],
      });
      return rows.map((row) => tagRecordSchema.parse(row));
    },

    async attachToCase(caseId: string, tagId: string): Promise<void> {
      await db.caseTag.createMany({ data: [{ caseId, tagId }], skipDuplicates: true });
    },

    async listActiveForCase(caseId: string): Promise<TagRecord[]> {
      const rows = await db.tag.findMany({
        where: { status: "ACTIVE", cases: { some: { caseId } } },
        orderBy: [{ namespace: "asc" }, { slug: "asc" }],
      });
      return rows.map((row) => tagRecordSchema.parse(row));
    },

    async propose(input: z.input<typeof tagProposalInputSchema>): Promise<TagProposalRecord> {
      const row = await db.tagProposal.create({ data: tagProposalInputSchema.parse(input) });
      return tagProposalRecordSchema.parse(row);
    },

    async listPendingProposals(): Promise<TagProposalRecord[]> {
      const rows = await db.tagProposal.findMany({
        where: { status: "PENDING" },
        orderBy: [{ namespace: "asc" }, { proposedSlug: "asc" }, { createdAt: "asc" }],
      });
      return rows.map((row) => tagProposalRecordSchema.parse(row));
    },

    async resolveProposal(
      proposalId: string,
      resolution: z.input<typeof tagProposalResolutionSchema>,
      at: Date = new Date(),
    ): Promise<TagProposalRecord> {
      const row = await db.tagProposal.update({
        where: { id: proposalId, status: "PENDING" },
        data: { ...tagProposalResolutionSchema.parse(resolution), resolvedAt: at },
      });
      return tagProposalRecordSchema.parse(row);
    },
  };
}

export type TagRepository = ReturnType<typeof createTagRepository>;
