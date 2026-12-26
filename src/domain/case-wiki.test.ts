import { describe, expect, it } from "vitest";

import type { CaseWikiDetail } from "./case-wiki";
import { toPublicCaseWikiDetail } from "./case-wiki";

const detail: CaseWikiDetail = {
  id: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
  caseCode: "6893",
  slug: "horror-em-aracariguama",
  fenomId: null,
  title: "Horror em Araçariguama",
  status: "DRAFT",
  occurredYear: 1946,
  occurredMonth: 3,
  occurredDay: null,
  occurredOn: "1946-03-01",
  datePrecision: "MONTH",
  countryCode: "BR",
  adminLevel1: "SP",
  adminLevel2: null,
  ibgeMunicipalityCode: null,
  placeName: null,
  locationPrecision: "UNKNOWN",
  coordinates: null,
  hynekScale: null,
  valleeClassification: null,
  dayPeriod: "UNKNOWN",
  timeOfDayHour: null,
  physicalEffects: [],
  environmentTags: [],
  sourceCount: 0,
  mediaCount: 1,
  obsidianMarkdown: "# ficha",
  openQuestions: null,
  sources: [],
  media: [
    {
      id: "bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
      kind: "PHOTO",
      storageUrl: "https://storage.example.org/pending.jpg",
      sourceUrl: null,
      archiveUrl: null,
      authorOrCollection: null,
      licenseType: "RESTRICTED_PENDING",
      attributionText: null,
      caption: "Foto pendente",
      isApproved: false,
      reviewedBy: "editor-interno",
      position: 0,
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
    },
  ],
  tags: [],
  article: {
    id: "11111111-1111-4111-8111-111111111111",
    caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
    linearIssueIdentifier: "HEN-31",
    title: "Artigo fixture",
    subtitle: null,
    slug: "artigo-fixture",
    language: "pt-BR",
    bodyMarkdown: "Corpo do artigo fixture.",
    summary: null,
    editorialStatus: "draft",
    version: 1,
    authorAgent: "fixture",
    researchedAt: null,
    reviewedAt: null,
    approvedAt: null,
    approver: "Henrique",
    editorialNotes: "Nota interna que não vai à wiki.",
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  },
};

describe("toPublicCaseWikiDetail", () => {
  it("keeps a draft article and pending media, and drops editorial internals", () => {
    const publicDetail = toPublicCaseWikiDetail(detail);

    expect(publicDetail.article).toMatchObject({
      title: "Artigo fixture",
      editorialStatus: "draft",
      bodyMarkdown: "Corpo do artigo fixture.",
    });
    expect(publicDetail.article).not.toHaveProperty("linearIssueIdentifier");
    expect(publicDetail.article).not.toHaveProperty("authorAgent");
    expect(publicDetail.article).not.toHaveProperty("approver");
    expect(publicDetail.article).not.toHaveProperty("editorialNotes");
    expect(publicDetail.media).toHaveLength(1);
    expect(publicDetail.media[0]).toMatchObject({
      storageUrl: "https://storage.example.org/pending.jpg",
      caption: "Foto pendente",
    });
    expect(publicDetail.media[0]).not.toHaveProperty("reviewedBy");
    expect(publicDetail.status).toBe("DRAFT");
  });

  it("keeps a null article and still omits residual internal media metadata", () => {
    const publicDetail = toPublicCaseWikiDetail({ ...detail, article: null });

    expect(publicDetail.article).toBeNull();
    expect(publicDetail.media[0]).not.toHaveProperty("reviewedBy");
    expect(publicDetail).not.toHaveProperty("authorAgent");
  });
});
