import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { BlogBody } from "@/components/blog/BlogBody";
import { Badge } from "@/components/ui/badge";
import {
  getBlogPostBySlug,
  getBlogPostSlugs,
  getPrimarySourceForDisplay,
  stripTrailingFonteLine,
} from "@/lib/blog";
import { getSiteUrl } from "@/lib/site-url";
import { resolvePublisherUrl } from "@/lib/resolve-publisher-url";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getBlogPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: "Post | UAP Report" };
  const base = getSiteUrl();
  const metaTitle = post.metaTitle || post.h1 || post.title;
  const metaDesc = post.metaDescription || post.excerpt || post.title;
  return {
    title: `${metaTitle} | Blog UAP Report`,
    description: metaDesc,
    keywords: post.keywords?.join(", "),
    openGraph: {
      title: metaTitle,
      description: metaDesc,
      type: "article",
      publishedTime: post.publishedAt,
      url: `${base}/blog/${slug}`,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const displayH1 = post.h1 || post.title;
  const rawSource = getPrimarySourceForDisplay(post);
  const bodyMarkdown = stripTrailingFonteLine(post.bodyMarkdown);

  let sourceBlock: {
    url: string;
    siteName: string;
    faviconUrl: string;
  } | null = null;
  if (rawSource) {
    const resolved = await resolvePublisherUrl(rawSource.url);
    try {
      const host = new URL(resolved).hostname;
      sourceBlock = {
        url: resolved,
        siteName: rawSource.siteName,
        faviconUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`,
      };
    } catch {
      sourceBlock = {
        url: resolved,
        siteName: rawSource.siteName,
        faviconUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(rawSource.faviconHost)}&sz=64`,
      };
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <article className="flex-1 container mx-auto px-4 py-10 max-w-3xl">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao blog
        </Link>

        <header className="mb-8">
          <time dateTime={post.publishedAt} className="text-sm text-muted-foreground">
            {new Date(post.publishedAt).toLocaleDateString("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mt-2 text-foreground">
            {displayH1}
          </h1>
          {(post.excerpt || post.metaDescription) && (
            <p className="text-lg text-muted-foreground mt-4 leading-relaxed">
              {post.excerpt || post.metaDescription}
            </p>
          )}
        </header>

        <BlogBody markdown={bodyMarkdown} />

        {sourceBlock ? (
          <section className="mt-10">
            <h4 className="text-base font-semibold tracking-tight text-foreground">Fonte</h4>
            <div className="mt-3 flex flex-wrap items-center gap-2 gap-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sourceBlock.faviconUrl}
                alt=""
                width={20}
                height={20}
                className="rounded-sm shrink-0"
              />
              <a
                href={sourceBlock.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-primary hover:underline underline-offset-4"
              >
                {sourceBlock.siteName}
              </a>
            </div>
          </section>
        ) : null}

        {(post.tags?.length || post.keywords?.length) ? (
          <section className="mt-10 flex flex-wrap gap-2">
            {post.tags?.map((t) => (
              <Badge key={`t-${t}`} variant="outline" className="font-normal">
                {t}
              </Badge>
            ))}
            {post.keywords?.map((k) => (
              <Badge key={`k-${k}`} variant="outline" className="font-normal">
                {k}
              </Badge>
            ))}
          </section>
        ) : null}
      </article>
      <Footer />
    </div>
  );
}
