import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseBySlug, getEnvolvidoWithCases, getAllCasesForList } from "@/data/casos";
import { getResolvedRelatoImages } from "@/data/resolve-relato-images.server";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Item, ItemContent, ItemDescription, ItemHeader, ItemMedia, ItemTitle } from "@/components/ui/item";
import { ArrowLeft, Play } from "lucide-react";
import { getHynekScaleItem } from "@/types/hynek-scale";
import { getEnvironmentLabel, getPhenomenonLabel } from "@/lib/i18n";
import { CaseCard } from "@/components/casos/CaseCard";
import { EnvolvidosWithDrawer } from "./components/EnvolvidosWithDrawer";
import { RelatoImagesGrid } from "./components/RelatoImagesGrid";
import { Separator } from "@/components/ui/separator";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

const MONTHS: Record<number, string> = {
  1: "janeiro", 2: "fevereiro", 3: "março", 4: "abril", 5: "maio", 6: "junho",
  7: "julho", 8: "agosto", 9: "setembro", 10: "outubro", 11: "novembro", 12: "dezembro",
};

const OCCUPATION_LABELS: Record<string, string> = {
  testemunha: "Testemunha",
  funcionario_hospitalar: "Funcionário hospitalar",
  vitima: "Vítima",
  militar: "Militar",
  ufologo: "Ufólogo",
  jornalista: "Jornalista",
  pesquisador: "Pesquisador",
  outro: "Envolvido",
};

function formatCaseDate(date: Date | string, precision?: string | null): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  if (precision === "year" || !precision) return String(y);
  if (precision === "month") return `${MONTHS[m]} de ${y}`;
  const day = d.getDate();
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

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const caseData = getCaseBySlug(slug);
  if (!caseData) notFound();

  const sections = caseData.sections ?? {};
  const schemaMarkup = sections.schema_markup;
  const dataFormatada = formatCaseDate(caseData.date, caseData.datePrecision);
  // Topo: locationName, city/state ∙ Date (título e descrição só no head via generateMetadata)
  const cityState =
    caseData.address?.city && caseData.address?.state
      ? `${caseData.address.city}/${caseData.address.state}`
      : null;
  const locationPart = caseData.locationName?.trim() ?? "";
  const locLine = [locationPart, cityState].filter(Boolean).join(", ");
  const topLine = locLine ? (dataFormatada ? `${locLine} ∙ ${dataFormatada}` : locLine) : dataFormatada ?? "";
  const pageTitle = sections.seo?.meta_title ?? caseData.title;
  const pageDescription = sections.seo?.meta_description ?? null;
  const refsUnique = [
    ...caseData.sources.map((s) => ({ url: s.url, title: s.title || s.url })),
    ...(sections.links_externos ?? []).map((l) => ({
      url: l?.url ?? "#",
      title: l?.title ?? l?.label ?? "Link",
    })),
  ];
  const refsByUrl = new Map(refsUnique.map((r) => [r.url, r.title]));
  const refsList = Array.from(refsByUrl.entries()).map(([url, title]) => ({ url, title }));

  const spotifyFromSection = sections.spotify_podcasts ?? [];
  const spotifyFromMidia = (sections.midia_embasamento ?? [])
    .filter((m) => m?.type === "spotify" && m?.url)
    .map((m) => ({ url: m.url!, title: m.title ?? "" }));
  const spotifyItems = spotifyFromSection.length > 0 ? spotifyFromSection : spotifyFromMidia;
  const youtubeVideos = sections.youtube_videos ?? [];
  const envolvidos = sections.envolvidos ?? [];
  const allCasesList = getAllCasesForList();
  const envolvidosFromRefs = envolvidos
    .map((env) => {
      const withCases = getEnvolvidoWithCases(env.slug);
      if (!withCases) return null;
      const caseItems = withCases.caseSlugs
        .map((s) => allCasesList.find((c) => c.slug === s))
        .filter((x): x is NonNullable<typeof x> => x != null)
        .sort((a, b) => b.year - a.year);
      return {
        slug: env.slug,
        name: withCases.name,
        occupation: withCases.occupation,
        imageUrl: withCases.imageUrl,
        description: withCases.description,
        fontes: withCases.fontes,
        caseSlugs: withCases.caseSlugs,
        caseItems,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x != null);
  const envolvidosWithCases = envolvidosFromRefs;
  const heroUrl = caseData.heroImageUrl;
  const relatoImages = getResolvedRelatoImages(caseData);
  const envTags = caseData.environmentTags ?? [];
  const phenomTags = caseData.phenomenonTags ?? [];
  const allCases = getAllCasesForList();
  const similarCases = allCases
    .filter((c) => c.slug !== caseData.slug)
    .filter((c) => {
      const envMatch = envTags.some((t) => c.environmentTags.includes(t));
      const phenomMatch = phenomTags.some((t) => c.phenomenonTags.includes(t));
      return envMatch || phenomMatch;
    })
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-background">
      {schemaMarkup && Object.keys(schemaMarkup).length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaMarkup) }}
        />
      )}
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
            <p className="text-xl font-normal text-muted-foreground">
              {pageDescription}
            </p>
          )}
          {heroUrl && (
            <div className="w-full aspect-[21/9] rounded-xl overflow-hidden border bg-muted/50">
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

        {/* Spotify + Vídeos: logo abaixo das imagens, max-w-5xl, 6 colunas (Spotify 3, cada vídeo 2) */}
        {(spotifyItems.length > 0 || youtubeVideos.length > 0) && (
          <section className="max-w-5xl mx-auto w-full">
            <div className="grid grid-cols-4 gap-2">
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

        {/* Envolvidos, Referências, Tags, Posts, Casos similares: max-w-2xl */}
        <div className="max-w-2xl mx-auto space-y-12">
          {/* Envolvidos */}
          {envolvidosWithCases.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Envolvidos</h2>
              <EnvolvidosWithDrawer
                items={envolvidosWithCases}
                occupationLabels={OCCUPATION_LABELS}
                gridClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              />
            </section>
          )}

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

          {/* Tags (Ambiente + Fenômeno) */}
          {((caseData.environmentTags?.length ?? 0) > 0 || (caseData.phenomenonTags?.length ?? 0) > 0) && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Tags</h2>
              <div className="flex flex-wrap gap-4">
                {caseData.environmentTags && caseData.environmentTags.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Ambiente</p>
                    <div className="flex flex-wrap gap-2">
                      {caseData.environmentTags.map((tag) => (
                        <Badge key={tag} variant="muted" className="font-normal">
                          {getEnvironmentLabel(tag) || tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {caseData.phenomenonTags && caseData.phenomenonTags.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Fenômeno</p>
                    <div className="flex flex-wrap gap-2">
                      {caseData.phenomenonTags.map((tag) => (
                        <Badge key={tag} variant="muted" className="font-normal">
                          {getPhenomenonLabel(tag) || tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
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
              <ul className="space-y-3">
                {similarCases.map((c) => (
                  <li key={c.slug}>
                    <CaseCard {...c} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const caseData = getCaseBySlug(slug);
  if (!caseData) return { title: "Caso não encontrado" };
  const seoTitle = caseData.sections.seo?.meta_title ?? caseData.sections.seo?.title ?? caseData.title;
  const seoDesc = caseData.sections.seo?.meta_description ?? undefined;
  return {
    title: seoTitle ? `${seoTitle} | UAP Report` : `${caseData.title} | UAP Report`,
    description: seoDesc ?? undefined,
  };
}
