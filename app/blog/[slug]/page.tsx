import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { BlogBody } from "@/components/blog/BlogBody";
import { Badge } from "@/components/ui/badge";
import { getBlogPostBySlug, getBlogPostSlugs } from "@/lib/blog";
import { getSiteUrl } from "@/lib/site-url";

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

function credibilityStyles(level: string | undefined) {
  switch (level) {
    case "Alta":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
    case "Baixa":
      return "bg-amber-500/15 text-amber-800 dark:text-amber-400 border-amber-500/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const displayH1 = post.h1 || post.title;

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

          {post.credibilityLevel && (
            <div
              className={`mt-6 rounded-lg border px-4 py-3 text-sm ${credibilityStyles(post.credibilityLevel)}`}
            >
              <span className="font-semibold">Confiabilidade da informação: {post.credibilityLevel}</span>
              {post.credibilityExplanation && (
                <p className="mt-2 text-foreground/90 leading-relaxed">{post.credibilityExplanation}</p>
              )}
            </div>
          )}
        </header>

        <BlogBody markdown={post.bodyMarkdown} />

        {(post.tags?.length || post.keywords?.length) ? (
          <section className="mt-10 flex flex-wrap gap-2">
            {post.tags?.map((t) => (
              <Badge key={`t-${t}`} variant="secondary" className="font-normal">
                {t}
              </Badge>
            ))}
            {post.keywords?.map((k) => (
              <Badge key={`k-${k}`} variant="outline" className="font-normal text-muted-foreground">
                {k}
              </Badge>
            ))}
          </section>
        ) : null}

        {post.sources?.length > 0 && (
          <section className="mt-12 pt-8 border-t border-border">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">
              Fontes
            </h2>
            <ul className="space-y-3 text-sm">
              {post.sources.map((s, i) => (
                <li key={i} className="border-l-2 border-primary/30 pl-3">
                  {s.publisher && (
                    <span className="text-muted-foreground block text-xs mb-0.5">{s.publisher}</span>
                  )}
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline break-all font-medium"
                  >
                    {s.title || s.url}
                  </a>
                  {s.publishedAt && (
                    <span className="text-xs text-muted-foreground block mt-0.5">{s.publishedAt}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-xs text-muted-foreground mt-10 border-t border-border pt-6">
          Artigo apoiado por IA a partir de manchetes e resumos públicos (Google News). Factos devem ser
          confirmados nas fontes originais. Relatos:{" "}
          <Link href="/sobre" className="underline hover:text-foreground">
            contacto / sobre
          </Link>
          .
        </p>
      </article>
      <Footer />
    </div>
  );
}
