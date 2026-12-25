import { WikiPage } from "@/components/wiki-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("cases");
}

export default async function CasesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
} = {}) {
  return WikiPage({
    searchParams: searchParams ? await searchParams : {},
  });
}
