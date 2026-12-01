import { SectionPage } from "@/components/section-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("cases");
}

export default function CasesPage() {
  return <SectionPage pageKey="cases" />;
}
