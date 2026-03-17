/**
 * Atualiza um caso manual já existente no banco a partir do arquivo de dados.
 * Uso: npx tsx scripts/update-manual-case.ts [slug]
 * Ex.: npx tsx scripts/update-manual-case.ts maria-cintra
 * Lista de slugs: data/casos (manualCasesForDb). Ex.: maria-cintra, caso-maria-cintra
 */

import { updateManualCase } from "../lib/create-manual-case";
import { manualCasesForDb } from "../data/casos";

async function main() {
  const key = process.argv[2] ?? "maria-cintra";
  const data = manualCasesForDb[key];
  if (!data) {
    console.error("Caso não encontrado. Opções:", Object.keys(manualCasesForDb).join(", "));
    process.exit(1);
  }
  const dbSlug = data.seo?.slug?.trim() || key;
  console.log("Atualizando caso:", data.name, "(slug no banco:", dbSlug, ")...");
  const result = await updateManualCase(dbSlug, data);
  console.log("Caso atualizado:", { caseId: result.caseId, slug: result.slug, url: `/casos/${result.slug}` });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
