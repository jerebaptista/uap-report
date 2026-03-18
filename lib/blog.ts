import fs from "fs";
import path from "path";
import type { BlogPost } from "@/types/blog-post";

const POSTS_DIR = path.join(process.cwd(), "content", "blog", "posts");

function safeReadPost(file: string): BlogPost | null {
  try {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
    const p = JSON.parse(raw) as BlogPost;
    if (!p?.slug || !p?.title || typeof p.bodyMarkdown !== "string") return null;
    return p;
  } catch {
    return null;
  }
}

export function getAllBlogPosts(): BlogPost[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".json"));
  const posts = files.map(safeReadPost).filter((p): p is BlogPost => p != null);
  posts.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return posts;
}

export function getBlogPostSlugs(): string[] {
  return getAllBlogPosts().map((p) => p.slug);
}

export function getBlogPostBySlug(slug: string): BlogPost | null {
  const file = `${slug}.json`;
  const full = path.join(POSTS_DIR, file);
  if (!fs.existsSync(full)) return null;
  return safeReadPost(file);
}

/** Remove linha final **Fonte:** […](url) ou bloco ## Fonte (evita duplicar o rodapé da página). */
export function stripTrailingFonteLine(markdown: string): string {
  let s = markdown.trimEnd();
  s = s.replace(/\n*\*\*Fonte:\*\*\s*\[[^\]]*\]\([^)]+\)\s*$/i, "").trimEnd();
  s = s.replace(/\n*##\s+Fonte\s*\n[\s\S]*$/i, "").trimEnd();
  return s;
}

export type BlogSourceDisplay = {
  url: string;
  siteName: string;
  faviconHost: string;
};

/** Primeira fonte do JSON ou, em último caso, link extraído da linha Fonte no markdown. */
export function getPrimarySourceForDisplay(post: BlogPost): BlogSourceDisplay | null {
  const first = post.sources?.[0];
  if (first?.url?.trim()) {
    try {
      const u = new URL(first.url.trim());
      const faviconHost = u.hostname;
      const siteName =
        first.publisher?.trim() ||
        (first.title && first.title.length < 80 ? first.title.trim() : "") ||
        faviconHost.replace(/^www\./i, "");
      return {
        url: first.url.trim(),
        siteName: siteName || faviconHost,
        faviconHost,
      };
    } catch {
      /* continua */
    }
  }
  const m = post.bodyMarkdown.match(/\*\*Fonte:\*\*\s*\[([^\]]*)\]\(([^)\s]+)\)\s*$/im);
  if (m?.[2]) {
    try {
      const u = new URL(m[2].trim());
      const name = m[1]?.trim();
      return {
        url: m[2].trim(),
        siteName: name || u.hostname.replace(/^www\./i, ""),
        faviconHost: u.hostname,
      };
    } catch {
      return null;
    }
  }
  return null;
}
