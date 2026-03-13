/**
 * Salva no banco um relatório gerado por IA (Case + Sources).
 * Núcleo fixo em colunas; seções opcionais em sections (JSON).
 */

import { prisma } from "./db";
import type { CaseReportFromAI } from "@/types/case-report";
import type { CaseSections } from "@/types/case-sections";
import type { PhenomenonType, EnvironmentType, CredibilityType } from "@prisma/client";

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

/** Monta o objeto sections: mínimo obrigatório + impacto_cultural só se preenchido. */
function reportToSections(report: CaseReportFromAI): CaseSections {
  const s: CaseSections = {
    relato: report.relato?.trim() || report.resumo?.trim() || "",
    linha_do_tempo: report.linhaDoTempo ?? [],
    testemunhos: report.testemunhos?.trim() ?? "",
    evidencias: report.evidencias?.trim() ?? "",
    explicacoes_ceticas: report.explicacoesCeticas ?? [],
    analise: report.analise?.trim() ?? "",
    links_externos: report.linksExternos ?? [],
  };
  if (report.impactoCultural?.trim()) s.impacto_cultural = report.impactoCultural.trim();
  return s;
}

export interface SaveCaseReportResult {
  caseId: string;
  slug: string;
}

/**
 * Cria um Case e os Sources a partir do relatório gerado por IA.
 */
export async function saveCaseReport(
  report: CaseReportFromAI
): Promise<SaveCaseReportResult> {
  const baseSlug = slugify(report.titulo);
  let slug = baseSlug;
  let counter = 0;
  while (await prisma.case.findUnique({ where: { slug } })) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }

  const date = parseDate(report.data);
  const year = parseYear(report.data);
  const sections = reportToSections(report);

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
    },
    include: { sources: true },
  });

  return { caseId: created.id, slug: created.slug };
}
