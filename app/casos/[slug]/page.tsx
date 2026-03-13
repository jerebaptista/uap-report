import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import type {
  CaseSections,
  TimelineItem,
  TimelineMediaItem,
  ExternalLink,
  YouTubeVideoItem,
  SpotifyEpisodeItem,
  MediaEmbasamentoItem,
} from "@/types/case-sections";
import { SECTION_KEYS, SECTION_LABELS, PHOTO_CATEGORY_LABELS } from "@/types/case-sections";
import {
  PHENOMENON_LABELS,
  ENVIRONMENT_LABELS,
  CREDIBILITY_LABELS,
} from "@/types/index";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

function MediaLink({ item }: { item: TimelineMediaItem }) {
  const videoId = item.type === "youtube" ? item.url.match(/(?:v=|\/embed\/)([a-zA-Z0-9_-]{11})/)?.[1] : null;
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded border bg-muted/30 px-2 py-1.5 text-sm hover:bg-muted/60 transition"
    >
      {videoId && (
        <img
          src={`https://img.youtube.com/vi/${videoId}/default.jpg`}
          alt=""
          className="h-8 w-12 rounded object-cover shrink-0"
        />
      )}
      <span className="line-clamp-1 min-w-0">{item.title ?? (item.type === "youtube" ? "Vídeo" : item.type === "spotify" ? "Podcast" : "Link")}</span>
    </a>
  );
}

