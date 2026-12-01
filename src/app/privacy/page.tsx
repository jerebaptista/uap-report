import { InstitutionalPage } from "@/components/institutional-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("privacy");
}

export default function PrivacyPage() {
  return <InstitutionalPage pageKey="privacy" />;
}
