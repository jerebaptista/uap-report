import type { MetadataRoute } from "next";
import { getAllCaseSlugs } from "@/data/casos";
import { getCasesFromDb } from "@/lib/cases-db";
import { getSitemapBaseUrl } from "@/lib/site-url";
import { getAllBlogPosts } from "@/lib/blog";

const STATIC_PATHS: { path: string; changeFrequency: MetadataRoute.Sitemap[0]["changeFrequency"]; priority: number }[] = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/casos", changeFrequency: "daily", priority: 0.95 },
  { path: "/estatisticas", changeFrequency: "weekly", priority: 0.85 },
  { path: "/sobre", changeFrequency: "monthly", priority: 0.8 },
  { path: "/apoie", changeFrequency: "monthly", priority: 0.75 },
  { path: "/politica-de-privacidade", changeFrequency: "yearly", priority: 0.5 },
  { path: "/blog", changeFrequency: "daily", priority: 0.65 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSitemapBaseUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map(({ path, changeFrequency, priority }) => ({
    url: path ? `${base}${path}` : `${base}/`,
    lastModified: now,
    changeFrequency,
    priority,
  }));

  const slugSet = new Set<string>(getAllCaseSlugs());
  try {
    const dbCases = await getCasesFromDb();
    for (const c of dbCases) {
      if (c.slug?.trim()) slugSet.add(c.slug.trim());
    }
  } catch {
    /* build ou ambiente sem DATABASE_URL: só casos locais */
  }

  const caseEntries: MetadataRoute.Sitemap = [...slugSet].sort().map((slug) => ({
    url: `${base}/casos/${encodeURIComponent(slug)}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const blogPosts = getAllBlogPosts();
  const blogEntries: MetadataRoute.Sitemap = blogPosts.map((p) => ({
    url: `${base}/blog/${encodeURIComponent(p.slug)}`,
    lastModified: new Date(p.publishedAt),
    changeFrequency: "weekly" as const,
    priority: 0.55,
  }));

  return [...staticEntries, ...caseEntries, ...blogEntries];
}
