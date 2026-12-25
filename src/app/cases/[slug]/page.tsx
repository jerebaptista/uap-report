import { WikiCasePage } from "@/components/wiki-case-page";
import { loadWikiCasePage } from "@/db/wiki-cases";
import { getRequestDictionary } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { dictionary } = await getRequestDictionary();
  const data = await loadWikiCasePage(slug);
  if (data === null) {
    return { title: dictionary.wiki.missingTitle };
  }
  return { title: data.article?.title ?? data.title };
}

export default async function CasePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return WikiCasePage({ caseRef: slug });
}
