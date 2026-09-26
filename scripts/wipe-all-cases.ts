/**
 * Remove TODOS os casos e envolvidos da base (cascade nos filhos de Case).
 *
 * Uso: npm run wipe:cases
 */

import "dotenv/config";
import { prisma } from "../lib/db";

async function main() {
  const caseCount = await prisma.case.count();
  const envolvidoCount = await prisma.envolvido.count();

  if (caseCount === 0 && envolvidoCount === 0) {
    console.log("Banco já vazio: 0 cases, 0 envolvidos.");
    return;
  }

  console.log(`Removendo ${caseCount} caso(s) e ${envolvidoCount} envolvido(s)...`);

  const cases = await prisma.case.deleteMany({});
  const envolvidos = await prisma.envolvido.deleteMany({});

  console.log(`Pronto. Cases removidos: ${cases.count}. Envolvidos removidos: ${envolvidos.count}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
