import { PageShell } from "@/components/page-shell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRequestDictionary } from "@/i18n/server";
import { getContactEmail } from "@/lib/site";

type InstitutionalPageKey = "about" | "privacy";

export async function InstitutionalPage({
  pageKey,
}: {
  pageKey: InstitutionalPageKey;
}) {
  const { dictionary } = await getRequestDictionary();
  const page = dictionary.pages[pageKey];
  const contact = dictionary.institutional.contact;
  const contactEmail = getContactEmail();

  return (
    <PageShell title={page.title} description={page.description}>
      <div className="flex max-w-3xl flex-col gap-4">
        {Object.entries(page.sections).map(([key, section]) => (
          <Card key={key}>
            <CardHeader>
              <CardTitle className="font-heading text-lg font-semibold">
                <h2>{section.title}</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{section.body}</p>
            </CardContent>
          </Card>
        ))}

        <Card className="bg-sage/15">
          <CardHeader>
            <CardTitle className="font-heading text-lg font-semibold">
              <h2>{contact.title}</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-muted-foreground">{contact.body}</p>
            {contactEmail ? (
              <a
                href={`mailto:${contactEmail}`}
                className="w-fit rounded-md font-medium text-primary underline underline-offset-4"
              >
                {contactEmail}
              </a>
            ) : (
              <p className="text-sm font-medium">{contact.unavailable}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
