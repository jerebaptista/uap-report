import { SectionPage } from "@/components/section-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("privacy");
}

export default function PrivacyPage() {
  return <SectionPage pageKey="privacy" />;
}
