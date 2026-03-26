/**
 * Cria um caso no banco a partir de dados manuais (MVP sem IA/Tavily).
 */

import { prisma } from "./db";
import type { ManualCaseInput } from "@/types/manual-case";
import type { CaseSections, MediaEmbasamentoItem } from "@/types/case-sections";
import { Prisma, type HynekScale } from "@prisma/client";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseYear(dateStr: string): number {
  const match = dateStr.match(/\d{4}/);
  return match ? parseInt(match[0], 10) : new Date().getFullYear();
}

function parseDate(dateStr: string): Date {
  const iso = dateStr.match(/^\d{4}-\d{2}-\d{2}$/);
  if (iso) return new Date(iso[0] + "T12:00:00Z");
  const ym = dateStr.match(/^\d{4}-\d{2}$/);
  if (ym) return new Date(ym[0] + "-15T12:00:00Z");
  const year = parseYear(dateStr);
  return new Date(year, 0, 1);
}

function datePrecision(dateStr: string): "exact" | "month" | "year" {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "exact";
  if (/^\d{4}-\d{2}$/.test(dateStr)) return "month";
  return "year";
}

async function upsertUfologist(name: string): Promise<string> {
  const slug = slugify(name);
  const existing = await prisma.envolvido.findUnique({ where: { slug } });
  if (existing) return existing.id;
  const created = await prisma.envolvido.create({
    data: { name: name.trim(), slug, occupation: "ufologo" },
  });
  return created.id;
}

export interface CreateManualCaseResult {
  caseId: string;
  slug: string;
}

export async function createManualCase(input: ManualCaseInput): Promise<CreateManualCaseResult> {
  const baseSlug = input.seo.slug?.trim() ? slugify(input.seo.slug) : slugify(input.name);
  let slug = baseSlug;
  let counter = 0;
  while (await prisma["case"].findUnique({ where: { slug } })) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  const date = parseDate(input.date);
  const year = parseYear(input.date);
  const sections = buildSectionsFromInput(input);

  const hynekMap: Record<string, HynekScale> = {
    NL: "NL", DD: "DD", RV: "RV",
    CE_I: "CE_I", CE_II: "CE_II", CE_III: "CE_III",
    CE_III_A: "CE_III_A", CE_III_B: "CE_III_B", CE_III_C: "CE_III_C",
    CE_III_D: "CE_III_D", CE_III_E: "CE_III_E", CE_III_F: "CE_III_F",
    CE_IV: "CE_IV", CE_V: "CE_V",
  };

  const envolvidoIds: { envolvidoId: string }[] = [];
  for (const name of input.ufologists ?? []) {
    if (name?.trim()) {
      const id = await upsertUfologist(name.trim());
      envolvidoIds.push({ envolvidoId: id });
    }
  }

  const created = await prisma["case"].create({
    data: {
      slug,
      title: input.name,
      latitude: input.latitude,
      longitude: input.longitude,
      locationName: input.locationName,
      address: input.address ? { city: input.address.city, state: input.address.state } : Prisma.DbNull,
      heroImageUrl: input.heroImageUrl ?? null,
      photosFolder: input.photosFolder ?? null,
      country: "BR",
      date,
      year,
      month: input.month ?? null,
      day: input.day ?? null,
      timeOfDay: input.timeOfDay ?? null,
      datePrecision: datePrecision(input.date),
      hynekScale: input.hynekScale ? hynekMap[input.hynekScale] ?? null : null,
      phenomenonTags: input.phenomenonTags ?? [],
      environmentTags: input.environmentTags ?? [],
      object: input.object ? (input.object as object) : Prisma.DbNull,
      entity: input.entity ? (input.entity as object) : Prisma.DbNull,
      credibilityScore: null,
      sections: sections as object,
      sources: {
        create: (input.sources ?? [])
          .filter((s) => s?.url?.trim())
          .map((s) => ({
            url: s.url.trim(),
            title: (s.title ?? s.url).trim(),
          })),
      },
      relatoPhotos:
        input.media?.photos?.length
          ? {
              create: input.media.photos.map((p, i) => ({
                src: p.url,
                caption: p.caption ?? p.alt ?? undefined,
                order: i,
              })),
            }
          : undefined,
      beings:
        input.beings?.length
          ? {
              create: input.beings.map((b, i) => ({
                order: i,
                height: b.height ?? null,
                appearance: b.appearance ?? null,
                race: b.race ?? null,
                behavior: b.behavior ?? null,
                communication: b.communication ?? null,
              })),
            }
          : undefined,
      caseEnvolvidos:
        envolvidoIds.length > 0
          ? { create: envolvidoIds.map(({ envolvidoId }) => ({ envolvidoId, role: "ufologo" })) }
          : undefined,
    },
  });

  return { caseId: created.id, slug: created.slug };
}

