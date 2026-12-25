import { z } from "zod";

import { metricsCaseRecordSchema } from "./case";
import { mediaAssetRecordSchema } from "./media";
import { slugSchema } from "./slug";
import { caseSourceRecordSchema } from "./source";
import { tagRecordSchema } from "./tag";

export const editorialArticleStatusSchema = z.enum([
  "draft",
  "ready_for_review",
  "approved",
  "superseded",
]);

export const editorialArticleRecordSchema = z.object({
  id: z.uuid(),
  caseId: z.uuid(),
  linearIssueIdentifier: z.string().trim().min(1),
  title: z.string().trim().min(1),
  subtitle: z.string().nullable(),
  slug: slugSchema,
  language: z.string().trim().min(1),
  bodyMarkdown: z.string(),
  summary: z.string().nullable(),
  editorialStatus: editorialArticleStatusSchema,
  version: z.number().int().positive(),
  authorAgent: z.string().trim().min(1),
  researchedAt: z.date().nullable(),
  reviewedAt: z.date().nullable(),
  approvedAt: z.date().nullable(),
  approver: z.string().nullable(),
  editorialNotes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type EditorialArticleRecord = z.infer<typeof editorialArticleRecordSchema>;

// Public wiki article: editorial internals stay off the visitor payload.
export const publicEditorialArticleSchema = editorialArticleRecordSchema.omit({
  linearIssueIdentifier: true,
  authorAgent: true,
  approver: true,
  editorialNotes: true,
});

export type PublicEditorialArticle = z.infer<typeof publicEditorialArticleSchema>;

// Public media: reviewer identity stays off the visitor payload.
// Zod v4 forbids .omit() on schemas with refinements (mediaAssetRecordSchema).
export type PublicMediaAsset = Omit<z.infer<typeof mediaAssetRecordSchema>, "reviewedBy">;

// On-demand case page: body, open questions, sources, media, tags and latest article.
export const caseWikiDetailSchema = metricsCaseRecordSchema.safeExtend({
  id: z.uuid(),
  obsidianMarkdown: z.string().nullable(),
  openQuestions: z.string().nullable(),
  sources: z.array(caseSourceRecordSchema),
  media: z.array(mediaAssetRecordSchema),
  tags: z.array(tagRecordSchema),
  article: editorialArticleRecordSchema.nullable(),
});

export type CaseWikiDetail = z.infer<typeof caseWikiDetailSchema>;

export type PublicCaseWikiDetail = Omit<CaseWikiDetail, "article" | "media"> & {
  article: PublicEditorialArticle | null;
  media: PublicMediaAsset[];
};

function toPublicMediaAsset(
  asset: z.infer<typeof mediaAssetRecordSchema>,
): PublicMediaAsset {
  const { reviewedBy, ...publicAsset } = asset;
  void reviewedBy;
  return publicAsset;
}

export function toPublicCaseWikiDetail(detail: CaseWikiDetail): PublicCaseWikiDetail {
  return {
    ...detail,
    article:
      detail.article === null ? null : publicEditorialArticleSchema.parse(detail.article),
    media: detail.media.map(toPublicMediaAsset),
  };
}
