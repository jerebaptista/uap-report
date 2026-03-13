/**
 * Cria um caso manual no banco (MVP).
 * Uso: npx tsx scripts/seed-manual-case.ts [slug]
 * Ex.: npx tsx scripts/seed-manual-case.ts maria-cintra
 * Lista de slugs: data/cases/index.ts
 */

import { createManualCase } from "../lib/create-manual-case";
import { manualCases } from "../data/cases";

async function main() {
  const which = process.argv[2] ?? "maria-cintra";
  const data = manualCases[which];
  if (!data) {
    console.error("Caso não encontrado. Opções:", Object.keys(manualCases).join(", "));
    process.exit(1);
  }
  console.log("Criando caso:", data.name, "...");
  const { caseId, slug } = await createManualCase(data);
  console.log("Caso criado:", { caseId, slug, url: `/casos/${slug}` });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
