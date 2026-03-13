/**
 * Forma do campo `sections` do Case.
 * Cada chave é opcional: se não existir, a seção não se aplica a esse caso.
 * Novas seções = adicionar nova chave aqui e no prompt/UI (sem migration).
 */

export interface TimelineItem {
  date: string;
  description: string;
}

export interface ExternalLink {
  title: string;
  url: string;
}

export interface CaseSections {
  /** Narrativa principal do caso */
  relato?: string;
  /** Linha do tempo de eventos */
  linha_do_tempo?: TimelineItem[];
  /** Testemunhos reunidos */
  testemunhos?: string;
  /** Descrição das evidências (fotos, vídeos, documentos) */
  evidencias?: string;
  /** Explicações céticas / teorias alternativas */
  explicacoes_ceticas?: string[];
  /** Impacto na mídia, cultura, ufologia (omitir se não houver) */
  impacto_cultural?: string;
  /** Análise objetiva */
  analise?: string;
  /** Links externos recomendados */
  links_externos?: ExternalLink[];
}

/** Chaves conhecidas para iterar na UI (ordem de exibição) */
export const SECTION_KEYS: (keyof CaseSections)[] = [
  "relato",
  "linha_do_tempo",
  "testemunhos",
  "evidencias",
  "explicacoes_ceticas",
  "impacto_cultural",
  "analise",
  "links_externos",
];

/**
 * Mínimo para o relatório ter embasamento: a IA deve sempre preencher estas seções.
 * Se não houver informação nas fontes, usar texto explícito (ex.: "Não consta nas fontes consultadas")
 * ou array vazio. A nota de confiabilidade fica no núcleo do Case.
 */
export const REQUIRED_SECTION_KEYS: (keyof CaseSections)[] = [
  "relato",
  "linha_do_tempo",
  "testemunhos",
  "evidencias",
  "explicacoes_ceticas",
  "analise",
  "links_externos",
];

/** Única seção que pode ser omitida quando não se aplica (ex.: caso sem repercussão) */
export const OPTIONAL_SECTION_KEYS: (keyof CaseSections)[] = ["impacto_cultural"];

export const SECTION_LABELS: Record<keyof CaseSections, string> = {
  relato: "Relato",
  linha_do_tempo: "Linha do tempo",
  testemunhos: "Testemunhos",
  evidencias: "Evidências",
  explicacoes_ceticas: "Explicações céticas",
  impacto_cultural: "Impacto cultural",
  analise: "Análise",
  links_externos: "Links externos",
};
