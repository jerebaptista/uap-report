import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import type { CaseSections, TimelineItem, ExternalLink } from "@/types/case-sections";
import { SECTION_KEYS, SECTION_LABELS } from "@/types/case-sections";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const caseData = await prisma.case.findUnique({
    where: { slug, publishedAt: { not: null } },
    include: { sources: true, documents: true, photos: true },
  });

  if (!caseData) notFound();

  const sections = (caseData.sections ?? {}) as CaseSections;

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
      <article>
        <h1 className="text-3xl font-bold">{caseData.title}</h1>
        <p className="text-muted-foreground mt-1">
          {caseData.locationName} · {caseData.year}
          {caseData.credibilityScore != null && (
            <> · Nota: {caseData.credibilityScore.toFixed(1)}/10</>
          )}
        </p>
        {caseData.summary && (
          <p className="mt-4 text-lg text-muted-foreground">{caseData.summary}</p>
        )}

        {SECTION_KEYS.map((key) => {
          const value = sections[key];
          if (value == null || (Array.isArray(value) && value.length === 0))
            return null;
          return (
            <section key={key} className="mt-8">
              <h2 className="text-xl font-semibold mb-2">{SECTION_LABELS[key]}</h2>
              {key === "relato" && typeof value === "string" && (
                <div className="prose prose-neutral dark:prose-invert">
                  {value}
                </div>
              )}
              {key === "linha_do_tempo" && Array.isArray(value) && (
                <ul className="space-y-2 list-disc list-inside">
                  {(value as TimelineItem[]).map((item, i) => (
                    <li key={i}>
                      <strong>{item.date}</strong> — {item.description}
                    </li>
                  ))}
                </ul>
              )}
              {(key === "testemunhos" ||
                key === "evidencias" ||
                key === "impacto_cultural" ||
                key === "analise") &&
                typeof value === "string" && (
                  <div className="prose prose-neutral dark:prose-invert">
                    {value}
                  </div>
                )}
              {key === "explicacoes_ceticas" && Array.isArray(value) && (
                <ul className="list-disc list-inside space-y-1">
                  {(value as string[]).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
              {key === "links_externos" && Array.isArray(value) && (
                <ul className="space-y-1">
                  {(value as ExternalLink[]).map((link, i) => (
                    <li key={i}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline"
                      >
                        {link.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        {caseData.sources.length > 0 && (
          <section className="mt-10 pt-6 border-t">
            <h2 className="text-xl font-semibold mb-2">Fontes</h2>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {caseData.sources.map((s) => (
                <li key={s.id}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {s.title || s.url}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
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
