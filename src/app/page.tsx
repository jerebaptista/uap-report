import { CaseExplorer } from "@/components/case-explorer";
import { PageShell } from "@/components/page-shell";
import { loadMapPoints } from "@/db/map-points";
import { getRequestDictionary } from "@/i18n/server";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("home");
}

export default async function HomePage() {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages.home;
  const points = await loadMapPoints();

  return (
    <PageShell title={page.title} description={page.description}>
      <CaseExplorer points={points} />
    </PageShell>
  );
}
