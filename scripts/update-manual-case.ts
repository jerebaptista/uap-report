/**
 * Atualiza um caso manual já existente no banco a partir do arquivo de dados.
 * Uso: npx tsx scripts/update-manual-case.ts [slug]
 * Ex.: npx tsx scripts/update-manual-case.ts maria-cintra
 * Lista de slugs: data/cases/index.ts
 */

import { updateManualCase } from "../lib/create-manual-case";
import { manualCases } from "../data/cases";

async function main() {
  const slug = process.argv[2] ?? "maria-cintra";
  const data = manualCases[slug];
  if (!data) {
    console.error("Caso não encontrado. Opções:", Object.keys(manualCases).join(", "));
    process.exit(1);
  }
  console.log("Atualizando caso:", data.name, "(slug:", slug, ")...");
  const result = await updateManualCase(slug, data);
  console.log("Caso atualizado:", { caseId: result.caseId, slug: result.slug, url: `/casos/${result.slug}` });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
