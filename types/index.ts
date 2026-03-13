// Re-export dos enums do Prisma para uso no frontend
export type PhenomenonType =
  | "nave"
  | "luz_no_ceu"
  | "criatura"
  | "abducao"
  | "radar_militar"
  | "video_foto";

export type EnvironmentType = "urbano" | "rural" | "militar" | "oceano";

export type CredibilityType =
  | "testemunha_civil"
  | "piloto"
  | "militar"
  | "radar";

export const PHENOMENON_LABELS: Record<PhenomenonType, string> = {
  nave: "Nave",
  luz_no_ceu: "Luz no céu",
  criatura: "Criatura",
  abducao: "Abdução",
  radar_militar: "Radar militar",
  video_foto: "Vídeo/Foto",
};

export const ENVIRONMENT_LABELS: Record<EnvironmentType, string> = {
  urbano: "Urbano",
  rural: "Rural",
  militar: "Militar",
  oceano: "Oceano",
};

export const CREDIBILITY_LABELS: Record<CredibilityType, string> = {
  testemunha_civil: "Testemunha civil",
  piloto: "Piloto",
  militar: "Militar",
  radar: "Radar",
};

// Escala Hynek (Close Encounter)
export type HynekScaleType = "CE_I" | "CE_II" | "CE_III" | "CE_IV";

export const HYNEK_SCALE_LABELS: Record<HynekScaleType, string> = {
  CE_I: "CE-I — Avistamento noturno / luz",
  CE_II: "CE-II — Evidência física (marcas, interferência)",
  CE_III: "CE-III — Contato com seres",
  CE_IV: "CE-IV — Abdução",
};

// Categorias para filtro de casos (podem ser várias por caso)
export type CaseCategory =
  | "avistamento"
  | "contato_imediato"
  | "abducao"
  | "queda"
  | "radar"
  | "documento_oficial"
  | "militar"
  | "outro";

export const CASE_CATEGORY_LABELS: Record<CaseCategory, string> = {
  avistamento: "Avistamento",
  contato_imediato: "Contato imediato",
  abducao: "Abdução",
  queda: "Queda / acidente",
  radar: "Radar",
  documento_oficial: "Documento oficial",
  militar: "Militar",
  outro: "Outro",
};
