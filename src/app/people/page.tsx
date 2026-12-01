import { SectionPage } from "@/components/section-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("people");
}

export default function PeoplePage() {
  return <SectionPage pageKey="people" />;
}
