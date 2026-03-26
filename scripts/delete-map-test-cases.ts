/**
 * Remove da base os casos de teste do mapa/heatmap (seed-map-test-cases.ts).
 * Critério: slug começa com "test-map-" OU título começa com "[TEST MAP]".
 *
 * Uso: npx tsx scripts/delete-map-test-cases.ts
 */

import { prisma } from "../lib/db";

async function main() {
  const bySlug = await prisma.case.findMany({
    where: { slug: { startsWith: "test-map-" } },
    select: { id: true, slug: true, title: true },
  });
  const byTitle = await prisma.case.findMany({
    where: { title: { startsWith: "[TEST MAP]" } },
    select: { id: true, slug: true, title: true },
  });
  const seen = new Set<string>();
  const rows = [...bySlug, ...byTitle].filter((r) => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });

  if (rows.length === 0) {
    console.log("Nenhum caso de teste (test-map- / [TEST MAP]) encontrado.");
    return;
  }

  const result = await prisma.case.deleteMany({
    where: {
      OR: [{ slug: { startsWith: "test-map-" } }, { title: { startsWith: "[TEST MAP]" } }],
    },
  });

  for (const r of rows) {
    const t = r.title.length > 70 ? `${r.title.slice(0, 70)}…` : r.title;
    console.log(`- removido: ${r.slug} (${t})`);
  }
  console.log(`Pronto. ${result.count} caso(s) removido(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