/** Monta sections a partir do input (compartilhado entre create e update). */
function buildSectionsFromInput(input: ManualCaseInput): CaseSections {
  const sections: CaseSections = {
    relato: input.description,
    seo: {
      title: input.seo.title,
      meta_description: input.seo.meta_description,
      meta_title: input.seo.meta_title ?? input.seo.meta_description,
      metaTags: input.seo.metaTags ?? [],
    },
    links_externos: (input.sources ?? []).map((s) => ({
      title: s.title ?? s.url,
      url: s.url,
    })),
  };
  if (input.relatoImages?.length) {
    (sections as Record<string, unknown>).relatoImages = input.relatoImages;
  }
  if (input.media?.links?.length) {
    const youtube = input.media.links.filter((l) => l.type === "youtube").map((l) => ({
      url: l.url,
      title: l.title ?? "Vídeo",
      channelTitle: "",
      viewCount: 0,
      publishedAt: "",
      duration: "",
    }));
    const spotify = input.media.links.filter((l) => l.type === "spotify").map((l) => ({
      url: l.url,
      title: l.title ?? "Podcast",
      showName: "",
      durationFormatted: "",
      releaseDate: "",
    }));
    const midia = input.media.links.map((l) => ({
      label: l.title ?? (l.type === "youtube" ? "Vídeo" : l.type === "spotify" ? "Podcast" : "Link"),
      url: l.url,
      type: (l.type === "link" ? "photo" : l.type) as "youtube" | "spotify" | "photo",
      title: l.title,
    })) as MediaEmbasamentoItem[];
    if (youtube.length) (sections as Record<string, unknown>).youtube_videos = youtube;
    if (spotify.length) (sections as Record<string, unknown>).spotify_podcasts = spotify;
    if (midia.length) sections.midia_embasamento = midia;
  }
  return sections;
}

export interface UpdateManualCaseResult {
  caseId: string;
  slug: string;
}

/**
 * Atualiza um caso existente a partir dos dados manuais (mesmo slug).
 * Substitui sources, photos e caseUfologists pelos do input.
 */
export async function updateManualCase(
  slug: string,
  input: ManualCaseInput
): Promise<UpdateManualCaseResult> {
  const existing = await prisma["case"].findUnique({
    where: { slug },
    include: { sources: true, relatoPhotos: true },
  });
  if (!existing) throw new Error(`Caso não encontrado: ${slug}`);

  const date = parseDate(input.date);
  const year = parseYear(input.date);
  const hynekMap: Record<string, HynekScale> = {
    NL: "NL", DD: "DD", RV: "RV",
    CE_I: "CE_I", CE_II: "CE_II", CE_III: "CE_III",
    CE_III_A: "CE_III_A", CE_III_B: "CE_III_B", CE_III_C: "CE_III_C",
    CE_III_D: "CE_III_D", CE_III_E: "CE_III_E", CE_III_F: "CE_III_F",
    CE_IV: "CE_IV", CE_V: "CE_V",
  };
  const sections = buildSectionsFromInput(input);

  const envolvidoIds: { envolvidoId: string }[] = [];
  for (const name of input.ufologists ?? []) {
    if (name?.trim()) {
      const id = await upsertUfologist(name.trim());
      envolvidoIds.push({ envolvidoId: id });
    }
  }

  await prisma.$transaction([
    prisma.caseSource.deleteMany({ where: { caseId: existing.id } }),
    prisma.caseRelatoPhoto.deleteMany({ where: { caseId: existing.id } }),
    prisma.caseBeing.deleteMany({ where: { caseId: existing.id } }),
    prisma.caseEnvolvido.deleteMany({ where: { caseId: existing.id } }),
    prisma["case"].update({
      where: { id: existing.id },
      data: {
        title: input.name,
        latitude: input.latitude,
        longitude: input.longitude,
        locationName: input.locationName,
        address: input.address ? { city: input.address.city, state: input.address.state } : Prisma.DbNull,
        heroImageUrl: input.heroImageUrl ?? null,
        photosFolder: input.photosFolder ?? null,
        date,
        year,
        month: input.month ?? null,
        day: input.day ?? null,
        timeOfDay: input.timeOfDay ?? null,
        datePrecision: datePrecision(input.date),
        hynekScale: input.hynekScale ? hynekMap[input.hynekScale] ?? null : null,
        phenomenonTags: input.phenomenonTags ?? [],
        environmentTags: input.environmentTags ?? [],
        object: input.object ? (input.object as object) : Prisma.DbNull,
        entity: input.entity ? (input.entity as object) : Prisma.DbNull,
        sections: sections as object,
        sources: {
          create: (input.sources ?? [])
            .filter((s) => s?.url?.trim())
            .map((s) => ({
              url: s.url.trim(),
              title: (s.title ?? s.url).trim(),
            })),
        },
        relatoPhotos:
          input.media?.photos?.length
            ? {
                create: input.media.photos.map((p, i) => ({
                  src: p.url,
                  caption: p.caption ?? p.alt ?? undefined,
                  order: i,
                })),
              }
            : undefined,
        beings:
          input.beings?.length
            ? {
                create: input.beings.map((b, i) => ({
                  order: i,
                  height: b.height ?? null,
                  appearance: b.appearance ?? null,
                  race: b.race ?? null,
                  behavior: b.behavior ?? null,
                  communication: b.communication ?? null,
                })),
              }
            : undefined,
        caseEnvolvidos:
          envolvidoIds.length > 0
            ? { create: envolvidoIds.map(({ envolvidoId }) => ({ envolvidoId, role: "ufologo" })) }
            : undefined,
      },
    }),
  ]);

  return { caseId: existing.id, slug: existing.slug };
}
