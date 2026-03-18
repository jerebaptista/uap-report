import { getSiteUrl, toAbsoluteAssetUrl } from "@/lib/site-url";
import { buildCaseMetaDescription } from "@/lib/case-meta-description";
import type { CasePageData } from "@/types/case-page-data";

const SITE_DESC =
  "Plataforma de casos ufológicos brasileiros: mapa, relatos documentados, fontes e estatísticas.";

/** Organization + WebSite com SearchAction (/casos?q=) — layout raiz. */
export function getRootJsonLdGraph(): Record<string, unknown> {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: "UAP Report",
        url: base,
        description: SITE_DESC,
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        name: "UAP Report",
        url: base,
        description: SITE_DESC,
        publisher: { "@id": `${base}/#organization` },
        inLanguage: "pt-BR",
        potentialAction: {
          "@type": "SearchAction",
          target: `${base}/casos?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/** Article mínimo quando o caso não tem schema_markup próprio. */
export function buildCaseArticleJsonLd(caseData: CasePageData, slug: string): Record<string, unknown> {
  const base = getSiteUrl();
  const pageUrl = `${base}/casos/${encodeURIComponent(slug)}`;
  const desc = buildCaseMetaDescription(caseData);
  const img = toAbsoluteAssetUrl(caseData.heroImageUrl);
  const rawDate = caseData.date?.trim();
  const datePublished =
    rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate)
      ? rawDate.slice(0, 10)
      : `${caseData.year}-01-01`;

  const doc: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: caseData.title,
    author: {
      "@type": "Organization",
      name: "UAP Report",
      url: base,
    },
    publisher: {
      "@type": "Organization",
      name: "UAP Report",
      url: base,
    },
    datePublished,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    url: pageUrl,
  };
  doc.description = desc;
  if (img) doc.image = [img];
  return doc;
}