/** Renderiza texto longo com parágrafos e quebras de linha */
function ProseText({ text }: { text: string }) {
  if (text == null || typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  const paragraphs = trimmed.split(/\n\n+/).filter(Boolean);
  if (paragraphs.length === 0) return null;
  return (
    <div className="prose prose-neutral dark:prose-invert max-w-none">
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const where = { slug, publishedAt: { not: null } } as const;
  const includeBase = { sources: true, documents: true, photos: true } as const;

  type CaseWithRelations = Awaited<
    ReturnType<
      typeof prisma.case.findUnique<{
        where: typeof where;
        include: typeof includeBase & { caseUfologists: { include: { ufologist: true } } };
      }>
    >
  >;

  let caseData: CaseWithRelations | null;

  try {
    caseData = await prisma.case.findUnique({
      where,
      include: {
        ...includeBase,
        caseUfologists: { include: { ufologist: true } },
      },
    }) as CaseWithRelations | null;
  } catch {
    const fallback = await prisma.case.findUnique({
      where,
      include: includeBase,
    });
    caseData = fallback
      ? { ...fallback, caseUfologists: [] }
      : null;
  }

  if (!caseData && slug) {
    const found = await prisma.case.findFirst({
      where: { slug: { contains: slug, mode: "insensitive" }, publishedAt: { not: null } },
      select: { slug: true },
    });
    if (found) redirect(`/casos/${found.slug}`);
  }

  if (!caseData) notFound();

  const sections = (caseData.sections ?? {}) as CaseSections;
  /** Lista unificada: pessoas em sections ou ufólogos do banco */
  const hasPessoasInSections = (sections.pessoas_envolvidas?.length ?? 0) > 0;
  const pessoasEnvolvidas = hasPessoasInSections
    ? sections.pessoas_envolvidas!
    : (caseData.caseUfologists?.map((cu) => ({ name: cu.ufologist.name, role: cu.role ?? "ufólogo" })) ?? []);
  const hasPessoasEnvolvidas = pessoasEnvolvidas.length > 0;
  const phenomenonLabel =
    PHENOMENON_LABELS[caseData.phenomenonType as keyof typeof PHENOMENON_LABELS] ??
    caseData.phenomenonType;
  const environmentLabel =
    ENVIRONMENT_LABELS[caseData.environmentType as keyof typeof ENVIRONMENT_LABELS] ??
    caseData.environmentType;
  const credibilityLabel =
    CREDIBILITY_LABELS[caseData.credibilityType as keyof typeof CREDIBILITY_LABELS] ??
    caseData.credibilityType;

  return (
    <main className="min-h-screen bg-muted/30">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar ao mapa
          </Link>
        </Button>

        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{caseData.year}</Badge>
              {caseData.locationName && (
                <Badge variant="outline">{caseData.locationName}</Badge>
              )}
              {caseData.credibilityScore != null && (
                <Badge className="bg-primary/90">
                  Confiabilidade: {caseData.credibilityScore.toFixed(1)}/10
                </Badge>
              )}
            </div>
            <CardTitle className="text-2xl md:text-3xl">{caseData.title}</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{phenomenonLabel}</Badge>
              <Badge variant="outline">{environmentLabel}</Badge>
              <Badge variant="outline">{credibilityLabel}</Badge>
            </div>
            {caseData.summary && (
              <p className="text-muted-foreground leading-relaxed pt-2">
                {caseData.summary}
              </p>
            )}
          </CardHeader>
        </Card>

        {SECTION_KEYS.map((key) => {
          const value = sections[key];
          const isEmpty =
            value == null ||
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === "string" && !value.trim());
          const isPessoasKey = key === "pessoas_envolvidas";
          if (isEmpty && !(isPessoasKey && hasPessoasEnvolvidas)) return null;
          return (
            <Card key={key}>
              <CardHeader>
                <CardTitle className="text-lg">{SECTION_LABELS[key]}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                {key === "relato" && typeof value === "string" && (
                  <ProseText text={value} />
                )}
                {key === "linha_do_tempo" && Array.isArray(value) && (
                  <ul className="space-y-4">
                    {(value as TimelineItem[]).map((item, i) => {
                      const date = item?.date != null ? String(item.date) : "";
                      const description = item?.description != null ? String(item.description) : "";
                      const media = Array.isArray(item?.media) ? (item.media as TimelineMediaItem[]) : [];
                      return (
                        <li key={i} className="flex flex-col gap-2">
                          <div className="flex gap-3">
                            <span className="shrink-0 font-medium text-sm text-muted-foreground min-w-[120px]">
                              {date}
                            </span>
                            <span>{description}</span>
                          </div>
                          {media.length > 0 ? (
                            <div className="flex flex-wrap gap-2 mt-1 sm:pl-[120px]">
                              {media.map((m, j) => m?.url ? (
                                <MediaLink key={j} item={{ url: m.url, type: m.type ?? "youtube", title: m.title }} />
                              ) : null)}
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {(key === "testemunhos" ||
                  key === "evidencias" ||
                  key === "impacto_cultural" ||
                  key === "analise") &&
                  typeof value === "string" && (
                    <ProseText text={value} />
                  )}
                {key === "explicacoes_ceticas" && Array.isArray(value) && (
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    {(value as string[]).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                )}
                {key === "pessoas_envolvidas" && (Array.isArray(value) || hasPessoasEnvolvidas) && (
                  <ul className="space-y-2">
                    {(Array.isArray(value) && value.length > 0 ? value : pessoasEnvolvidas).map((p, i) => {
                      const ufologist = caseData.caseUfologists?.find(
                        (cu) => cu.ufologist.name === p.name
                      )?.ufologist;
                      return (
                        <li key={i} className="flex flex-wrap items-center gap-2">
                          {ufologist ? (
                            <Link
                              href={`/ufologos/${ufologist.slug}`}
                              className="text-primary font-medium underline hover:no-underline"
                            >
                              {p.name}
                            </Link>
                          ) : (
                            <span className="font-medium">{p.name}</span>
                          )}
                          <Badge variant="secondary" className="text-xs">
                            {p.role}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {key === "midia_embasamento" && Array.isArray(value) && (
                  <ul className="space-y-3">
                    {(value as MediaEmbasamentoItem[]).map((m, i) => {
                      if (!m?.url) return null;
                      return (
                        <li key={i} className="rounded-lg border p-3">
                          <a
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary underline hover:no-underline"
                          >
                            {m.label ?? "Link"}
                            {m.title ? ` — ${m.title}` : ""}
                          </a>
                          {m.snippet && (
                            <p className="mt-1 text-sm text-muted-foreground">&quot;{m.snippet}&quot;</p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {key === "links_externos" && Array.isArray(value) && (
                  <ul className="space-y-2">
                    {(value as ExternalLink[]).map((link, i) => (
                      <li key={i}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline hover:no-underline"
                        >
                          {link.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {key === "youtube_videos" && Array.isArray(value) && (
                  <ul className="space-y-4">
                    {(value as YouTubeVideoItem[]).map((v, i) => {
                      if (!v?.url) return null;
                      const videoId = String(v.url).match(/(?:v=|\/embed\/)([a-zA-Z0-9_-]{11})/)?.[1];
                      return (
                        <li key={i}>
                          <a
                            href={v.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex gap-4 rounded-lg border p-3 hover:bg-muted/50 transition block"
                          >
                            {videoId && (
                              <img
                                src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
                                alt=""
                                className="w-40 h-24 shrink-0 rounded object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-medium line-clamp-2">{v.title ?? "Vídeo"}</p>
                              <p className="text-sm text-muted-foreground">
                                {v.channelTitle ?? ""}
                                {v.viewCount != null && !Number.isNaN(Number(v.viewCount)) && ` · ${Number(v.viewCount).toLocaleString("pt-BR")} views`}
                                {v.duration && ` · ${v.duration}`}
                              </p>
                            </div>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {key === "spotify_podcasts" && Array.isArray(value) && (
                  <ul className="space-y-3">
                    {(value as SpotifyEpisodeItem[]).map((p, i) => (
                      <li key={i}>
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex flex-col gap-0.5 rounded-lg border p-3 hover:bg-muted/50 transition block"
                        >
                          <span className="font-medium">{p.title}</span>
                          <span className="text-sm text-muted-foreground">
                            {p.showName} · {p.durationFormatted} · {p.releaseDate}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}

        {caseData.photos.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Imagens</CardTitle>
              <p className="text-sm text-muted-foreground">
                Fotos de testemunhas, envolvidos, evidências e referências do caso.
              </p>
            </CardHeader>
            <CardContent className="pt-0">
              {(() => {
                const byCategory = caseData.photos.reduce(
                  (acc, p) => {
                    const cat = p.category || "outro";
                    if (!acc[cat]) acc[cat] = [];
                    acc[cat].push(p);
                    return acc;
                  },
                  {} as Record<string, typeof caseData.photos>
                );
                const order = ["testemunha", "ufologo", "militar", "jornalista", "evidencia", "documento", "outro"];
                const categories = [...new Set(order.filter((c) => byCategory[c]?.length).concat(Object.keys(byCategory).filter((c) => !order.includes(c))))];
                return (
                  <div className="space-y-6">
                    {categories.map((cat) => (
                      <div key={cat}>
                        <h4 className="mb-2 text-sm font-medium text-muted-foreground">
                          {PHOTO_CATEGORY_LABELS[cat] ?? cat}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {(byCategory[cat] ?? [])
                            .sort((a, b) => a.order - b.order)
                            .map((photo) => (
                              <a
                                key={photo.id}
                                href={photo.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block rounded-lg overflow-hidden border bg-muted/50 hover:opacity-90 transition"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={photo.url}
                                  alt={photo.alt ?? photo.caption ?? photo.label ?? "Imagem do caso"}
                                  className="w-full h-48 object-cover"
                                />
                                <p className="p-2 text-sm text-muted-foreground">
                                  {photo.label ?? photo.caption ?? photo.alt ?? "—"}
                                </p>
                              </a>
                            ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        )}

        {caseData.sources.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fontes</CardTitle>
              <p className="text-sm text-muted-foreground">
                Referências utilizadas neste relatório.
              </p>
            </CardHeader>
            <CardContent className="pt-0">
              <Separator className="mb-4" />
              <ul className="space-y-2">
                {caseData.sources.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary underline hover:no-underline break-all"
                    >
                      {s.title || s.url}
                    </a>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const caseData = await prisma.case.findUnique({
    where: { slug, publishedAt: { not: null } },
    select: { title: true, summary: true },
  });
  if (!caseData) return { title: "Caso não encontrado" };
  return {
    title: `${caseData.title} | UAP Report`,
    description: caseData.summary ?? undefined,
  };
}
