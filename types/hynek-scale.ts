/**
 * Escala Hynek — fonte única para título, label, descrição e classe.
 * Usado no dialog "Sobre", no tooltip do gráfico e em labels da aplicação.
 */

export type HynekScaleType =
  | "NL"
  | "DD"
  | "RV"
  | "CE_I"
  | "CE_II"
  | "CE_III"
  | "CE_III_A"
  | "CE_III_B"
  | "CE_III_C"
  | "CE_III_D"
  | "CE_III_E"
  | "CE_III_F"
  | "CE_IV"
  | "CE_V";

export interface HynekScaleItem {
  /** Chave interna (NL, CE_III_B, etc.) */
  level: HynekScaleType;
  /** Título completo para exibição (ex.: "Luzes Noturnas (NL)") */
  title: string;
  /** Label curto para gráfico/filtros (ex.: "NL", "CE-III B") */
  label: string;
  /** Descrição da escala */
  description: string;
  /** Descrição da subclasse (apenas CE-III A a F) */
  classDescription?: string;
  /** Título longo para badge/filtro (ex.: "CE-III Classe B – Encontro Imediato de Terceiro Grau") */
  badgeLabel: string;
}

/** Todas as escalas Hynek com título, label, descrição e classe quando houver. */
export const HYNEK_SCALE_ITEMS: HynekScaleItem[] = [
  // Classificações iniciais (avistamentos à distância)
  {
    level: "NL",
    title: "Luzes Noturnas (NL)",
    label: "NL",
    badgeLabel: "Luzes Noturnas (NL)",
    description:
      "Luzes ou objetos luminosos observados no céu durante a noite, sem detalhes claros da estrutura.",
  },
  {
    level: "DD",
    title: "Disco Diurno (DD)",
    label: "DD",
    badgeLabel: "Disco Diurno (DD)",
    description:
      "Objeto observado durante o dia, geralmente com forma definida (disco, oval ou estrutura sólida).",
  },
  {
    level: "RV",
    title: "Radar-Visual (RV)",
    label: "RV",
    badgeLabel: "Radar-Visual (RV)",
    description:
      "Quando o objeto é observado visualmente e também detectado por radar, aumentando a confiabilidade do registro.",
  },
  // Encontros imediatos
  {
    level: "CE_I",
    title: "CE-I – Encontro Imediato de Primeiro Grau",
    label: "CE-I",
    badgeLabel: "CE-I – Encontro Imediato de Primeiro Grau",
    description:
      "Observação de um objeto não identificado a curta distância (aprox. até 150 metros), sem efeitos físicos.",
  },
  {
    level: "CE_II",
    title: "CE-II – Encontro Imediato de Segundo Grau",
    label: "CE-II",
    badgeLabel: "CE-II – Encontro Imediato de Segundo Grau",
    description:
      "Além da observação próxima, há efeitos físicos associados ao fenômeno, como marcas no solo, interferência elétrica, queimaduras ou alterações em plantas e animais.",
  },
  {
    level: "CE_III",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III",
    badgeLabel: "CE-III – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
  },
  {
    level: "CE_III_A",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III A",
    badgeLabel: "CE-III Classe A – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
    classDescription: "Classe A: Entidade vista apenas dentro do objeto.",
  },
  {
    level: "CE_III_B",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III B",
    badgeLabel: "CE-III Classe B – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
    classDescription: "Classe B: Entidade vista dentro e fora do objeto.",
  },
  {
    level: "CE_III_C",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III C",
    badgeLabel: "CE-III Classe C – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
    classDescription: "Classe C: Entidade vista próxima ao objeto, sem entrar ou sair dele.",
  },
  {
    level: "CE_III_D",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III D",
    badgeLabel: "CE-III Classe D – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
    classDescription:
      "Classe D: Entidade observada sem o objeto visível, com atividade de OVNI relatada na região.",
  },
  {
    level: "CE_III_E",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III E",
    badgeLabel: "CE-III Classe E – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
    classDescription:
      "Classe E: Entidade observada sem objeto e sem atividade de OVNI no local.",
  },
  {
    level: "CE_III_F",
    title: "CE-III – Encontro Imediato de Terceiro Grau",
    label: "CE-III F",
    badgeLabel: "CE-III Classe F – Encontro Imediato de Terceiro Grau",
    description: "Relato da presença de entidades associadas ao objeto observado.",
    classDescription:
      "Classe F: Comunicação inteligente relatada, sem observação direta de entidade ou objeto.",
  },
  // Extensões posteriores
  {
    level: "CE_IV",
    title: "CE-IV – Encontro Imediato de Quarto Grau",
    label: "CE-IV",
    badgeLabel: "CE-IV – Encontro Imediato de Quarto Grau",
    description:
      "Relatos de abdução ou remoção da testemunha por entidades associadas ao fenômeno.",
  },
  {
    level: "CE_V",
    title: "CE-V – Encontro Imediato de Quinto Grau",
    label: "CE-V",
    badgeLabel: "CE-V – Encontro Imediato de Quinto Grau",
    description:
      "Situações em que ocorre comunicação direta ou interação consciente entre humanos e as entidades, muitas vezes descrita como tentativa deliberada de contato.",
  },
];

/** Mapa level → item (para tooltip e labels). */
export const HYNEK_SCALE_BY_LEVEL: Record<string, HynekScaleItem> =
  Object.fromEntries(HYNEK_SCALE_ITEMS.map((item) => [item.level, item]));

/** Retorna o item da escala pelo level; undefined se não existir (ex.: "outros"). */
export function getHynekScaleItem(level: string): HynekScaleItem | undefined {
  return HYNEK_SCALE_BY_LEVEL[level];
}
