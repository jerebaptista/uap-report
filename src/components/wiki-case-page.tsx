import Link from "next/link";

import { MarkdownBody } from "@/components/markdown-body";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { loadWikiCasePage } from "@/db/wiki-cases";
import { getRequestDictionary } from "@/i18n/server";
import { getSiteUrl } from "@/lib/site";
import { buildCaseLinkIndex } from "@/wiki/markdown";
import { isDocumentMedia, isImageMedia, mediaLabel } from "@/wiki/media";
import { caseHref } from "@/wiki/url";

function DocumentLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="text-primary underline-offset-4 hover:underline"
      rel="noreferrer"
      target="_blank"
    >
      {label}
    </a>
  );
}

export async function WikiCasePage({ caseRef }: { caseRef: string }) {
  const { dictionary } = await getRequestDictionary();
  const copy = dictionary.wiki;
  const data = await loadWikiCasePage(caseRef);

  if (data === null) {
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

  const index = buildCaseLinkIndex(data.cases);
  const article = data.article;
  const title = article?.title ?? data.title;
  const shareUrl = new URL(caseHref(data.slug), getSiteUrl()).toString();
  const documents = data.media.filter(isDocumentMedia);
  const images = data.media.filter(isImageMedia);
  const body = data.obsidianMarkdown;

  return (
    <PageShell
      title={title}
      description={[data.caseCode, String(data.occurredYear), data.adminLevel1]
        .filter(Boolean)
        .join(" · ")}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/cases">{copy.backToList}</Link>
          </Button>
        </div>

        {article ? (
          <Card>
            <CardHeader>
              <CardTitle>{article.title}</CardTitle>
              {article.subtitle ? (
                <CardDescription>{article.subtitle}</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent>
              <MarkdownBody markdown={article.bodyMarkdown} index={index} />
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>{article ? copy.caseSheetTitle : copy.caseBodyTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            {body ? (
              <MarkdownBody markdown={body} index={index} />
            ) : (
              <p>{copy.bodyMissing}</p>
            )}
          </CardContent>
        </Card>

        {data.sources.length > 0 || documents.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{copy.sourcesTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3">
                {data.sources.map((source) => (
                  <li key={source.id}>
                    {source.url ? (
                      <DocumentLink href={source.url} label={source.title} />
                    ) : (
                      source.title
                    )}
                  </li>
                ))}
                {documents.map((media) => (
                  <li key={media.id}>
                    <DocumentLink
                      href={media.storageUrl}
                      label={mediaLabel(media, copy.documentFallback)}
                    />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {images.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{copy.mediaTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-4 sm:grid-cols-2">
                {images.map((media) => (
                  <li key={media.id} className="flex flex-col gap-2">
                    {/* Storage photos stay visible even when license is restricted_pending. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={media.storageUrl}
                      alt={mediaLabel(media, copy.mediaFallback)}
                      className="h-auto w-full rounded-xl"
                    />
                    <p className="text-sm text-muted-foreground">
                      {mediaLabel(media, copy.mediaFallback)}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>{copy.shareLabel}</CardTitle>
            <CardDescription>
              <a href={shareUrl} className="break-all text-primary underline-offset-4 hover:underline">
                {shareUrl}
              </a>
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </PageShell>
  );
}
