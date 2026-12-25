import { Suspense } from "react";

import { MetricsLoading } from "@/components/metrics-loading";
import { MetricsPage } from "@/components/metrics-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("home");
}

export default function HomePage() {
  return (
    <Suspense fallback={<MetricsLoading />}>
      <MetricsPage />
    </Suspense>
  );
}
