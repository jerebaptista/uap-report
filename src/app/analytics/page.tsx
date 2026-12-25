import { redirect } from "next/navigation";

import { parseMetricsSearch, serializeMetricsSearch } from "@/metrics/url";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const parsed = parseMetricsSearch(await searchParams);
  const query = serializeMetricsSearch(parsed.filters, parsed.view);
  redirect(query === "" ? "/" : `/?${query}`);
}
