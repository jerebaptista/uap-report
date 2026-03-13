/**
 * Remove o(s) caso(s) Varginha existente(s) e regera o relatório com a nova estrutura
 * (ufólogos, imagens categorizadas, mídia na timeline, mídia que embasa).
 * Uso: npx tsx scripts/regenerate-varginha.ts
 */

import { prisma } from "../lib/db";
import { generateCaseReport } from "../lib/generate-case-report";
import { saveCaseReport } from "../lib/case-service";

async function main() {
  const slugPattern = "varginha";
  const deleted = await prisma.case.deleteMany({
    where: {
      slug: { contains: slugPattern, mode: "insensitive" },
    },
  });
  console.log("Casos removidos:", deleted.count);

  console.log("Gerando novo relatório (Caso Varginha, maxReferencias)...");
  const { report, images, youtubeVideos, spotifyPodcasts } = await generateCaseReport({
    nomeCaso: "Caso Varginha",
    data: "1996-01-20",
    local: "Varginha, MG",
    maxReferencias: true,
    relatorioCompleto: false, // true excede limite de tokens com imagens+vídeos+conteúdo bruto
  });

  const { caseId, slug } = await saveCaseReport(report, {
    images,
    youtubeVideos,
    spotifyPodcasts,
  });

  console.log("Caso criado:", { caseId, slug, url: `/casos/${slug}` });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
