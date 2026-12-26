import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WikiPage } from "@/components/wiki-page";
import type { WikiList } from "@/db/wiki-cases";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { renderWithProviders } from "@/test-utils";
import { wikiCase } from "@/wiki/test-fixture";

let currentLocale: Locale = defaultLocale;
const loadWikiList = vi.fn<() => Promise<WikiList>>();
const replace = vi.fn();

vi.mock("@/db/wiki-cases", () => ({
  loadWikiList: () => loadWikiList(),
}));

vi.mock("@/i18n/server", () => ({
  getRequestDictionary: async () => ({
    locale: currentLocale,
    dictionary: getDictionary(currentLocale),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

beforeEach(() => {
  currentLocale = defaultLocale;
  loadWikiList.mockReset();
  replace.mockReset();
});

const withArticle = wikiCase({
  slug: "caso-varginha-sob-a-otica-dos-holofotes",
  caseCode: "4430",
  title: "Caso Varginha",
  occurredYear: 1996,
  occurredMonth: 1,
});

const withoutArticle = wikiCase({
  slug: "caso-itupeva",
  caseCode: "0905",
  title: "Caso Itupeva",
  occurredYear: 1997,
  occurredMonth: 4,
  occurredDay: 26,
});

const yearOnly = wikiCase({
  slug: "year-only-1954",
  caseCode: "1954",
  title: "Relato de 1954",
  datePrecision: "YEAR",
  occurredYear: 1954,
  occurredMonth: null,
  occurredDay: null,
});

describe.each(locales)("WikiPage in %s", (locale) => {
  beforeEach(() => {
    currentLocale = locale;
  });

  it("lists cases from the reader, including a case without an article", async () => {
    loadWikiList.mockResolvedValue({
      cases: [withArticle, withoutArticle],
      failures: [],
      tags: { tags: [], tagsBySlug: {} },
      articleSlugs: ["caso-varginha-sob-a-otica-dos-holofotes"],
    });

    renderWithProviders(await WikiPage(), locale);
    const dictionary = getDictionary(locale);

    expect(
      screen.getByRole("heading", { level: 1, name: dictionary.pages.cases.title }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Caso Varginha" })).toHaveAttribute(
      "href",
      "/cases/caso-varginha-sob-a-otica-dos-holofotes",
    );
    expect(screen.getByRole("link", { name: "Caso Itupeva" })).toHaveAttribute(
      "href",
      "/cases/caso-itupeva",
    );
    expect(screen.getByText(dictionary.wiki.articleBadge)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: dictionary.wiki.tag })).not.toBeInTheDocument();
  });

  it("hides a year-only case from a month recorte", async () => {
    loadWikiList.mockResolvedValue({
      cases: [withArticle, yearOnly],
      failures: [],
      tags: { tags: [], tagsBySlug: {} },
      articleSlugs: [],
    });

    renderWithProviders(await WikiPage({ searchParams: { month: "1" } }), locale);

    expect(screen.getByRole("link", { name: "Caso Varginha" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Relato de 1954" })).not.toBeInTheDocument();
  });

  it("shows the tag filter only when tag data exists", async () => {
    loadWikiList.mockResolvedValue({
      cases: [withArticle],
      failures: [],
      tags: {
        tags: [{ slug: "noite", labelPtBr: "Noite", labelPtPt: "Noite" }],
        tagsBySlug: { "caso-varginha-sob-a-otica-dos-holofotes": ["noite"] },
      },
      articleSlugs: [],
    });

    renderWithProviders(await WikiPage(), locale);
    expect(
      screen.getByRole("button", { name: getDictionary(locale).wiki.tag }),
    ).toBeInTheDocument();
  });

  it("does not treat a tag query as a recorte when tags are inactive", async () => {
    loadWikiList.mockResolvedValue({
      cases: [withArticle, withoutArticle],
      failures: [],
      tags: { tags: [], tagsBySlug: {} },
      articleSlugs: [],
    });

    renderWithProviders(await WikiPage({ searchParams: { tag: "noite" } }), locale);
    const dictionary = getDictionary(locale);

    expect(screen.getByText(dictionary.wiki.count.replace("{count}", "2"))).toBeInTheDocument();
    expect(
      screen.queryByText(
        dictionary.wiki.filtered.replace("{visible}", "2").replace("{total}", "2"),
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Caso Varginha" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Caso Itupeva" })).toBeInTheDocument();
  });

  it("shows failed records without the empty recorte message", async () => {
    loadWikiList.mockResolvedValue({
      cases: [],
      failures: [{ caseCode: "0905", field: "title", message: "missing title" }],
      tags: { tags: [], tagsBySlug: {} },
      articleSlugs: [],
    });

    renderWithProviders(await WikiPage(), locale);
    const dictionary = getDictionary(locale);

    expect(screen.getByText(dictionary.wiki.failuresTitle)).toBeInTheDocument();
    expect(screen.queryByText(dictionary.wiki.noResultsTitle)).not.toBeInTheDocument();
    expect(screen.queryByText(dictionary.wiki.emptyTitle)).not.toBeInTheDocument();
  });
});
