import { normalizePlaceName } from "@/geo/normalize";

export const BRAZIL_REGIONS = {
  norte: ["AC", "AP", "AM", "PA", "RO", "RR", "TO"],
  nordeste: ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  "centro-oeste": ["DF", "GO", "MT", "MS"],
  sudeste: ["ES", "MG", "RJ", "SP"],
  sul: ["PR", "RS", "SC"],
} as const;

export type BrazilRegion = keyof typeof BRAZIL_REGIONS;
export type BrazilUf = (typeof BRAZIL_REGIONS)[BrazilRegion][number];

export const BRAZIL_UFS: readonly BrazilUf[] = Object.values(BRAZIL_REGIONS).flat();

const REGION_ALIASES: Record<string, BrazilRegion> = {
  norte: "norte",
  n: "norte",
  nordeste: "nordeste",
  ne: "nordeste",
  "centro-oeste": "centro-oeste",
  centrooeste: "centro-oeste",
  co: "centro-oeste",
  sudeste: "sudeste",
  se: "sudeste",
  sul: "sul",
  s: "sul",
};

const UF_NAMES: Record<string, BrazilUf> = {
  acre: "AC",
  alagoas: "AL",
  amapa: "AP",
  amazonas: "AM",
  bahia: "BA",
  ceara: "CE",
  "distrito federal": "DF",
  "espirito santo": "ES",
  goias: "GO",
  maranhao: "MA",
  "mato grosso": "MT",
  "mato grosso do sul": "MS",
  "minas gerais": "MG",
  para: "PA",
  paraiba: "PB",
  parana: "PR",
  pernambuco: "PE",
  piaui: "PI",
  "rio de janeiro": "RJ",
  "rio grande do norte": "RN",
  "rio grande do sul": "RS",
  rondonia: "RO",
  roraima: "RR",
  "santa catarina": "SC",
  "sao paulo": "SP",
  sergipe: "SE",
  tocantins: "TO",
};

const IBGE_PREFIX_UF: Record<string, BrazilUf> = {
  "11": "RO",
  "12": "AC",
  "13": "AM",
  "14": "RR",
  "15": "PA",
  "16": "AP",
  "17": "TO",
  "21": "MA",
  "22": "PI",
  "23": "CE",
  "24": "RN",
  "25": "PB",
  "26": "PE",
  "27": "AL",
  "28": "SE",
  "29": "BA",
  "31": "MG",
  "32": "ES",
  "33": "RJ",
  "35": "SP",
  "41": "PR",
  "42": "SC",
  "43": "RS",
  "50": "MS",
  "51": "MT",
  "52": "GO",
  "53": "DF",
};

const UF_SET = new Set<string>(Object.values(BRAZIL_REGIONS).flat());

function ownValue<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

export function isBrazilRegion(value: string): boolean {
  return Object.hasOwn(REGION_ALIASES, value.toLowerCase());
}

export function canonicalRegion(value: string): BrazilRegion | null {
  return ownValue(REGION_ALIASES, value.toLowerCase()) ?? null;
}

export function normalizeUf(value: string | null | undefined): BrazilUf | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const upper = trimmed.toUpperCase();
  if (UF_SET.has(upper)) return upper as BrazilUf;
  return ownValue(UF_NAMES, normalizePlaceName(trimmed)) ?? null;
}

export function ufFromIbge(code: string | null | undefined): BrazilUf | null {
  if (code === null || code === undefined || !/^\d{7}$/.test(code)) return null;
  return ownValue(IBGE_PREFIX_UF, code.slice(0, 2)) ?? null;
}

export function caseUf(record: {
  countryCode: string;
  adminLevel1: string | null;
  ibgeMunicipalityCode: string | null;
}): BrazilUf | null {
  if (record.countryCode !== "BR") return null;
  return normalizeUf(record.adminLevel1) ?? ufFromIbge(record.ibgeMunicipalityCode);
}

export function regionForUf(uf: string): BrazilRegion | null {
  const code = normalizeUf(uf);
  if (code === null) return null;
  for (const [region, states] of Object.entries(BRAZIL_REGIONS)) {
    if ((states as readonly string[]).includes(code)) return region as BrazilRegion;
  }
  return null;
}
