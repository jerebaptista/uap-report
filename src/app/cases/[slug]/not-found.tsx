import Link from "next/link";

import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRequestDictionary } from "@/i18n/server";

export default async function CaseNotFound() {
  const { dictionary } = await getRequestDictionary();
  const copy = dictionary.wiki;

  return (
    <PageShell title={copy.missingTitle} description={copy.missingDescription}>
      <Card>
        <CardHeader>
          <CardTitle>{copy.missingTitle}</CardTitle>
          <CardDescription>{copy.missingDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/cases">{copy.backToList}</Link>
          </Button>
        </CardContent>
      </Card>
    </PageShell>
  );
}
