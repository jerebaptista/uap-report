import type { Metadata } from "next";

import { locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { getRequestDictionary } from "@/i18n/server";

export type PageKey = keyof Dictionary["pages"];

export const pagePaths: Record<PageKey, string> = {
  home: "/",
  cases: "/cases",
  people: "/people",
  analytics: "/analytics",
  about: "/about",
  privacy: "/privacy",
};

export function toOpenGraphLocale(locale: Locale): string {
  return locale.replace("-", "_");
}

export async function getPageMetadata(pageKey: PageKey): Promise<Metadata> {
  const { locale, dictionary } = await getRequestDictionary();
  const page = dictionary.pages[pageKey];
  const siteName = dictionary.site.name;

  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: pagePaths[pageKey] },
    openGraph: {
      type: "website",
      siteName,
      title: `${page.title} | ${siteName}`,
      description: page.description,
      url: pagePaths[pageKey],
      locale: toOpenGraphLocale(locale),
      alternateLocale: locales
        .filter((option) => option !== locale)
        .map(toOpenGraphLocale),
    },
  };
}
