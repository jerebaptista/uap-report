import type { Locale } from "@/i18n/config";

import { ptBR, type Dictionary } from "./pt-BR";
import { ptPT } from "./pt-PT";

export type { Dictionary };

export const dictionaries: Record<Locale, Dictionary> = {
  "pt-BR": ptBR,
  "pt-PT": ptPT,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
