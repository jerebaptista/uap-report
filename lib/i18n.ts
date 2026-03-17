/**
 * i18n: translation lookup and tag label helpers.
 *
 * - Keys are in English (dot notation). To add a new language: create
 *   locales/<locale>.ts with the same keys and register in getMessages().
 * - For now only Portuguese is loaded; switch locale when implementing i18n.
 */
import type { Messages } from "@/locales/messages";
import { pt } from "@/locales/pt";

export type Locale = "pt" | "en";

const DEFAULT_LOCALE: Locale = "pt";

function getMessages(locale: Locale): Messages {
  switch (locale) {
    case "pt":
      return pt;
    case "en":
      // Future: return en;
      return pt;
    default:
      return pt;
  }
}

const messages = getMessages(DEFAULT_LOCALE);

/** Returns the translated string for key, or the key itself if missing. */
export function t(key: string): string {
  return messages[key] ?? key;
}

/** Current locale (for future use: user preference, Accept-Language, etc.). */
export function getLocale(): Locale {
  return DEFAULT_LOCALE;
}

// --- Tag label getters (used by stats, case page, filters)

export function getPhenomenonLabel(tag: string): string {
  return t(`phenomenon.${tag}`);
}

export function getEnvironmentLabel(tag: string): string {
  return t(`environment.${tag}`);
}

export function getObjectTipoLabel(tag: string): string {
  return t(`object.tipo.${tag}`);
}

export function getObjectFormatoLabel(tag: string): string {
  return t(`object.formato.${tag}`);
}

export function getObjectTamanhoLabel(tag: string): string {
  return t(`object.tamanho.${tag}`);
}

export function getObjectMaterialLabel(tag: string): string {
  return t(`object.material.${tag}`);
}

export function getObjectDetalhesLabel(tag: string): string {
  return t(`object.detalhes.${tag}`);
}

export function getEntityRacaLabel(tag: string): string {
  return t(`entity.raca.${tag}`);
}

export function getEntityAparenciaLabel(tag: string): string {
  return t(`entity.aparencia.${tag}`);
}

export function getEntityAlturaLabel(tag: string): string {
  return t(`entity.altura.${tag}`);
}

export function getEntityComunicacaoLabel(tag: string): string {
  return t(`entity.comunicacao.${tag}`);
}

export function getEntityComportamentoLabel(tag: string): string {
  return t(`entity.comportamento.${tag}`);
}

export function getEntityClothingLabel(tag: string): string {
  return t(`entity.clothing.${tag}`);
}

export function getHynekLabel(level: string): string {
  return t(`hynek.${level}`);
}

export function getWitnessSexLabel(tag: string): string {
  return t(`witness.sex.${tag}`);
}

export function getWitnessFaixaLabel(tag: string): string {
  return t(`witness.faixa.${tag}`);
}

export function getWitnessOccupationLabel(tag: string): string {
  return t(`witness.occupation.${tag}`);
}

/** Suffix for deceased victim (e.g. " (óbito)"). */
export function getInvolvedDeceasedSuffix(): string {
  return t("ui.involved.deceasedSuffix");
}
