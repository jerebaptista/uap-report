import { Suspense } from "react";

import { MetricsLoading } from "@/components/metrics-loading";
import { MetricsPage } from "@/components/metrics-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("home");
}

async function MetricsContent({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <MetricsPage
      searchParams={searchParams ? await searchParams : {}}
    />
  );
}

export default function HomePage(
  props: {
    searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
  } = {},
) {
  return (
    <Suspense fallback={<MetricsLoading />}>
      <MetricsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
