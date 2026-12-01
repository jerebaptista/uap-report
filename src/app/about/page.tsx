import { SectionPage } from "@/components/section-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("about");
}

export default function AboutPage() {
  return <SectionPage pageKey="about" />;
}
