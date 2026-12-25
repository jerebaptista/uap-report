import Link from "next/link";
import { notFound } from "next/navigation";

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
import { loadWikiCasePage, type WikiCasePageData } from "@/db/wiki-cases";
import { getRequestDictionary } from "@/i18n/server";
import { getSiteUrl } from "@/lib/site";
import { buildCaseLinkIndex } from "@/wiki/markdown";
import { isAudioMedia, isDocumentMedia, isImageMedia, mediaLabel } from "@/wiki/media";
import { isSafeHttpUrl } from "@/wiki/safe-url";
import { caseHref } from "@/wiki/url";

function DocumentLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="text-primary underline-offset-4 hover:underline"
      rel="noopener noreferrer"
      target="_blank"
    >
      {label}
    </a>
  );
}

function AudioPlayer({ href, label }: { href: string; label: string }) {
  return (
    <audio controls preload="metadata" className="w-full" src={href}>
      <a href={href} rel="noopener noreferrer" target="_blank">
        {label}
      </a>
    </audio>
  );
}

function sourceHref(source: { url: string | null; archiveUrl: string | null }): string | null {
  if (source.url !== null && isSafeHttpUrl(source.url)) return source.url;
  if (source.archiveUrl !== null && isSafeHttpUrl(source.archiveUrl)) return source.archiveUrl;
  return null;
}

export async function WikiCasePage({ caseRef }: { caseRef: string }) {
  const { dictionary } = await getRequestDictionary();
  const copy = dictionary.wiki;

  let data: WikiCasePageData | null = null;
  let readFailed = false;
  try {
    data = await loadWikiCasePage(caseRef);
  } catch {
    readFailed = true;
  }

  if (readFailed) {
    return (
      <PageShell title={copy.errorTitle} description={copy.errorDescription}>
        <Card>
          <CardHeader>
            <CardTitle>{copy.errorTitle}</CardTitle>
            <CardDescription>{copy.errorDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href={caseHref(caseRef)}>{copy.retry}</Link>
            </Button>
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  if (data === null) notFound();

  const index = buildCaseLinkIndex(data.cases);
  const article = data.article;
  const title = article?.title ?? data.title;
  const shareUrl = new URL(caseHref(data.slug), getSiteUrl()).toString();
  const audios = data.media.filter(isAudioMedia);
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
                {data.sources.map((source) => {
                  const href = sourceHref(source);
                  return (
                    <li key={source.id}>
                      {href ? <DocumentLink href={href} label={source.title} /> : source.title}
                    </li>
                  );
                })}
                {documents.map((media) => {
                  const label = mediaLabel(media, copy.documentFallback);
                  return (
                    <li key={media.id}>
                      {isSafeHttpUrl(media.storageUrl) ? (
                        <DocumentLink href={media.storageUrl} label={label} />
                      ) : (
                        label
                      )}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        {audios.length > 0 || images.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{copy.mediaTitle}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {audios.length > 0 ? (
                <ul className="flex flex-col gap-4">
                  {audios.map((media) => {
                    const label = mediaLabel(media, copy.mediaFallback);
                    return (
                      <li key={media.id} className="flex flex-col gap-2">
                        {/* restricted_pending audio stays visible, same as photos. */}
                        {isSafeHttpUrl(media.storageUrl) ? (
                          <AudioPlayer href={media.storageUrl} label={label} />
                        ) : null}
                        <p className="text-sm text-muted-foreground">{label}</p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {images.length > 0 ? (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {images.map((media) => {
                    const label = mediaLabel(media, copy.mediaFallback);
                    return (
                      <li key={media.id} className="flex flex-col gap-2">
                        {isSafeHttpUrl(media.storageUrl) ? (
                          <>
                            {/* Storage photos stay visible even when license is restricted_pending. */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={media.storageUrl}
                              alt={label}
                              className="h-auto w-full rounded-xl"
                            />
                          </>
                        ) : null}
                        <p className="text-sm text-muted-foreground">{label}</p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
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
