import { InstitutionalPage } from "@/components/institutional-page";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("about");
}

export default function AboutPage() {
  return <InstitutionalPage pageKey="about" />;
}
