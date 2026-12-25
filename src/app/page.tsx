import { MetricsPage } from "@/components/metrics-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("home");
}

export default async function HomePage() {
  return MetricsPage();
}
