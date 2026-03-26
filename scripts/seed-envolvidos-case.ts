/**
 * Cria ou atualiza Envolvido(s) no banco e vincula ao caso via CaseEnvolvido.
 * Uso: npx tsx scripts/seed-envolvidos-case.ts [caseSlug]
 * Ex.: npx tsx scripts/seed-envolvidos-case.ts caso-maria-cintra
 * Para o caso Maria Cintra: cria Envolvido "Maria José Cintra" e CaseEnvolvido (testemunha).
 */

import { prisma } from "../lib/db";
import { getCaseBySlug } from "../data/casos";
import { getEnvolvidoBySlug } from "../data/envolvidos";

async function main() {
  const caseSlug = process.argv[2] ?? "caso-maria-cintra";
  const caseData = getCaseBySlug(caseSlug);
  if (!caseData) {
    console.error("Caso não encontrado:", caseSlug);
    process.exit(1);
  }

  const refs = (caseData.sections?.envolvidos as Array<{ slug: string; role?: string; deceased?: boolean }>) ?? [];
  if (!refs.length) {
    console.log("Nenhum envolvido referenciado neste caso.");
    process.exit(0);
  }

  const slugForDb = caseData.slug;
  const dbCase = await prisma.case.findUnique({ where: { slug: slugForDb } });
  if (!dbCase) {
    console.error("Caso não encontrado no banco (slug:", slugForDb, "). Rode antes: npx tsx scripts/update-manual-case.ts maria-cintra");
    process.exit(1);
  }

  for (const ref of refs) {
    const envData = getEnvolvidoBySlug(ref.slug);
    if (!envData) {
      console.warn("Envolvido não encontrado em data/envolvidos:", ref.slug);
      continue;
    }

    const sex = envData.sex != null ? String(envData.sex) : null;
    const age = envData.age != null && !Number.isNaN(Number(envData.age)) ? Number(envData.age) : null;

    const envolvido = await prisma.envolvido.upsert({
      where: { slug: ref.slug },
      create: {
        slug: ref.slug,
        name: envData.name,
        occupation: envData.occupation,
        imageUrl: envData.imageUrl ?? undefined,
        description: envData.description ?? undefined,
        sex,
        age,
        fontes: (envData.fontes as object) ?? undefined,
      },
      update: {
        name: envData.name,
        occupation: envData.occupation,
        imageUrl: envData.imageUrl ?? undefined,
        description: envData.description ?? undefined,
        sex,
        age,
        fontes: (envData.fontes as object) ?? undefined,
      },
    });

    const updated = await prisma.envolvido.findUnique({
      where: { id: envolvido.id },
      select: { sex: true, age: true, name: true },
    });
    console.log("Envolvido no banco:", updated?.name, "| sex:", updated?.sex, "| age:", updated?.age);

    const role = ref.role ?? "testemunha";
    const obito = role === "obito" ? false : ref.deceased === true;

    await prisma.caseEnvolvido.upsert({
      where: {
        caseId_envolvidoId: { caseId: dbCase.id, envolvidoId: envolvido.id },
      },
      create: {
        caseId: dbCase.id,
        envolvidoId: envolvido.id,
        role,
        obito,
      },
      update: {
        role,
        obito,
      },
    });

    console.log("Vinculado:", envData.name, "→ caso", caseSlug, "(" + role + ")");
  }

  console.log("Pronto.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
