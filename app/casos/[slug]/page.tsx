import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseBySlugFromDb, getCasesFromDb } from "@/lib/cases-db";
import { getCaseBySlug, getAllCasesForList } from "@/data/casos";
import {
  getFenomenumLeanCaseBySlug,
  getFenomenumLeanCaseList,
} from "@/lib/fenomenum-lean-map";
import { getResolvedRelatoImages } from "@/data/resolve-relato-images.server";
import { Footer } from "@/components/layout/Footer";
import { Item, ItemContent, ItemDescription, ItemHeader, ItemMedia, ItemTitle } from "@/components/ui/item";
import { ArrowLeft, Play } from "lucide-react";
import { getHynekScaleItem } from "@/types/hynek-scale";
import { CaseCard } from "@/components/casos/CaseCard";
import { RelatoImagesGrid } from "./components/RelatoImagesGrid";
import { Separator } from "@/components/ui/separator";
import type { CaseListItem } from "@/data/casos";
import type { CasePageData } from "@/types/case-page-data";
import { getSiteUrl, toAbsoluteAssetUrl } from "@/lib/site-url";
import { buildCaseArticleJsonLd } from "@/lib/seo-jsonld";
import { buildCaseMetaDescription } from "@/lib/case-meta-description";
import { formatCaseLocationDisplay } from "@/lib/format-case-location";

export const dynamic = "force-dynamic";

/** DB primeiro; depois local; depois inventário lean Fenomenum. */
async function resolveCaseData(slug: string): Promise<CasePageData | null> {
  try {
    const fromDb = await getCaseBySlugFromDb(slug);
    if (fromDb) return fromDb;
  } catch {
    /* pooler timeout, rede, etc. */
  }
  return getCaseBySlug(slug) ?? getFenomenumLeanCaseBySlug(slug) ?? null;
}

type Props = { params: Promise<{ slug: string }> };

const MAX_SIMILAR = 10;

/** Ordem de recomendação: 1 mesma cidade/UF + data antes, 2 mesma cidade/UF + data depois, 3 mesmo UF + data antes, 4 mesmo UF + data depois, 5 mesmo ano, 6 mesma raça do ser, 7 mesma escala Hynek. */
function getRecommendedSimilarCases(current: CasePageData, allCases: CaseListItem[]): CaseListItem[] {
  const currentSlug = current.slug;
  const currentCity = (current.address?.city ?? "").trim().toLowerCase();
  const currentState = (current.address?.state ?? "").trim().toUpperCase();
  const currentYear = current.year;
  const currentRacas = new Set((current.entity?.raca ?? []).concat(
    (current.beings ?? []).map((b) => b.race).filter(Boolean) as string[]
  ));
  const currentHynek = current.hynekScale ?? "";

  const others = allCases.filter((c) => c.slug !== currentSlug);
  const used = new Set<string>();
  const groups: CaseListItem[][] = [[], [], [], [], [], [], []];

  for (const c of others) {
    if (used.has(c.slug)) continue;
    const city = (c.city ?? "").trim().toLowerCase();
    const state = (c.state ?? "").trim().toUpperCase();
    const sameCity = currentCity && city && currentCity === city;
    const sameState = currentState && state && currentState === state;
    const yearBefore = c.year < currentYear;
    const yearAfter = c.year > currentYear;
    const sameYear = c.year === currentYear;
    const racas = new Set((c.entity?.raca ?? []).concat(
      (c.beings ?? []).map((b) => b.race).filter(Boolean) as string[]
    ));
    const sameRaca = [...currentRacas].some((r) => racas.has(r));
    const sameHynek = currentHynek && c.hynekScale === currentHynek;

    if (sameCity && sameState && yearBefore) { groups[0].push(c); used.add(c.slug); }
    else if (sameCity && sameState && yearAfter) { groups[1].push(c); used.add(c.slug); }
    else if (sameState && yearBefore) { groups[2].push(c); used.add(c.slug); }
    else if (sameState && yearAfter) { groups[3].push(c); used.add(c.slug); }
    else if (sameYear) { groups[4].push(c); used.add(c.slug); }
    else if (sameRaca) { groups[5].push(c); used.add(c.slug); }
    else if (sameHynek) { groups[6].push(c); used.add(c.slug); }
  }

  // Dentro de cada grupo: "antes" por year desc (mais recente primeiro), "depois" por year asc (mais antigo primeiro)
  groups[0].sort((a, b) => b.year - a.year);
  groups[1].sort((a, b) => a.year - b.year);
  groups[2].sort((a, b) => b.year - a.year);
  groups[3].sort((a, b) => a.year - b.year);
  groups[4].sort((a, b) => b.year - a.year);
  groups[5].sort((a, b) => b.year - a.year);
  groups[6].sort((a, b) => b.year - a.year);

  const ordered: CaseListItem[] = [];
  for (const g of groups) {
    for (const c of g) {
      if (ordered.length >= MAX_SIMILAR) break;
      ordered.push(c);
    }
    if (ordered.length >= MAX_SIMILAR) break;
  }
  return ordered;
}

