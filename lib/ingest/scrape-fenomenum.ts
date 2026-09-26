import * as cheerio from "cheerio";
import type { ScrapedPage } from "./types";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export async function fetchHtml(url: string, retries = 3): Promise<string> {
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
          "Cache-Control": "no-cache",
        },
        redirect: "follow",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ao baixar ${url}`);
      }
      const html = await res.text();
      if (/just a moment|cf-browser-verification|challenge-platform/i.test(html) && html.length < 20000) {
        throw new Error(`Possível challenge/anti-bot em ${url}`);
      }
      if (/Error establishing a database connection/i.test(html)) {
        throw new Error(`HTTP 500 (DB) ao baixar ${url}`);
      }
      return html;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
  }
  throw lastError ?? new Error(`Falha ao baixar ${url}`);
}

/**
 * Extrai título + texto principal de um post WordPress do Fenomenum.
 */
export function parseFenomenumArticle(html: string, url: string): ScrapedPage {
  const $ = cheerio.load(html);

  $("script, style, nav, footer, aside, .comments, #comments, .sharedaddy, .jp-relatedposts").remove();

  const title =
    $("h1.entry-title").first().text().trim() ||
    $("article h1").first().text().trim() ||
    $("h1").first().text().trim() ||
    $("title").first().text().replace(/\s*[|\-–].*$/, "").trim();

  const publishedAt =
    $("time.entry-date").attr("datetime") ||
    $("time[datetime]").first().attr("datetime") ||
    $('meta[property="article:published_time"]').attr("content") ||
    null;

  const categories = new Set<string>();
  $(".cat-links a, .entry-categories a, a[rel='category tag']").each((_, el) => {
    const t = $(el).text().trim();
    if (t) categories.add(t);
  });

  const contentRoot =
    $(".entry-content").first().length > 0
      ? $(".entry-content").first()
      : $(".post-content").first().length > 0
        ? $(".post-content").first()
        : $("article").first();

  contentRoot.find("script, style, .sharedaddy, .jp-relatedposts, .adsbygoogle").remove();

  const paragraphs: string[] = [];
  contentRoot.find("p, h2, h3, li").each((_, el) => {
    const t = $(el).text().replace(/\s+/g, " ").trim();
    if (t.length >= 20) paragraphs.push(t);
  });

  let text = paragraphs.join("\n\n");
  if (text.length < 200) {
    text = contentRoot.text().replace(/\s+/g, " ").trim();
  }

  // Limite para o LLM (custo/contexto)
  const MAX = 12000;
  if (text.length > MAX) {
    text = `${text.slice(0, MAX)}\n\n[…texto truncado…]`;
  }

  return {
    url,
    title: title || url,
    publishedAt,
    categories: [...categories],
    text,
    sourceKind: "fenomenum",
    scrapedAt: new Date().toISOString(),
  };
}

export async function scrapeFenomenumPage(url: string): Promise<ScrapedPage> {
  const html = await fetchHtml(url);
  return parseFenomenumArticle(html, url);
}

/** Lista URLs de posts a partir de uma página de categoria do Fenomenum. */
export async function discoverFenomenumCategory(
  categoryUrl: string,
  limit = 20
): Promise<string[]> {
  const html = await fetchHtml(categoryUrl);
  const $ = cheerio.load(html);
  const urls = new Set<string>();

  $("a").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const u = new URL(href, categoryUrl);
      if (u.hostname !== "fenomenum.com.br") return;
      const path = u.pathname.replace(/\/$/, "");
      if (!path || path === "") return;
      // Ignora categorias, tags, página, author, feed
      if (
        /\/(category|tag|author|page|feed|wp-|cart|shop|produto)\b/i.test(path) ||
        path.split("/").filter(Boolean).length !== 1
      ) {
        return;
      }
      urls.add(`${u.origin}${path}/`);
    } catch {
      /* ignore */
    }
  });

  return [...urls].slice(0, limit);
}
