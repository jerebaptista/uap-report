import { SectionPage } from "@/components/section-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("analytics");
}

export default function AnalyticsPage() {
  return <SectionPage pageKey="analytics" />;
}
