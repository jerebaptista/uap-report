/**
 * Cria um caso manual no banco (MVP).
 * Uso: npx tsx scripts/seed-manual-case.ts [slug]
 * Ex.: npx tsx scripts/seed-manual-case.ts maria-cintra
 * Lista de slugs: data/casos (manualCasesForDb). Ex.: maria-cintra, caso-maria-cintra
 */

import { createManualCase } from "../lib/create-manual-case";
import { manualCasesForDb } from "../data/casos";

async function main() {
  const which = process.argv[2] ?? "maria-cintra";
  const data = manualCasesForDb[which];
  if (!data) {
    console.error("Caso não encontrado. Opções:", Object.keys(manualCasesForDb).join(", "));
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
