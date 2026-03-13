/**
 * Índice dos casos manuais (MVP).
 * Para adicionar um novo caso: crie um arquivo em data/cases/<slug>.ts
 * e importe/registre aqui e em scripts/seed-manual-case.ts
 */

import type { ManualCaseInput } from "@/types/manual-case";
import { casoMariaCintra } from "./maria-cintra";

export const manualCases: Record<string, ManualCaseInput> = {
  "maria-cintra": casoMariaCintra,
};
