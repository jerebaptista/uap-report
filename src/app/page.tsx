import { MetricsPage } from "@/components/metrics-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("home");
}

export default async function HomePage(
  props: {
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
  } = {},
) {
  return MetricsPage({
    searchParams: props.searchParams ? await props.searchParams : {},
  });
}
