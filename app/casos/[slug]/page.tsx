import { notFound } from "next/navigation";
import Link from "next/link";
import { getCaseBySlug } from "./data";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft } from "lucide-react";
import { HYNEK_SCALE_LABELS } from "@/types/index";
import type { HynekScaleType } from "@/types/index";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

const MONTHS: Record<number, string> = {
  1: "janeiro", 2: "fevereiro", 3: "março", 4: "abril", 5: "maio", 6: "junho",
  7: "julho", 8: "agosto", 9: "setembro", 10: "outubro", 11: "novembro", 12: "dezembro",
};

const BR_STATE_NAMES: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará",
  DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão",
  MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará",
  PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima",
  SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

const OCCUPATION_LABELS: Record<string, string> = {
  testemunha: "Testemunha",
  vitima: "Vítima",
  militar: "Militar",
  ufologo: "Ufólogo",
  jornalista: "Jornalista",
  pesquisador: "Pesquisador",
  outro: "Envolvido",
};

function formatLocationDisplay(locationName: string | null): string {
  if (!locationName?.trim()) return "";
  const s = locationName.trim();
  const parts = s.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return s;
  const lastPart = parts[parts.length - 1];
  let city: string;
  let uf: string;
  if (lastPart.includes(" - ")) {
    const [c, u] = lastPart.split(" - ").map((x) => x.trim());
    city = c ?? "";
    uf = (u ?? "").toUpperCase();
  } else {
    uf = lastPart.toUpperCase();
    city = parts.length >= 2 ? parts[parts.length - 2] : "";
  }
  const stateName = BR_STATE_NAMES[uf];
  if (stateName) return city ? `${city}, ${stateName}` : stateName;
  return s;
}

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
    <div className="prose prose-neutral dark:prose-invert max-w-none text-lg">
      {blocks.map((block, i) => {
        const h2Match = block.match(/^h2\.\s+([\s\S]+)$/);
        if (h2Match) {
          return (
            <h2 key={i} className="text-2xl font-semibold mt-8 mb-4 first:mt-0">
              {h2Match[1].trim()}
            </h2>
          );
        }
        const h3Match = block.match(/^h3\.\s+([\s\S]+)$/);
        if (h3Match) {
          return (
            <h3 key={i} className="text-xl font-semibold mt-6 mb-3 first:mt-0">
              {h3Match[1].trim()}
            </h3>
          );
        }
        const h4Match = block.match(/^h4\.\s+([\s\S]+)$/);
        if (h4Match) {
          return (
            <h4 key={i} className="text-lg font-semibold mt-4 mb-2 first:mt-0">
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
  const localDisplay = formatLocationDisplay(caseData.locationName);
  const metaTitle = sections.seo?.meta_title ?? caseData.title;
  const metaDescription = sections.seo?.meta_description ?? caseData.summary;
  const topLine = [caseData.title, localDisplay, dataFormatada].filter(Boolean).join(" ∙ ");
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
  const heroUrl = caseData.heroImageUrl;
  const relatoImages = sections.relatoImages ?? [];
  const tags = sections.tags ?? [];

  return (
    <div className="min-h-screen bg-muted/30">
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
          <p className="text-lg -mb-2 text-foreground font-normal">
            {topLine}
          </p>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground">
            {metaTitle}
          </h1>
          {metaDescription && (
            <p className="text-xl font-normal text-muted-foreground">
              {metaDescription}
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

        {/* Resto: max-w-2xl (672px) */}
        <div className="max-w-2xl mx-auto space-y-12">
          {/* 1. Badge escala Hynek (variável por caso) + Texto do relato + Tags + Imagens */}
          {sections.relato && (
            <section className="space-y-8">
              {caseData.hynekScale && HYNEK_SCALE_LABELS[caseData.hynekScale as HynekScaleType] && (
                <Badge variant="secondary" className="text-sm font-normal">
                  {HYNEK_SCALE_LABELS[caseData.hynekScale as HynekScaleType]}
                </Badge>
              )}
              <RelatoContent text={sections.relato} />
              {relatoImages.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
                  {relatoImages.map((img, i) => (
                    <figure key={i} className="space-y-2">
                      <div className="rounded-lg overflow-hidden border bg-muted/30 aspect-[4/3] flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.src}
                          alt={img.caption || `Imagem ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {img.caption && (
                        <figcaption className="text-sm text-muted-foreground">
                          {img.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 2. Envolvidos: avatar + nome + ocupação */}
          {envolvidos.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Envolvidos</h2>
              <ul className="space-y-4">
                {envolvidos.map((p, i) => (
                  <li key={i} className="flex items-center gap-4">
                    <Avatar className="h-14 w-14 shrink-0">
                      {p.imageUrl && (
                        <AvatarImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="object-cover"
                        />
                      )}
                      <AvatarFallback className="text-lg font-semibold text-muted-foreground">
                        {p.name.split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {OCCUPATION_LABELS[p.occupation] ?? p.occupation}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {envolvidos.length > 0 && <Separator className="my-8" />}

          {/* 3. Mídia: podcasts Spotify + vídeos YouTube (gap uniforme) */}
          {(spotifyItems.length > 0 || youtubeVideos.length > 0) && (
            <section className="w-full space-y-6">
              {spotifyItems.length > 0 &&
                spotifyItems.map((item, idx) => (
                  <div key={idx} className="w-full rounded-none bg-background">
                    <iframe
                      title={item.title ? `Spotify: ${item.title}` : "Spotify"}
                      src={spotifyEmbedUrl(item.url)}
                      width="100%"
                      height="152"
                      allowFullScreen
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="border-0 rounded-none"
                    />
                  </div>
                ))}
              {youtubeVideos.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {youtubeVideos.map((v, i) => {
                  const params = v?.url ? extractYoutubeEmbedParams(v.url) : null;
                  if (!params) return null;
                  const embedSrc = params.start != null
                    ? `https://www.youtube.com/embed/${params.videoId}?start=${params.start}`
                    : `https://www.youtube.com/embed/${params.videoId}`;
                  return (
                    <div key={i} className="aspect-video w-full rounded-lg overflow-hidden border bg-black">
                      <iframe
                        title={`Vídeo ${i + 1}`}
                        src={embedSrc}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full"
                      />
                    </div>
                  );
                })}
                </div>
              )}
            </section>
          )}

          {/* 4. Referências: URL + título + ícone do site */}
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
                      className="flex items-center gap-3 text-sm text-primary underline hover:no-underline"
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

          {/* 5. Metatags (tags) */}
          {tags.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-4">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-sm text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md"
                  >
                    {tag}
                  </span>
                ))}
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
        </div>
      </div>
    </div>
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const caseData = getCaseBySlug(slug);
  if (!caseData) return { title: "Caso não encontrado" };
  const seoTitle = caseData.sections.seo?.meta_title ?? caseData.sections.seo?.title ?? caseData.title;
  const seoDesc = caseData.sections.seo?.meta_description ?? caseData.summary;
  return {
    title: seoTitle ? `${seoTitle} | UAP Report` : `${caseData.title} | UAP Report`,
    description: seoDesc ?? undefined,
  };
}
