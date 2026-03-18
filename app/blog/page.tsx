import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { getAllBlogPosts } from "@/lib/blog";

export default function BlogPage() {
  const posts = getAllBlogPosts();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 container mx-auto px-4 py-10 max-w-3xl">
        <header className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">Blog</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Resumos diários a partir do que circula na imprensa (Google News), com links para as fontes
            originais.
          </p>
        </header>

        {posts.length === 0 ? (
          <p className="text-muted-foreground rounded-lg border border-dashed p-8 text-center">
            Ainda não há publicações. O primeiro post será criado pelo workflow automático (GitHub Actions)
            ou ao correr <code className="text-sm bg-muted px-1 rounded">npm run blog:generate</code> com{" "}
            <code className="text-sm bg-muted px-1 rounded">OPENAI_API_KEY</code> definido.
          </p>
        ) : (
          <ul className="space-y-6">
            {posts.map((p) => (
              <li key={p.slug} className="border-b border-border pb-6 last:border-0">
                <Link href={`/blog/${p.slug}`} className="group block">
                  <time
                    dateTime={p.publishedAt}
                    className="text-sm text-muted-foreground"
                  >
                    {new Date(p.publishedAt).toLocaleDateString("pt-BR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                  <h2 className="text-xl font-semibold mt-1 group-hover:text-primary transition-colors">
                    {p.title}
                  </h2>
                  {p.excerpt && (
                    <p className="text-muted-foreground mt-2 line-clamp-2">{p.excerpt}</p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Footer />
    </div>
  );
}
