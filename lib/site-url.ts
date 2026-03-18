/**
 * URL canônica do site (SEO, sitemap, Open Graph).
 * Defina NEXT_PUBLIC_SITE_URL em produção (ex.: https://uap.report).
 * Na Vercel, sem essa var, usa VERCEL_URL.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_URL?.replace(/^https?:\/\//, "");
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/** Domínio indexado no Google: URLs do sitemap e linha Sitemap em robots.txt. */
const SITEMAP_PRODUCTION_BASE = "https://uapreport.app";

/**
 * Base para sitemap.xml e robots (entradas devem bater com o host que você submete no Search Console).
 * Produção na Vercel: https://uapreport.app (override com NEXT_PUBLIC_SITEMAP_URL).
 */
export function getSitemapBaseUrl(): string {
  const override = process.env.NEXT_PUBLIC_SITEMAP_URL?.trim();
  if (override) return override.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "production") return SITEMAP_PRODUCTION_BASE;
  return getSiteUrl();
}

export function getMetadataBase(): URL {
  const base = getSiteUrl();
  return new URL(base.endsWith("/") ? base : `${base}/`);
}

/** URL absoluta para OG/Twitter (hero relativo ou já absoluto). */
export function toAbsoluteAssetUrl(href: string | null | undefined): string | undefined {
  if (!href?.trim()) return undefined;
  const u = href.trim();
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith("/")) return `${getSiteUrl()}${u}`;
  return `${getSiteUrl()}/${u}`;
}
