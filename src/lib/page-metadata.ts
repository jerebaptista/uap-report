import type { Metadata } from "next";

import type { Dictionary } from "@/i18n/dictionaries";
import { getRequestDictionary } from "@/i18n/server";

export type PageKey = keyof Dictionary["pages"];

export async function getPageMetadata(pageKey: PageKey): Promise<Metadata> {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages[pageKey];
  return { title: page.title, description: page.description };
}