const MONTHS: Record<number, string> = {
  1: "janeiro", 2: "fevereiro", 3: "março", 4: "abril", 5: "maio", 6: "junho",
  7: "julho", 8: "agosto", 9: "setembro", 10: "outubro", 11: "novembro", 12: "dezembro",
};

function formatCaseDate(date: Date | string, precision?: string | null): string {
  let y: number;
  let m: number;
  let day: number;
  if (typeof date === "string") {
    const iso = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      y = parseInt(iso[1]!, 10);
      m = parseInt(iso[2]!, 10);
      day = parseInt(iso[3]!, 10);
    } else {
      const d = new Date(date);
      y = d.getFullYear();
      m = d.getMonth() + 1;
      day = d.getDate();
    }
  } else {
    y = date.getFullYear();
    m = date.getMonth() + 1;
    day = date.getDate();
  }
  if (precision === "year" || !precision) return String(y);
  if (precision === "month") return `${MONTHS[m]} de ${y}`;
  return `${day} de ${MONTHS[m]} de ${y}`;
}

/** Renderiza relato com text-xl; linhas "h2. Título" viram <h2>. */
function RelatoContent({ text }: { text: string }) {
  if (text == null || typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  const blocks = trimmed.split(/\n\n+/).filter(Boolean);
  if (blocks.length === 0) return null;
  function renderParagraph(content: string) {
    const parts = content.split(/\*\*([^*]+)\*\*/);
    if (parts.length <= 1) return content;
    return parts.map((seg, k) => (k % 2 === 1 ? <strong key={k}>{seg}</strong> : seg));
  }

  return (
    <div className="prose prose-neutral dark:prose-invert max-w-none text-lg text-foreground/75">
      {blocks.map((block, i) => {
        const h2Match = block.match(/^h2\.\s+([\s\S]+)$/);
        if (h2Match) {
          return (
            <h2 key={i} className="text-2xl font-semibold mt-8 mb-4 first:mt-0 text-foreground">
              {h2Match[1].trim()}
            </h2>
          );
        }
        const h3Match = block.match(/^h3\.\s+([\s\S]+)$/);
        if (h3Match) {
          return (
            <h3 key={i} className="text-xl font-semibold mt-6 mb-3 first:mt-0 text-foreground">
              {h3Match[1].trim()}
            </h3>
          );
        }
        const h4Match = block.match(/^h4\.\s+([\s\S]+)$/);
        if (h4Match) {
          return (
            <h4 key={i} className="text-lg font-semibold mt-4 mb-2 first:mt-0 text-foreground">
              {h4Match[1].trim()}
            </h4>
          );
        }
        if (block.startsWith("- ")) {
          const items = block.split(/\n/).filter((l) => l.startsWith("- ")).map((l) => l.replace(/^-\s+/, ""));
          return (
            <ul key={i} className="list-disc list-inside mb-6 space-y-1">
              {items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        }
        if (block.includes("\n- ")) {
          const idx = block.indexOf("\n- ");
          const intro = block.slice(0, idx).trim();
          const listBlock = block.slice(idx);
          const items = listBlock.split(/\n/).filter((l) => l.startsWith("- ")).map((l) => l.replace(/^-\s+/, ""));
          return (
            <div key={i} className="mb-6">
              {intro && <p className="mb-2">{intro}</p>}
              <ul className="list-disc list-inside space-y-1">
                {items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            </div>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line mb-6 last:mb-0">
            {renderParagraph(block)}
          </p>
        );
      })}
    </div>
  );
}

function extractYoutubeEmbedParams(url: string): { videoId: string; start?: number } | null {
  const u = String(url);
  const id = u.match(/(?:v=|\/embed\/)([a-zA-Z0-9_-]{11})/)?.[1];
  if (!id) return null;
  const tMatch = u.match(/[?&]t=(\d+)/);
  const start = tMatch ? parseInt(tMatch[1], 10) : undefined;
  return { videoId: id, start };
}

function spotifyEmbedUrl(episodeUrl: string): string {
  const m = episodeUrl.match(/spotify\.com\/episode\/([a-zA-Z0-9]+)/);
  if (!m) return episodeUrl;
  return `https://open.spotify.com/embed/episode/${m[1]}`;
}

function faviconUrl(url: string): string {
  try {
    const host = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${host}&sz=32`;
  } catch {
    return "";
  }
}

/** Junta lista do Supabase com casos locais (slug do Supabase prevalece). */
function mergeCaseLists(
  dbList: CaseListItem[],
  localList: CaseListItem[]
): CaseListItem[] {
  const dbSlugs = new Set(dbList.map((c) => c.slug));
  const localOnly = localList.filter((c) => !dbSlugs.has(c.slug));
  return [...dbList, ...localOnly].sort((a, b) => b.year - a.year);
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const caseData = await resolveCaseData(slug);
  if (!caseData) notFound();

  const sections = caseData.sections ?? {};
  const schemaMarkup = sections.schema_markup;
  const dataFormatada = formatCaseDate(caseData.date, caseData.datePrecision);
  // Topo: com nome do local → "Nome, Cidade/UF"; sem nome → só "Cidade/UF" (ver formatCaseLocationDisplay)
  const locLine = formatCaseLocationDisplay({
    locationName: caseData.locationName,
    city: caseData.address?.city,
    state: caseData.address?.state,
  });
  const topLine = locLine ? (dataFormatada ? `${locLine} ∙ ${dataFormatada}` : locLine) : dataFormatada ?? "";
  const pageTitle = sections.seo?.meta_title ?? caseData.title;
  const pageDescription = sections.seo?.meta_description ?? null;
  const refsUnique = [
    ...(caseData.sources ?? []).map((s) => ({ url: s.url, title: s.title || s.url })),
    ...(Array.isArray(sections.links_externos) ? sections.links_externos : []).map((l) => ({
      url: l?.url ?? "#",
      title: l?.title ?? l?.label ?? "Link",
    })),
  ];
  const refsByUrl = new Map(refsUnique.map((r) => [r.url, r.title]));
  const refsList = Array.from(refsByUrl.entries()).map(([url, title]) => ({ url, title }));

  const spotifyFromSection = Array.isArray(sections.spotify_podcasts) ? sections.spotify_podcasts : [];
  const spotifyFromMidia = (Array.isArray(sections.midia_embasamento) ? sections.midia_embasamento : [])
    .filter((m) => m?.type === "spotify" && m?.url)
    .map((m) => ({ url: m.url!, title: m.title ?? "" }));
  const spotifyItems = spotifyFromSection.length > 0 ? spotifyFromSection : spotifyFromMidia;
  const youtubeVideos = Array.isArray(sections.youtube_videos) ? sections.youtube_videos : [];
  let dbCases: CaseListItem[] = [];
  try {
    dbCases = await getCasesFromDb();
  } catch {
    // Supabase inacessível
  }
  const allCasesList = mergeCaseLists(
    mergeCaseLists(dbCases, getAllCasesForList()),
    getFenomenumLeanCaseList()
  );

  const heroUrl = caseData.heroImageUrl;
  const relatoImages = getResolvedRelatoImages(caseData);
  const similarCases = getRecommendedSimilarCases(caseData, allCasesList);

  const hasCustomSchema = schemaMarkup && typeof schemaMarkup === "object" && Object.keys(schemaMarkup).length > 0;
  let jsonLdStr: string;
  try {
    const jsonLdPayload = hasCustomSchema ? schemaMarkup : buildCaseArticleJsonLd(caseData, slug);
    jsonLdStr = JSON.stringify(jsonLdPayload);
  } catch {
    try {
      jsonLdStr = JSON.stringify(buildCaseArticleJsonLd(caseData, slug));
    } catch {
      jsonLdStr = "{}";
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdStr }}
      />
      <div className="mx-auto px-4 py-8 sm:px-6 space-y-12">
        <div className="flex justify-center">
          <Link
            href="/casos"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar aos casos
          </Link>
        </div>

        {/* Topo: max-w-5xl */}
        <header className="max-w-5xl mx-auto space-y-10 text-center">
          {topLine && (
            <p className="text-lg -mb-4 text-foreground font-normal">
              {topLine}
            </p>
          )}
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground">
            {pageTitle}
          </h1>
          {pageDescription && (
            <p
              className="text-xl font-normal text-muted-foreground animate-in fade-in-0 slide-in-from-bottom-2 duration-500 fill-mode-both delay-150"
            >
              {pageDescription}
            </p>
          )}
          {heroUrl && (
            <div className="w-full aspect-video rounded-xl overflow-hidden border bg-muted/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroUrl}
                alt={caseData.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </header>

        {/* Relato: max-w-2xl (mesmo width do texto) + separator ao final */}
        {sections.relato && (
          <div className="max-w-2xl mx-auto space-y-8">
            {caseData.hynekScale && (() => {
              const hynekItem = getHynekScaleItem(caseData.hynekScale);
              if (!hynekItem) return null;
              return (
                <Item className="w-full" variant="outline" size="default">
                  <ItemMedia className="rounded-md bg-muted px-3 py-2 text-xs font-medium text-foreground shrink-0">
                    {hynekItem.label}
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{hynekItem.title}</ItemTitle>
                    <ItemDescription>
                      {hynekItem.description}
                      {hynekItem.classDescription ? ` ${hynekItem.classDescription}` : ""}
                    </ItemDescription>
                  </ItemContent>
                </Item>
              );
            })()}
            <RelatoContent text={sections.relato} />
            <Separator className="w-full" />
          </div>
        )}

        {/* Imagens: max-w-5xl, grid estilo Pinterest + lightbox */}
        {relatoImages.length > 0 && (
          <section className="max-w-5xl mx-auto w-full">
            <RelatoImagesGrid images={relatoImages} />
          </section>
        )}

        {/* Spotify + Vídeos: mobile/tablet 2 col (Spotify largura total, 2 YouTube/linha); lg+ 4 col (Spotify metade, 4 YouTube/linha) */}
        {(spotifyItems.length > 0 || youtubeVideos.length > 0) && (
          <section className="max-w-5xl mx-auto w-full">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {spotifyItems.map((item, idx) => (
                <div
                  key={`spotify-${idx}`}
                  className="col-span-2 rounded-2xl overflow-hidden bg-background border border-border"
                >
                  <iframe
                    title={item.title ? `Spotify: ${item.title}` : "Spotify"}
                    src={spotifyEmbedUrl(item.url)}
                    width="100%"
                    height="152"
                    allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="block border-0 rounded-lg w-full h-[152px]"
                  />
                </div>
              ))}
              {youtubeVideos.map((v, i) => {
                const params = v?.url ? extractYoutubeEmbedParams(v.url) : null;
                if (!params || !v?.url) return null;
                const thumbUrl = `https://img.youtube.com/vi/${params.videoId}/hqdefault.jpg`;
                return (
                  <a
                    key={i}
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-1 h-[152px] w-full rounded-2xl overflow-hidden border bg-black block relative group"
                  >
                    <img
                      src={thumbUrl}
                      alt={`Vídeo ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/50 transition-colors">
                      <span className="rounded-full bg-red-600/80 p-3 text-white">
                        <Play className="w-5 h-5 fill-current" />
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Referências, Posts, Casos similares: max-w-2xl */}
        <div className="max-w-2xl mx-auto space-y-12">
          {/* Referências */}
          {refsList.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Referências</h2>
              <ul className="space-y-3">
                {refsList.map((r, i) => (
                  <li key={i}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 text-sm text-primary hover:underline"
                    >
                      {faviconUrl(r.url) ? (
                        <img
                          src={faviconUrl(r.url)}
                          alt=""
                          width={20}
                          height={20}
                          className="shrink-0 rounded"
                        />
                      ) : null}
                      <span className="break-all">{r.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Posts do blog (se houver) */}
          {caseData.blogPosts && caseData.blogPosts.length > 0 && (
            <section className="border-t pt-8">
              <h2 className="text-lg font-semibold mb-4">Posts do blog</h2>
              <ul className="space-y-3">
                {caseData.blogPosts
                  .slice()
                  .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
                  .map((post) => (
                    <li key={post.id}>
                      <a
                        href={post.url.startsWith("http") ? post.url : `/${post.url.replace(/^\//, "")}`}
                        target={post.url.startsWith("http") ? "_blank" : undefined}
                        rel={post.url.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="font-medium text-primary underline hover:no-underline"
                      >
                        {post.title}
                      </a>
                      {post.excerpt && (
                        <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{post.excerpt}</p>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          )}

          {/* Casos similares (última seção) */}
          {similarCases.length > 0 && (
            <section className="border-t pt-8">
              <h2 className="text-lg font-semibold mb-4">Casos similares</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                {similarCases.map((c) => (
                  <CaseCard key={c.slug} {...c} variant="vertical" />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}

export async function generateMetadata({ params }: Props) {
  try {
    const { slug } = await params;
    const caseData = await resolveCaseData(slug);
    if (!caseData) return { title: "Caso não encontrado" };
    const seoTitle =
      caseData.sections?.seo?.meta_title ??
      caseData.sections?.seo?.title ??
      caseData.title;
    const metaDescription = buildCaseMetaDescription(caseData);
    const title = seoTitle ? `${seoTitle} | UAP Report` : `${caseData.title} | UAP Report`;
    const base = getSiteUrl();
    const canonicalPath = `/casos/${slug}`;
    const pageUrl = `${base}${canonicalPath}`;
    const ogImage = toAbsoluteAssetUrl(caseData.heroImageUrl);
    const rawDate = caseData.date?.trim();
    const y = typeof caseData.year === "number" && Number.isFinite(caseData.year) ? caseData.year : new Date().getFullYear();
    const publishedTime =
      rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : `${y}-01-01`;

    const metaTags = caseData.sections?.seo?.metaTags?.filter(Boolean) ?? [];

    return {
    title,
    description: metaDescription,
    ...(metaTags.length > 0 ? { keywords: metaTags } : {}),
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "article",
      locale: "pt_BR",
      url: pageUrl,
      title,
      description: metaDescription,
      publishedTime,
      ...(ogImage
        ? { images: [{ url: ogImage, alt: caseData.title }] }
        : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description: metaDescription,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
  } catch {
    return { title: "Caso | UAP Report" };
  }
}
