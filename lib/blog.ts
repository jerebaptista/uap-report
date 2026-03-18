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
