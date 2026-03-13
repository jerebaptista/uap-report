/**
 * Salva no banco um relatório gerado por IA (Case + Sources + Photos).
 * Núcleo fixo em colunas; seções opcionais em sections (JSON).
 */

import { prisma } from "./db";
import type { CaseReportFromAI } from "@/types/case-report";
import type {
  CaseSections,
  TimelineItem,
  YouTubeVideoItem,
  SpotifyEpisodeItem,
  MediaEmbasamentoItem,
} from "@/types/case-sections";
import type { PhenomenonType, EnvironmentType, CredibilityType } from "@prisma/client";

export interface SaveCaseReportImages {
  url: string;
  description?: string;
  category?: string;
  label?: string;
}

export type SaveCaseReportOptions = {
  images?: SaveCaseReportImages[];
  youtubeVideos?: YouTubeVideoItem[];
  spotifyPodcasts?: SpotifyEpisodeItem[];
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseYear(data: string): number {
  const match = data.match(/\d{4}/);
  return match ? parseInt(match[0], 10) : new Date().getFullYear();
}

function parseDate(data: string): Date {
  const iso = data.match(/^\d{4}-\d{2}-\d{2}$/);
  if (iso) return new Date(iso[0]);
  const year = parseYear(data);
  return new Date(year, 0, 1);
}

/** Monta o objeto sections: mínimo obrigatório + opcionais (impacto, youtube, spotify, mídia, pessoas). */
function reportToSections(
  report: CaseReportFromAI,
  options: SaveCaseReportOptions = {}
): CaseSections {
  const linhaDoTempo: TimelineItem[] = (report.linhaDoTempo ?? []).map((item) => ({
    date: item.date,
    description: item.description,
    ...(item.media?.length ? { media: item.media } : {}),
  }));
  const s: CaseSections = {
    relato: report.relato?.trim() || report.resumo?.trim() || "",
    linha_do_tempo: linhaDoTempo,
    testemunhos: report.testemunhos?.trim() ?? "",
    evidencias: report.evidencias?.trim() ?? "",
    explicacoes_ceticas: report.explicacoesCeticas ?? [],
    analise: report.analise?.trim() ?? "",
    links_externos: report.linksExternos ?? [],
  };
  if (report.impactoCultural?.trim()) s.impacto_cultural = report.impactoCultural.trim();
  if (report.involvedPeople?.length) {
    s.pessoas_envolvidas = report.involvedPeople.map((p) => ({ name: p.name, role: p.role }));
  }
  if (report.midiaEmbasamento?.length) {
    s.midia_embasamento = report.midiaEmbasamento as MediaEmbasamentoItem[];
  }
  if (options.youtubeVideos?.length) s.youtube_videos = options.youtubeVideos;
  if (options.spotifyPodcasts?.length) s.spotify_podcasts = options.spotifyPodcasts;
  return s;
}

export interface SaveCaseReportResult {
  caseId: string;
  slug: string;
}

/** Cria ou encontra Ufologist pelo nome; retorna id. */
async function upsertUfologist(name: string): Promise<string> {
  const slug = slugify(name);
  const existing = await prisma.ufologist.findUnique({ where: { slug } });
  if (existing) return existing.id;
  const created = await prisma.ufologist.create({
    data: { name: name.trim(), slug },
  });
  return created.id;
}

/**
 * Cria um Case, Sources, Photos, CaseUfologists e sections a partir do relatório gerado por IA.
 */
export async function saveCaseReport(
  report: CaseReportFromAI,
  options: SaveCaseReportOptions = {}
): Promise<SaveCaseReportResult> {
  const rawImages = options.images ?? [];
  const categorizadas = new Map(
    (report.imagensCategorizadas ?? []).map((c) => [c.url, { category: c.category, label: c.label }])
  );
  const images: SaveCaseReportImages[] = rawImages.map((img) => {
    const cat = categorizadas.get(img.url);
    return {
      url: img.url,
      description: img.description,
      category: cat?.category ?? undefined,
      label: cat?.label ?? undefined,
    };
  });

  const baseSlug = slugify(report.titulo);
  let slug = baseSlug;
  let counter = 0;
  while (await prisma.case.findUnique({ where: { slug } })) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  const date = parseDate(report.data);
  const year = parseYear(report.data);
  const sections = reportToSections(report, options);

  const ufologistIds: { ufologistId: string }[] = [];
  for (const p of report.involvedPeople ?? []) {
    if (p.role?.toLowerCase() === "ufólogo" || p.role?.toLowerCase() === "ufologo") {
      const id = await upsertUfologist(p.name);
      ufologistIds.push({ ufologistId: id });
    }
  }

  const created = await prisma.case.create({
    data: {
      slug,
      title: report.titulo,
      summary: report.resumo,
      latitude: report.latitude,
      longitude: report.longitude,
      locationName: report.local,
      country: "BR",
      date,
      year,
      datePrecision: report.data.includes("-") ? "exact" : "year",
      phenomenonType: report.phenomenonType as PhenomenonType,
      environmentType: report.environmentType as EnvironmentType,
      credibilityType: report.credibilityType as CredibilityType,
      credibilityScore: report.notaConfiabilidade,
      sections: Object.keys(sections).length > 0 ? (sections as object) : undefined,
      tags: [],
      publishedAt: new Date(),
      sources: {
        create: report.fontes.map((f) => ({
          url: f.url,
          title: f.title,
        })),
      },
      photos: images.length
        ? {
            create: images.map((img, order) => ({
              url: img.url,
              alt: img.description ?? img.label ?? undefined,
              caption: img.description ?? img.label ?? undefined,
              category: img.category ?? undefined,
              label: img.label ?? undefined,
              order,
            })),
          }
        : undefined,
      caseUfologists:
        ufologistIds.length > 0
          ? { create: ufologistIds.map(({ ufologistId }) => ({ ufologistId, role: "ufólogo" })) }
          : undefined,
    },
    include: { sources: true, photos: true, caseUfologists: true },
  });

  return { caseId: created.id, slug: created.slug };
}
