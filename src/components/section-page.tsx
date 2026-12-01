import { PageShell } from "@/components/page-shell";
import { getRequestDictionary } from "@/i18n/server";
import type { PageKey } from "@/lib/page-metadata";

export async function SectionPage({ pageKey }: { pageKey: PageKey }) {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages[pageKey];

  return (
    <PageShell
      title={page.title}
      description={page.description}
      badge={dictionary.common.comingSoon}
    />
  );
}
