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
