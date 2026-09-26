import * as cheerio from "cheerio";
import { fetchHtml, discoverFenomenumCategory } from "./scrape-fenomenum";

const POST_SITEMAP_CANDIDATES = [
  "https://fenomenum.com.br/wp-sitemap-posts-post-1.xml",
  "https://fenomenum.com.br/post-sitemap.xml",
  "https://fenomenum.com.br/sitemap_index.xml",
];

const CATEGORY_SEEDS = [
  "https://fenomenum.com.br/category/casos/",
  "https://fenomenum.com.br/category/historias-e-casos/casos-e-contatos/",
  "https://fenomenum.com.br/category/abducoes/",
];

function isCasePostUrl(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (u.hostname !== "fenomenum.com.br") return null;
    const path = u.pathname.replace(/\/$/, "");
    if (!path) return null;
    if (/\/(category|tag|author|page|feed|wp-|cart|shop|produto|comentario)\b/i.test(path)) {
      return null;
    }
    if (path.split("/").filter(Boolean).length !== 1) return null;
    return `${u.origin}${path}/`;
  } catch {
    return null;
  }
}

async function urlsFromSitemapXml(sitemapUrl: string): Promise<string[]> {
  const xml = await fetchHtml(sitemapUrl);
  const locs = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map((m) => m[1]!.trim());
  const out: string[] = [];
  for (const loc of locs) {
    if (loc.includes(".xml")) {
      // índice → recursão rasa
      try {
        const nested = await urlsFromSitemapXml(loc);
        out.push(...nested);
      } catch {
        /* ignore nested fail */
      }
      continue;
    }
    const post = isCasePostUrl(loc, sitemapUrl);
    if (post) out.push(post);
  }
  return out;
}

async function urlsFromCategoryPaginated(categoryUrl: string, maxPages = 40): Promise<string[]> {
  const found = new Set<string>();
  for (let page = 1; page <= maxPages; page++) {
    const url =
      page === 1 ? categoryUrl : categoryUrl.replace(/\/?$/, `/`) + `page/${page}/`;
    try {
      const batch = await discoverFenomenumCategory(url, 200);
      if (batch.length === 0) break;
      const before = found.size;
      for (const u of batch) found.add(u);
      if (found.size === before && page > 1) break;
      // pausa leve
      await new Promise((r) => setTimeout(r, 400));
    } catch {
      if (page > 1) break;
      throw new Error(`Falha na categoria ${url}`);
    }
  }
  return [...found];
}

/** Descobre URLs de posts no Fenomenum (sitemap com fallback em categorias). */
export async function discoverFenomenumCaseUrls(): Promise<{
  urls: string[];
  method: string;
}> {
  for (const sm of POST_SITEMAP_CANDIDATES) {
    try {
      const urls = await urlsFromSitemapXml(sm);
      if (urls.length > 10) {
        return { urls: [...new Set(urls)], method: `sitemap:${sm}` };
      }
    } catch {
      /* tenta próximo */
    }
  }

  const found = new Set<string>();
  for (const cat of CATEGORY_SEEDS) {
    try {
      const urls = await urlsFromCategoryPaginated(cat);
      for (const u of urls) found.add(u);
    } catch {
      /* continua */
    }
  }
  return { urls: [...found], method: "category-pagination" };
}

/** Heurística rápida: texto/título/URL sugerem Brasil (antes da extração lean). */
export function looksLikeBrazil(text: string, title = "", url = ""): boolean {
  const blob = `${title}\n${url}\n${text}`.toLowerCase();
  if (/\b(estados unidos|eua\b|usa\b|inglaterra|escócia|escocia|frança|franca|méxico|mexico|argentina|chile|peru|espanha|itália|italia|japão|japao|rússia|russia|china)\b/i.test(blob)) {
    // ainda pode citar Brasil; não exclui só por isso
  }
  const brSignals =
    /\b(brasil|brazil|brasileir[oa]|ceará|ceara|pernambuco|bahia|amazonas|pará|para\b|goiás|goias|mato grosso|minas gerais|são paulo|sao paulo|rio de janeiro|paraná|parana|santa catarina|rio grande do sul|paraíba|paraiba|alagoas|sergipe|piauí|piaui|maranhão|maranhao|tocantins|rondônia|rondonia|acre|amapá|amapa|distrito federal|brasília|brasilia|\b(ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to)\b)\b/i;
  return brSignals.test(blob);
}

export function parseSitemapLocsFromCheerioHtml(html: string, base: string): string[] {
  const $ = cheerio.load(html);
  const out: string[] = [];
  $("a").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const post = isCasePostUrl(href, base);
    if (post) out.push(post);
  });
  return out;
}
