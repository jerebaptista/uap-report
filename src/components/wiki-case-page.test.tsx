import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WikiCasePage } from "@/components/wiki-case-page";
import type { WikiCasePageData } from "@/db/wiki-cases";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { renderWithProviders } from "@/test-utils";
import { wikiCase } from "@/wiki/test-fixture";

let currentLocale: Locale = defaultLocale;
const loadWikiCasePage = vi.fn<(caseRef: string) => Promise<WikiCasePageData | null>>();
const notFound = vi.fn(() => {
  throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
});

vi.mock("@/db/wiki-cases", () => ({
  loadWikiCasePage: (caseRef: string) => loadWikiCasePage(caseRef),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

beforeEach(() => {
  currentLocale = defaultLocale;
  loadWikiCasePage.mockReset();
  notFound.mockClear();
});

const listed = [
  wikiCase({ slug: "caso-itupeva", caseCode: "0905", title: "Caso Itupeva" }),
  wikiCase({
    slug: "horror-em-aracariguama",
    caseCode: "6893",
    title: "Horror em Araçariguama",
  }),
];

function detail(overrides: Partial<WikiCasePageData> = {}): WikiCasePageData {
  return {
    ...wikiCase({
      slug: "caso-itupeva",
      caseCode: "0905",
      title: "Caso Itupeva",
      occurredYear: 1997,
      occurredMonth: 4,
    }),
    id: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
    obsidianMarkdown: "---\nid: \"0905\"\n---\nVeja [[horror-em-aracariguama]]. Itupeva fica texto.",
    openQuestions: null,
    sources: [],
    media: [],
    tags: [],
    article: null,
    cases: listed,
    ...overrides,
  };
}

describe.each(locales)("WikiCasePage in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("shows the case Markdown when there is no article", async () => {
    loadWikiCasePage.mockResolvedValue(detail());

    renderWithProviders(await WikiCasePage({ caseRef: "caso-itupeva" }), locale);
    const copy = getDictionary(locale).wiki;

    expect(screen.getByRole("heading", { level: 1, name: "Caso Itupeva" })).toBeInTheDocument();
    expect(screen.getByText(copy.caseBodyTitle)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "horror-em-aracariguama" })).toHaveAttribute(
      "href",
      "/cases/horror-em-aracariguama",
    );
    expect(screen.getByText(/Itupeva fica texto/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Itupeva" })).not.toBeInTheDocument();
    expect(screen.queryByText(/id: "0905"/)).not.toBeInTheDocument();
  });

  it("shows a draft article, sources, pending media, and a Drive document", async () => {
    loadWikiCasePage.mockResolvedValue(
      detail({
        slug: "horror-em-aracariguama",
        caseCode: "6893",
        title: "Horror em Araçariguama",
        occurredYear: 1946,
        occurredMonth: 3,
        obsidianMarkdown: "# ficha",
        article: {
          id: "11111111-1111-4111-8111-111111111111",
          caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
          title: "Horror em Araçariguama: o caso João Prestes Filho (1946)",
          subtitle: null,
          slug: "horror-em-aracariguama-joao-prestes-1946",
          language: "pt-BR",
          bodyMarkdown: "O artigo descreve o caso.",
          summary: null,
          editorialStatus: "draft",
          version: 1,
          authorAgent: "fixture",
          researchedAt: null,
          reviewedAt: null,
          approvedAt: null,
          createdAt: new Date("2026-12-01T00:00:00.000Z"),
          updatedAt: new Date("2026-12-01T00:00:00.000Z"),
        },
        sources: [
          {
            id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            sourceDocumentId: null,
            kind: "ARTICLE",
            title: "Fonte fixture",
            url: "https://example.org/fonte",
            archiveUrl: null,
            publisher: null,
            author: null,
            referenceCode: null,
            publishedOn: null,
            position: 0,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        ],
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
            reviewedBy: null,
            position: 0,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
          {
            id: "cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            kind: "OFFICIAL_DOCUMENT",
            storageUrl: "https://drive.google.com/file/d/fixture/view",
            sourceUrl: null,
            archiveUrl: null,
            authorOrCollection: null,
            licenseType: "RESTRICTED_PENDING",
            attributionText: null,
            caption: "PDF do Drive",
            isApproved: false,
            reviewedBy: null,
            position: 1,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        ],
      }),
    );

    renderWithProviders(await WikiCasePage({ caseRef: "6893" }), locale);
    const copy = getDictionary(locale).wiki;

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Horror em Araçariguama: o caso João Prestes Filho (1946)",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("O artigo descreve o caso.")).toBeInTheDocument();
    expect(screen.getByText(copy.caseSheetTitle)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ficha" })).toBeInTheDocument();
    expect(screen.getByText(copy.sourcesTitle)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fonte fixture" })).toHaveAttribute(
      "href",
      "https://example.org/fonte",
    );
    expect(screen.getByRole("link", { name: "Fonte fixture" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getByRole("link", { name: "PDF do Drive" })).toHaveAttribute(
      "href",
      "https://drive.google.com/file/d/fixture/view",
    );
    expect(screen.getByRole("link", { name: "PDF do Drive" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: "PDF do Drive" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.queryByRole("img", { name: "PDF do Drive" })).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto pendente" })).toHaveAttribute(
      "src",
      "https://storage.example.org/pending.jpg",
    );
    expect(screen.getByText(copy.shareLabel)).toBeInTheDocument();
  });

  it("renders a .mp3 stored as photo with an audio player, never as an image", async () => {
    loadWikiCasePage.mockResolvedValue(
      detail({
        media: [
          {
            id: "eeeeeeee-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            kind: "PHOTO",
            storageUrl: "https://storage.example.org/case-media/8351/entrevista.mp3?token=1",
            sourceUrl: null,
            archiveUrl: null,
            authorOrCollection: null,
            licenseType: "RESTRICTED_PENDING",
            attributionText: null,
            caption: "Áudio do caso 8351",
            isApproved: false,
            reviewedBy: null,
            position: 0,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
          {
            id: "ffffffff-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            kind: "OFFICIAL_DOCUMENT",
            storageUrl: "https://storage.example.org/case-media/audio/depoimento.mp3",
            sourceUrl: null,
            archiveUrl: null,
            authorOrCollection: null,
            licenseType: "RESTRICTED_PENDING",
            attributionText: null,
            caption: "Depoimento em áudio",
            isApproved: false,
            reviewedBy: null,
            position: 1,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        ],
      }),
    );

    renderWithProviders(await WikiCasePage({ caseRef: "caso-itupeva" }), locale);
    const copy = getDictionary(locale).wiki;

    expect(screen.getByText(copy.mediaTitle)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Áudio do caso 8351" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Depoimento em áudio" })).not.toBeInTheDocument();

    const players = document.querySelectorAll("audio");
    expect(players).toHaveLength(2);
    expect(players[0]).toHaveAttribute(
      "src",
      "https://storage.example.org/case-media/8351/entrevista.mp3?token=1",
    );
    expect(players[1]).toHaveAttribute(
      "src",
      "https://storage.example.org/case-media/audio/depoimento.mp3",
    );
    expect(screen.getAllByText("Áudio do caso 8351").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Depoimento em áudio").length).toBeGreaterThan(0);
  });

  it("does not render javascript or data URLs as source links or images", async () => {
    loadWikiCasePage.mockResolvedValue(
      detail({
        sources: [
          {
            id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            sourceDocumentId: null,
            kind: "ARTICLE",
            title: "Fonte javascript",
            url: "javascript:alert(1)",
            archiveUrl: null,
            publisher: null,
            author: null,
            referenceCode: null,
            publishedOn: null,
            position: 0,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
          {
            id: "bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            sourceDocumentId: null,
            kind: "ARTICLE",
            title: "Fonte data",
            url: "data:text/html,fonte",
            archiveUrl: null,
            publisher: null,
            author: null,
            referenceCode: null,
            publishedOn: null,
            position: 1,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        ],
        media: [
          {
            id: "cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            kind: "PHOTO",
            storageUrl: "javascript:alert(1)",
            sourceUrl: null,
            archiveUrl: null,
            authorOrCollection: null,
            licenseType: "RESTRICTED_PENDING",
            attributionText: null,
            caption: "Foto javascript",
            isApproved: false,
            reviewedBy: null,
            position: 0,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
          {
            id: "dddddddd-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            kind: "PHOTO",
            storageUrl: "data:image/png;base64,aaaa",
            sourceUrl: null,
            archiveUrl: null,
            authorOrCollection: null,
            licenseType: "RESTRICTED_PENDING",
            attributionText: null,
            caption: "Foto data",
            isApproved: false,
            reviewedBy: null,
            position: 1,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        ],
      }),
    );

    renderWithProviders(await WikiCasePage({ caseRef: "caso-itupeva" }), locale);

    expect(screen.getByText("Fonte javascript")).toBeInTheDocument();
    expect(screen.getByText("Fonte data")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Fonte javascript" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Fonte data" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Foto javascript" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Foto data" })).not.toBeInTheDocument();
    expect(screen.getByText("Foto javascript")).toBeInTheDocument();
    expect(screen.getByText("Foto data")).toBeInTheDocument();
  });

  it("links a source to the archive URL when the original URL is missing", async () => {
    loadWikiCasePage.mockResolvedValue(
      detail({
        sources: [
          {
            id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
            caseId: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
            sourceDocumentId: null,
            kind: "ARTICLE",
            title: "Fonte arquivada",
            url: null,
            archiveUrl: "https://archive.example.org/fonte",
            publisher: null,
            author: null,
            referenceCode: null,
            publishedOn: null,
            position: 0,
            createdAt: new Date("2026-12-01T00:00:00.000Z"),
          },
        ],
      }),
    );

    renderWithProviders(await WikiCasePage({ caseRef: "caso-itupeva" }), locale);

    expect(screen.getByRole("link", { name: "Fonte arquivada" })).toHaveAttribute(
      "href",
      "https://archive.example.org/fonte",
    );
  });

  it("returns a not-found response when the case does not exist", async () => {
    loadWikiCasePage.mockResolvedValue(null);

    await expect(WikiCasePage({ caseRef: "caso-inexistente" })).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
    expect(notFound).toHaveBeenCalledOnce();
  });

  it("shows a friendly error when the case read fails", async () => {
    loadWikiCasePage.mockRejectedValue(new Error("database unavailable"));

    renderWithProviders(await WikiCasePage({ caseRef: "caso-itupeva" }), locale);
    const copy = getDictionary(locale).wiki;

    expect(screen.getByRole("heading", { level: 1, name: copy.errorTitle })).toBeInTheDocument();
    expect(screen.getAllByText(copy.errorDescription).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: copy.retry })).toHaveAttribute(
      "href",
      "/cases/caso-itupeva",
    );
  });
});
