import { MapPinIcon } from "lucide-react";

import { PageShell } from "@/components/page-shell";
import { Card, CardContent } from "@/components/ui/card";
import { getRequestDictionary } from "@/i18n/server";
import { getPageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return getPageMetadata("home");
}

export default async function HomePage() {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages.home;

  return (
    <PageShell
      title={page.title}
      description={page.description}
      badge={dictionary.common.comingSoon}
    >
      <Card className="min-h-[24rem] flex-1 bg-mist/20">
        <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-muted-foreground">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-sage/25 text-primary">
            <MapPinIcon className="size-6" />
          </span>
          <p className="max-w-sm text-sm">{page.mapPlaceholder}</p>
        </CardContent>
      </Card>
    </PageShell>
  );
}
