/**
 * Dados agregados para a página de Estatísticas (charts).
 * Pode usar dados estáticos (data/casos) ou passados (ex.: do Supabase via lib/cases-db).
 */

import type { CaseListItem } from "@/data/casos";
import { getAllCasesForList, getCaseBySlug, getAllCaseSlugs } from "@/data/casos";
import { getEnvolvidoBySlug } from "@/data/envolvidos";
import type { CasePageEnvolvidoRef } from "@/types/case-page-data";
import { PHENOMENON_TAG_ORDER } from "@/types/phenomenon-tags";
import { ENVIRONMENT_TAG_ORDER } from "@/types/environment-tags";
import {
  OBJECT_TIPO_ORDER,
  OBJECT_FORMATO_ORDER,
  OBJECT_TAMANHO_ORDER,
  OBJECT_MATERIAL_ORDER,
  OBJECT_DETALHES_ORDER,
} from "@/types/object-tags";
import {
  ENTITY_RACA_ORDER,
  ENTITY_APARENCIA_ORDER,
  ENTITY_ALTURA_ORDER,
  ENTITY_COMUNICACAO_ORDER,
  ENTITY_COMPORTAMENTO_ORDER,
  ENTITY_CLOTHING_ORDER,
} from "@/types/entity-tags";
import { getHynekScaleItem } from "@/types/hynek-scale";
import {
  getPhenomenonLabel,
  getEnvironmentLabel,
  getObjectTipoLabel,
  getObjectFormatoLabel,
  getObjectTamanhoLabel,
  getObjectMaterialLabel,
  getObjectDetalhesLabel,
  getEntityRacaLabel,
  getEntityAparenciaLabel,
  getEntityAlturaLabel,
  getEntityComunicacaoLabel,
  getEntityComportamentoLabel,
  getEntityClothingLabel,
  getHynekLabel,
  getWitnessSexLabel,
  getWitnessFaixaLabel,
  getWitnessOccupationLabel,
} from "@/lib/i18n";

/** Faixas etárias: 0-9, 10-19, ..., 90-99, 100+. Retorna chave para i18n (ex.: "50_59", "100_plus"). */
export function getWitnessAgeRange(age: number): string {
  if (age < 0) return "0_9";
  if (age <= 9) return "0_9";
  if (age <= 19) return "10_19";
  if (age <= 29) return "20_29";
  if (age <= 39) return "30_39";
  if (age <= 49) return "40_49";
  if (age <= 59) return "50_59";
  if (age <= 69) return "60_69";
  if (age <= 79) return "70_79";
  if (age <= 89) return "80_89";
  if (age <= 99) return "90_99";
  return "100_plus";
}

const WITNESS_FAIXA_ORDER = [
  "0_9", "10_19", "20_29", "30_39", "40_49", "50_59",
  "60_69", "70_79", "80_89", "90_99", "100_plus",
  "crianca", "jovem", "adulto", "idoso",
];
const WITNESS_SEX_ORDER = ["feminino", "masculino"];
const WITNESS_OCCUPATION_ORDER = [
  "testemunha",
  "vitima",
  "abduzido",
  "obito",
  "funcionario_hospitalar",
  "tratorista",
  "ufologo",
  "militar",
  "jornalista",
  "pesquisador",
  "outro",
];

/** Extrai UF (sigla do estado) de locationName (ex.: "..., Lins - SP" → "SP"). */
function extractUF(locationName: string | null): string | null {
  if (!locationName?.trim()) return null;
  const idx = locationName.lastIndexOf(" - ");
  if (idx === -1) return null;
  const uf = locationName.slice(idx + 3).trim().toUpperCase();
  return uf.length === 2 ? uf : null;
}

/** Extrai só o nome da cidade de locationName (ex.: "Morro do Vintém, Santa Rosa, Niterói - RJ" → "Niterói"). */
function extractCity(locationName: string | null): string | null {
  if (!locationName?.trim()) return null;
  const idx = locationName.lastIndexOf(" - ");
  const beforeUF = idx === -1 ? locationName.trim() : locationName.slice(0, idx).trim();
  if (!beforeUF) return null;
  const parts = beforeUF.split(",").map((p) => p.trim()).filter(Boolean);
  return parts.length ? parts[parts.length - 1]! : null;
}

export interface StatsByYear {
  year: number;
  casos: number;
}

export interface StatsByState {
  uf: string;
  nome: string;
  casos: number;
}

export interface StatsByHynek {
  level: string;
  label: string;
  casos: number;
  percent: number;
}

export interface StatsByCity {
  city: string;
  casos: number;
}

export interface StatsByPhenomenon {
  tag: string;
  label: string;
  casos: number;
  percent: number;
}

export interface StatsByEnvironment {
  tag: string;
  label: string;
  casos: number;
  percent: number;
}

export interface StatsByMonth {
  month: number;
  label: string;
  casos: number;
}

export interface StatsByHour {
  hour: number;
  label: string;
  casos: number;
}

/** Formato da nave (ex.: disco, sino) — usado em pies de estatísticas. */
export interface StatsByCraftShape {
  label: string;
  casos: number;
}

/** Fisionomia do ser/entidade — usado em pies de estatísticas. */
export interface StatsByPhysiognomy {
  label: string;
  casos: number;
}

/** Genérico para pies de tag (objeto/entidade). Para entidade/seres: quantidade de seres + casos com esse atributo + %. */
export interface StatsByTag {
  tag: string;
  label: string;
  /** Número de casos que têm esse tag (ex.: 1 caso com comportamento calmo). */
  casos: number;
  /** Percentual (ex.: 100% = 1 de 1 caso). */
  percent: number;
  /** Quando preenchido: total de seres com esse tag (ex.: 2 seres calmos). Usado nos pies de entidade. */
  seres?: number;
  /** Quando preenchido: total de objetos com esse tag (ex.: 2 objetos). Usado nos pies de objeto. */
  objetos?: number;
}

function buildByTag(
  map: Map<string, number>,
  getLabel: (tag: string) => string,
  order: string[],
  total: number
): StatsByTag[] {
  return Array.from(map.entries())
    .filter(([, casos]) => casos > 0)
    .map(([tag, casos]) => ({
      tag,
      label: getLabel(tag) || tag,
      casos,
      percent: total > 0 ? Math.round((casos / total) * 100) : 0,
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.tag);
      const ib = order.indexOf(b.tag);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.label.localeCompare(b.label);
    });
}

/** Monta StatsByTag para entidade: conta seres + casos (ex.: comportamento calmo: 2 seres, 1 caso, 100%). */
function buildByTagEntity(
  byCaseMap: Map<string, number>,
  byBeingMap: Map<string, number>,
  getLabel: (tag: string) => string,
  order: string[],
  totalCases: number
): StatsByTag[] {
  const tags = new Set([...byCaseMap.keys(), ...byBeingMap.keys()]);
  return Array.from(tags)
    .filter((tag) => (byCaseMap.get(tag) ?? 0) > 0 || (byBeingMap.get(tag) ?? 0) > 0)
    .map((tag) => ({
      tag,
      label: getLabel(tag) || tag,
      casos: byCaseMap.get(tag) ?? 0,
      percent: totalCases > 0 ? Math.round(((byCaseMap.get(tag) ?? 0) / totalCases) * 100) : 0,
      seres: byBeingMap.get(tag) ?? 0,
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.tag);
      const ib = order.indexOf(b.tag);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.label.localeCompare(b.label);
    });
}

/** Monta StatsByTag para objeto: conta objetos + casos (ex.: formato sino: 2 objetos, 1 caso, 100%). */
function buildByTagObject(
  byCaseMap: Map<string, number>,
  byObjectMap: Map<string, number>,
  getLabel: (tag: string) => string,
  order: string[],
  totalCases: number
): StatsByTag[] {
  const tags = new Set([...byCaseMap.keys(), ...byObjectMap.keys()]);
  return Array.from(tags)
    .filter((tag) => (byCaseMap.get(tag) ?? 0) > 0 || (byObjectMap.get(tag) ?? 0) > 0)
    .map((tag) => ({
      tag,
      label: getLabel(tag) || tag,
      casos: byCaseMap.get(tag) ?? 0,
      percent: totalCases > 0 ? Math.round(((byCaseMap.get(tag) ?? 0) / totalCases) * 100) : 0,
      objetos: byObjectMap.get(tag) ?? 0,
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.tag);
      const ib = order.indexOf(b.tag);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.label.localeCompare(b.label);
    });
}

/** Nomes dos estados por sigla (para tooltip no mapa). */
const ESTADO_NOMES: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia",
  CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás",
  MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais",
  PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí",
  RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul",
  RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo",
  SE: "Sergipe", TO: "Tocantins",
};

/** Ordem para o gráfico: NL, DD, RV, CE-I → CE-V (outros por último). */
const HYNEK_ORDER = [
  "NL", "DD", "RV",
  "CE_I", "CE_II", "CE_III", "CE_III_A", "CE_III_B", "CE_III_C", "CE_III_D", "CE_III_E", "CE_III_F",
  "CE_IV", "CE_V",
];

/** Gráfico de cidades: 9 cidades com mais casos + 1 "Outros". */
const TOP_CITIES_COUNT = 9;

/** Converte date + datePrecision em chave YYYY-MM-DD para o heatmap. */
function toDayKey(date: string, precision: string): string | null {
  if (!date?.trim()) return null;
  if (precision === "exact") {
    const match = date.match(/^\d{4}-\d{2}-\d{2}/);
    return match ? match[0]! : null;
  }
  if (precision === "month") {
    const match = date.match(/^\d{4}-\d{2}/);
    return match ? `${match[0]}-01` : null;
  }
  if (precision === "year") {
    const match = date.match(/^\d{4}/);
    return match ? `${match[0]}-01-01` : null;
  }
  return null;
}

/**
 * Categoria para os quatro totais (testemunha, vítima, abduzido, óbito). Militar/outro não entram nestes contadores.
 * Legado: vítima + deceased conta só como óbito.
 */
function involvedCategoryFromRef(ref: CasePageEnvolvidoRef): "testemunha" | "vitima" | "abduzido" | "obito" | null {
  if (ref.role === "obito") return "obito";
  if (ref.role === "vitima") {
    if (ref.deceased === true) return "obito";
    return "vitima";
  }
  if (ref.role === "abduzido") return "abduzido";
  if (ref.role === "testemunha") return "testemunha";
  return null;
}

function countInvolvedRolesFromLocalCases(): {
  testemunhas: number;
  vitimas: number;
  abduzidos: number;
  obitos: number;
} {
  let testemunhas = 0;
  let vitimas = 0;
  let abduzidos = 0;
  let obitos = 0;
  for (const slug of getAllCaseSlugs()) {
    const caseData = getCaseBySlug(slug);
    if (!caseData?.sections?.envolvidos?.length) continue;
    for (const ref of caseData.sections.envolvidos) {
      const cat = involvedCategoryFromRef(ref);
      if (cat === "testemunha") testemunhas++;
      else if (cat === "vitima") vitimas++;
      else if (cat === "abduzido") abduzidos++;
      else if (cat === "obito") obitos++;
    }
  }
  return { testemunhas, vitimas, abduzidos, obitos };
}

/** Chave de ocupação nos gráficos (papel no caso ou profissão). */
function involvedOccupationKeyForStats(ref: CasePageEnvolvidoRef, fallbackOccupation: string): string {
  const cat = involvedCategoryFromRef(ref);
  if (cat === "testemunha" || cat === "vitima" || cat === "abduzido" || cat === "obito") return cat;
  if (ref.role === "militar" || ref.role === "outro") return ref.role;
  return fallbackOccupation?.trim() ? fallbackOccupation : "outro";
}

/** Uma linha de testemunha para agregação (sexo, idade/faixa, ocupação). Compatível com lib/cases-db getWitnessesFromDb(). */
export interface WitnessForStats {
  sex: string | null;
  age: number | null;
  /** Faixa etária quando não há idade exata (adulto, criança, jovem, idoso). */
  ageRange?: string | null;
  occupation: string;
}

/** Totais para os 7 cards: casos, objetos, seres, testemunhas, vítimas, abduzidos, óbitos. */
export function getStatsSummary(
  cases?: CaseListItem[],
  witnesses?: WitnessForStats[]
): {
  totalCases: number;
  totalWitnesses: number;
  totalBeings: number;
  totalObjects: number;
  totalVictims: number;
  totalAbduzidos: number;
  totalObitos: number;
} {
  const list = cases ?? getAllCasesForList();
  const totalCases = list.length;
  const totalBeings = list.reduce((s, c) => s + (c.beings?.length ?? 0), 0);
  const totalObjects = list.reduce((s, c) => s + (c.objects?.length ?? 0), 0);

  const fromWitnesses = (): { testemunhas: number; vitimas: number; abduzidos: number; obitos: number } => {
    const fromRefs = countInvolvedRolesFromLocalCases();
    if (witnesses === undefined) return fromRefs;
    return {
      testemunhas: witnesses.filter((w) => w.occupation === "testemunha").length,
      vitimas: witnesses.filter((w) => w.occupation === "vitima").length,
      abduzidos: witnesses.filter((w) => w.occupation === "abduzido").length,
      obitos: fromRefs.obitos,
    };
  };

  const roleCounts = fromWitnesses();

  return {
    totalCases,
    totalWitnesses: roleCounts.testemunhas,
    totalBeings,
    totalObjects,
    totalVictims: roleCounts.vitimas,
    totalAbduzidos: roleCounts.abduzidos,
    totalObitos: roleCounts.obitos,
  };
}

/** Contagem de casos por dia (YYYY-MM-DD). Para heatmap por dia. */
export function getCaseCountByDay(cases?: CaseListItem[]): Record<string, number> {
  const list = cases ?? getAllCasesForList();
  const map: Record<string, number> = {};
  for (const c of list) {
    const key = toDayKey(c.date, c.datePrecision);
    if (key) map[key] = (map[key] ?? 0) + 1;
  }
  return map;
}

/** Contagem de casos por ano-mês (YYYY-MM). Para heatmap anos x meses (até ~100 anos). */
export function getCaseCountByYearMonth(cases?: CaseListItem[]): Record<string, number> {
  const byDay = getCaseCountByDay(cases);
  const map: Record<string, number> = {};
  for (const [dayKey, count] of Object.entries(byDay)) {
    const ym = dayKey.slice(0, 7); // YYYY-MM
    map[ym] = (map[ym] ?? 0) + count;
  }
  return map;
}

/** Estatísticas dos envolvidos (testemunha, vítima, abduzido, óbito): sexo, faixa etária, ocupação. */
export function getStatsForWitnesses(witnesses?: WitnessForStats[]): {
  byWitnessSex: StatsByTag[];
  byWitnessAgeRange: StatsByTag[];
  byWitnessOccupation: StatsByTag[];
} {
  const sexMap = new Map<string, number>();
  const faixaMap = new Map<string, number>();
  const occupationMap = new Map<string, number>();

  if (witnesses !== undefined) {
    for (const w of witnesses) {
      if (w.sex) sexMap.set(w.sex, (sexMap.get(w.sex) ?? 0) + 1);
      if (w.age != null && !Number.isNaN(w.age)) {
        const faixa = getWitnessAgeRange(w.age);
        faixaMap.set(faixa, (faixaMap.get(faixa) ?? 0) + 1);
      } else if (w.ageRange?.trim()) {
        faixaMap.set(w.ageRange, (faixaMap.get(w.ageRange) ?? 0) + 1);
      }
      if (w.occupation?.trim()) occupationMap.set(w.occupation, (occupationMap.get(w.occupation) ?? 0) + 1);
    }
  } else {
    const slugs = getAllCaseSlugs();
    for (const slug of slugs) {
      const caseData = getCaseBySlug(slug);
      if (!caseData?.sections?.envolvidos?.length) continue;
      for (const ref of caseData.sections.envolvidos) {
        const env = getEnvolvidoBySlug(ref.slug, ref);
        if (!env) continue;
        if (env.sex) sexMap.set(env.sex, (sexMap.get(env.sex) ?? 0) + 1);
        if (env.age != null && !Number.isNaN(env.age)) {
          const faixa = getWitnessAgeRange(env.age);
          faixaMap.set(faixa, (faixaMap.get(faixa) ?? 0) + 1);
        } else if (env.ageRange?.trim()) {
          faixaMap.set(env.ageRange, (faixaMap.get(env.ageRange) ?? 0) + 1);
        }
        const occKey = involvedOccupationKeyForStats(ref, env.occupation ?? "");
        if (occKey.trim()) occupationMap.set(occKey, (occupationMap.get(occKey) ?? 0) + 1);
      }
    }
  }

  const totalSex = [...sexMap.values()].reduce((a, b) => a + b, 0);
  const totalFaixa = [...faixaMap.values()].reduce((a, b) => a + b, 0);
  const totalOccupation = [...occupationMap.values()].reduce((a, b) => a + b, 0);

  const byWitnessSex = buildByTag(sexMap, getWitnessSexLabel, WITNESS_SEX_ORDER, totalSex || 1);
  const byWitnessAgeRange = buildByTag(faixaMap, getWitnessFaixaLabel, WITNESS_FAIXA_ORDER, totalFaixa || 1);
  const byWitnessOccupation = buildByTag(
    occupationMap,
    getWitnessOccupationLabel,
    WITNESS_OCCUPATION_ORDER,
    totalOccupation || 1
  );

  return { byWitnessSex, byWitnessAgeRange, byWitnessOccupation };
}

export function getStatsForCharts(cases?: CaseListItem[]): {
  byYear: StatsByYear[];
  byMonth: StatsByMonth[];
  byHour: StatsByHour[];
  byState: StatsByState[];
  byCity: StatsByCity[];
  byPhenomenon: StatsByPhenomenon[];
  byEnvironment: StatsByEnvironment[];
  byHynek: StatsByHynek[];
  byObjectTipo: StatsByTag[];
  byObjectFormato: StatsByTag[];
  byObjectTamanho: StatsByTag[];
  byObjectMaterial: StatsByTag[];
  byEntityRaca: StatsByTag[];
  byEntityAparencia: StatsByTag[];
  byEntityAltura: StatsByTag[];
  byEntityComunicacao: StatsByTag[];
  byEntityComportamento: StatsByTag[];
  total: number;
} {
  const list = cases ?? getAllCasesForList();
  const total = list.length;

  const yearMap = new Map<number, number>();
  const monthMap = new Map<number, number>();
  const hourMap = new Map<number, number>();
  const stateMap = new Map<string, number>();
  const cityMap = new Map<string, number>();
  const phenomenonMap = new Map<string, number>();
  const environmentMap = new Map<string, number>();
  const hynekMap = new Map<string, number>();
  const objectTipoByCase = new Map<string, number>();
  const objectTipoByObject = new Map<string, number>();
  const objectFormatoByCase = new Map<string, number>();
  const objectFormatoByObject = new Map<string, number>();
  const objectTamanhoByCase = new Map<string, number>();
  const objectTamanhoByObject = new Map<string, number>();
  const objectMaterialByCase = new Map<string, number>();
  const objectMaterialByObject = new Map<string, number>();
  const entityRacaByCase = new Map<string, number>();
  const entityRacaByBeing = new Map<string, number>();
  const entityAparenciaByCase = new Map<string, number>();
  const entityAparenciaByBeing = new Map<string, number>();
  const entityAlturaByCase = new Map<string, number>();
  const entityAlturaByBeing = new Map<string, number>();
  const entityComunicacaoByCase = new Map<string, number>();
  const entityComunicacaoByBeing = new Map<string, number>();
  const entityComportamentoByCase = new Map<string, number>();
  const entityComportamentoByBeing = new Map<string, number>();

  for (let m = 1; m <= 12; m++) monthMap.set(m, 0);
  for (let h = 0; h < 24; h++) hourMap.set(h, 0);

  function addCaseTag(byCase: Map<string, number>, tag: string | undefined) {
    if (!tag?.trim()) return;
    byCase.set(tag, (byCase.get(tag) ?? 0) + 1);
  }

  list.forEach((c) => {
    if (c.year > 0) {
      yearMap.set(c.year, (yearMap.get(c.year) ?? 0) + 1);
    }
    if (c.month != null && c.month >= 1 && c.month <= 12) {
      monthMap.set(c.month, (monthMap.get(c.month) ?? 0) + 1);
    }
    if (c.timeOfDay != null && c.timeOfDay >= 0 && c.timeOfDay <= 23) {
      hourMap.set(c.timeOfDay, (hourMap.get(c.timeOfDay) ?? 0) + 1);
    }
    const uf = c.state ?? extractUF(c.locationName);
    if (uf) stateMap.set(uf, (stateMap.get(uf) ?? 0) + 1);
    const cityName = c.city ?? extractCity(c.locationName);
    if (cityName && uf) {
      const cityKey = `${cityName}/${uf}`;
      cityMap.set(cityKey, (cityMap.get(cityKey) ?? 0) + 1);
    }
    (c.phenomenonTags ?? []).forEach((tag) => {
      phenomenonMap.set(tag, (phenomenonMap.get(tag) ?? 0) + 1);
    });
    (c.environmentTags ?? []).forEach((tag) => {
      environmentMap.set(tag, (environmentMap.get(tag) ?? 0) + 1);
    });
    if (c.objects?.length) {
      const caseTipo = new Set<string>();
      const caseFormato = new Set<string>();
      const caseTamanho = new Set<string>();
      const caseMaterial = new Set<string>();
      c.objects.forEach((obj) => {
        const tipoKey = (obj.tipo ?? obj.formato)?.trim();
        if (tipoKey) {
          caseTipo.add(tipoKey);
          objectTipoByObject.set(tipoKey, (objectTipoByObject.get(tipoKey) ?? 0) + 1);
        }
        if (obj.formato) {
          caseFormato.add(obj.formato);
          objectFormatoByObject.set(obj.formato, (objectFormatoByObject.get(obj.formato) ?? 0) + 1);
        }
        if (obj.tamanho) {
          caseTamanho.add(obj.tamanho);
          objectTamanhoByObject.set(obj.tamanho, (objectTamanhoByObject.get(obj.tamanho) ?? 0) + 1);
        }
        if (obj.material) {
          caseMaterial.add(obj.material);
          objectMaterialByObject.set(obj.material, (objectMaterialByObject.get(obj.material) ?? 0) + 1);
        }
      });
      caseTipo.forEach((tag) => objectTipoByCase.set(tag, (objectTipoByCase.get(tag) ?? 0) + 1));
      caseFormato.forEach((tag) => objectFormatoByCase.set(tag, (objectFormatoByCase.get(tag) ?? 0) + 1));
      caseTamanho.forEach((tag) => objectTamanhoByCase.set(tag, (objectTamanhoByCase.get(tag) ?? 0) + 1));
      caseMaterial.forEach((tag) => objectMaterialByCase.set(tag, (objectMaterialByCase.get(tag) ?? 0) + 1));
    } else {
      const legacyTipo = [...(c.object?.tipo ?? []), ...(c.object?.formato ?? [])];
      legacyTipo.forEach((tag) => {
        addCaseTag(objectTipoByCase, tag);
        objectTipoByObject.set(tag, (objectTipoByObject.get(tag) ?? 0) + 1);
      });
      (c.object?.formato ?? []).forEach((tag) => {
        addCaseTag(objectFormatoByCase, tag);
        objectFormatoByObject.set(tag, (objectFormatoByObject.get(tag) ?? 0) + 1);
      });
      (c.object?.tamanho ?? []).forEach((tag) => {
        addCaseTag(objectTamanhoByCase, tag);
        objectTamanhoByObject.set(tag, (objectTamanhoByObject.get(tag) ?? 0) + 1);
      });
      (c.object?.material ?? []).forEach((tag) => {
        addCaseTag(objectMaterialByCase, tag);
        objectMaterialByObject.set(tag, (objectMaterialByObject.get(tag) ?? 0) + 1);
      });
    }
    if (c.beings?.length) {
      const caseRaca = new Set<string>();
      const caseAparencia = new Set<string>();
      const caseAltura = new Set<string>();
      const caseComunicacao = new Set<string>();
      const caseComportamento = new Set<string>();
      c.beings.forEach((b) => {
        if (b.race) {
          caseRaca.add(b.race);
          entityRacaByBeing.set(b.race, (entityRacaByBeing.get(b.race) ?? 0) + 1);
        }
        if (b.appearance) {
          caseAparencia.add(b.appearance);
          entityAparenciaByBeing.set(b.appearance, (entityAparenciaByBeing.get(b.appearance) ?? 0) + 1);
        }
        if (b.height) {
          caseAltura.add(b.height);
          entityAlturaByBeing.set(b.height, (entityAlturaByBeing.get(b.height) ?? 0) + 1);
        }
        if (b.communication) {
          caseComunicacao.add(b.communication);
          entityComunicacaoByBeing.set(b.communication, (entityComunicacaoByBeing.get(b.communication) ?? 0) + 1);
        }
        if (b.behavior) {
          caseComportamento.add(b.behavior);
          entityComportamentoByBeing.set(b.behavior, (entityComportamentoByBeing.get(b.behavior) ?? 0) + 1);
        }
      });
      caseRaca.forEach((tag) => entityRacaByCase.set(tag, (entityRacaByCase.get(tag) ?? 0) + 1));
      caseAparencia.forEach((tag) => entityAparenciaByCase.set(tag, (entityAparenciaByCase.get(tag) ?? 0) + 1));
      caseAltura.forEach((tag) => entityAlturaByCase.set(tag, (entityAlturaByCase.get(tag) ?? 0) + 1));
      caseComunicacao.forEach((tag) => entityComunicacaoByCase.set(tag, (entityComunicacaoByCase.get(tag) ?? 0) + 1));
      caseComportamento.forEach((tag) => entityComportamentoByCase.set(tag, (entityComportamentoByCase.get(tag) ?? 0) + 1));
    } else {
      (c.entity?.raca ?? []).forEach((tag) => {
        addCaseTag(entityRacaByCase, tag);
        entityRacaByBeing.set(tag, (entityRacaByBeing.get(tag) ?? 0) + 1);
      });
      (c.entity?.aparencia ?? []).forEach((tag) => {
        addCaseTag(entityAparenciaByCase, tag);
        entityAparenciaByBeing.set(tag, (entityAparenciaByBeing.get(tag) ?? 0) + 1);
      });
      (c.entity?.altura ?? []).forEach((tag) => {
        addCaseTag(entityAlturaByCase, tag);
        entityAlturaByBeing.set(tag, (entityAlturaByBeing.get(tag) ?? 0) + 1);
      });
      (c.entity?.comunicacao ?? []).forEach((tag) => {
        addCaseTag(entityComunicacaoByCase, tag);
        entityComunicacaoByBeing.set(tag, (entityComunicacaoByBeing.get(tag) ?? 0) + 1);
      });
      (c.entity?.comportamento ?? []).forEach((tag) => {
        addCaseTag(entityComportamentoByCase, tag);
        entityComportamentoByBeing.set(tag, (entityComportamentoByBeing.get(tag) ?? 0) + 1);
      });
    }
    const level = c.hynekScale ?? "outros";
    hynekMap.set(level, (hynekMap.get(level) ?? 0) + 1);
  });

  const byYear: StatsByYear[] = Array.from(yearMap.entries())
    .map(([year, casos]) => ({ year, casos }))
    .sort((a, b) => a.year - b.year);

  const HOUR_LABELS: Record<number, string> = {
    0: "0h", 1: "1h", 2: "2h", 3: "3h", 4: "4h", 5: "5h", 6: "6h", 7: "7h",
    8: "8h", 9: "9h", 10: "10h", 11: "11h", 12: "12h", 13: "13h", 14: "14h", 15: "15h",
    16: "16h", 17: "17h", 18: "18h", 19: "19h", 20: "20h", 21: "21h", 22: "22h", 23: "23h",
  };
  const MONTH_LABELS: Record<number, string> = {
    1: "Jan", 2: "Fev", 3: "Mar", 4: "Abr", 5: "Mai", 6: "Jun",
    7: "Jul", 8: "Ago", 9: "Set", 10: "Out", 11: "Nov", 12: "Dez",
  };
  const byMonth: StatsByMonth[] = Array.from(monthMap.entries())
    .map(([month, casos]) => ({ month, label: MONTH_LABELS[month] ?? String(month), casos }))
    .sort((a, b) => a.month - b.month);

  const byHour: StatsByHour[] = Array.from(hourMap.entries())
    .map(([hour, casos]) => ({ hour, label: HOUR_LABELS[hour] ?? `${hour}h`, casos }))
    .sort((a, b) => a.hour - b.hour);

  const byState: StatsByState[] = Array.from(stateMap.entries())
    .map(([uf, casos]) => ({
      uf,
      nome: ESTADO_NOMES[uf] ?? uf,
      casos,
    }))
    .sort((a, b) => b.casos - a.casos);

  const allCities = Array.from(cityMap.entries())
    .map(([city, casos]) => ({ city, casos }))
    .sort((a, b) => b.casos - a.casos);
  const topCities = allCities.slice(0, TOP_CITIES_COUNT);
  const rest = allCities.slice(TOP_CITIES_COUNT);
  const outrosCasos = rest.reduce((s, c) => s + c.casos, 0);
  const byCity: StatsByCity[] =
    outrosCasos > 0
      ? [...topCities, { city: "Outros", casos: outrosCasos }]
      : topCities;

  const byPhenomenon: StatsByPhenomenon[] = Array.from(phenomenonMap.entries())
    .map(([tag, casos]) => ({
      tag,
      label: getPhenomenonLabel(tag) || tag,
      casos,
      percent: total > 0 ? Math.round((casos / total) * 100) : 0,
    }))
    .sort((a, b) => {
      const ia = PHENOMENON_TAG_ORDER.indexOf(a.tag);
      const ib = PHENOMENON_TAG_ORDER.indexOf(b.tag);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.label.localeCompare(b.label);
    });

  const byEnvironment: StatsByEnvironment[] = Array.from(environmentMap.entries())
    .map(([tag, casos]) => ({
      tag,
      label: getEnvironmentLabel(tag) || tag,
      casos,
      percent: total > 0 ? Math.round((casos / total) * 100) : 0,
    }))
    .sort((a, b) => {
      const ia = ENVIRONMENT_TAG_ORDER.indexOf(a.tag);
      const ib = ENVIRONMENT_TAG_ORDER.indexOf(b.tag);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.label.localeCompare(b.label);
    });

  const byObjectTipo = buildByTagObject(objectTipoByCase, objectTipoByObject, getObjectTipoLabel, OBJECT_TIPO_ORDER, total);
  const byObjectFormato = buildByTagObject(objectFormatoByCase, objectFormatoByObject, getObjectFormatoLabel, OBJECT_FORMATO_ORDER, total);
  const byObjectTamanho = buildByTagObject(objectTamanhoByCase, objectTamanhoByObject, getObjectTamanhoLabel, OBJECT_TAMANHO_ORDER, total);
  const byObjectMaterial = buildByTagObject(objectMaterialByCase, objectMaterialByObject, getObjectMaterialLabel, OBJECT_MATERIAL_ORDER, total);
  const byEntityRaca = buildByTagEntity(entityRacaByCase, entityRacaByBeing, getEntityRacaLabel, ENTITY_RACA_ORDER, total);
  const byEntityAparencia = buildByTagEntity(entityAparenciaByCase, entityAparenciaByBeing, getEntityAparenciaLabel, ENTITY_APARENCIA_ORDER, total);
  const byEntityAltura = buildByTagEntity(entityAlturaByCase, entityAlturaByBeing, getEntityAlturaLabel, ENTITY_ALTURA_ORDER, total);
  const byEntityComunicacao = buildByTagEntity(entityComunicacaoByCase, entityComunicacaoByBeing, getEntityComunicacaoLabel, ENTITY_COMUNICACAO_ORDER, total);
  const byEntityComportamento = buildByTagEntity(entityComportamentoByCase, entityComportamentoByBeing, getEntityComportamentoLabel, ENTITY_COMPORTAMENTO_ORDER, total);

  const byHynek: StatsByHynek[] = Array.from(hynekMap.entries())
    .map(([level, casos]) => ({
      level,
      label: getHynekScaleItem(level)?.label ?? getHynekLabel(level) ?? level,
      casos,
      percent: total > 0 ? Math.round((casos / total) * 100) : 0,
    }))
    .sort((a, b) => {
      const ia = HYNEK_ORDER.indexOf(a.level);
      const ib = HYNEK_ORDER.indexOf(b.level);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.level.localeCompare(b.level);
    });

  return {
    byYear,
    byMonth,
    byHour,
    byState,
    byCity,
    byPhenomenon,
    byEnvironment,
    byHynek,
    byObjectTipo,
    byObjectFormato,
    byObjectTamanho,
    byObjectMaterial,
    byEntityRaca,
    byEntityAparencia,
    byEntityAltura,
    byEntityComunicacao,
    byEntityComportamento,
    total,
  };
}

/** Segmento (variação) para uma barra empilhada: tag, label, quantidade e % dentro da dimensão. */
export interface ObjectTypeSegment {
  tag: string;
  label: string;
  count: number;
  percent: number;
}

/** Por tipo de objeto: formato, tamanho, material e detalhes com segmentos empilhados. Barras vazias omitidas. */
export interface StatsByObjectType {
  tipo: string;
  tipoLabel: string;
  formato: ObjectTypeSegment[];
  tamanho: ObjectTypeSegment[];
  material: ObjectTypeSegment[];
  detalhes: ObjectTypeSegment[];
}

/** Estatísticas de objeto agrupadas por tipo (Prato/Disco, Sino/Pera): cada tipo tem barras Formato, Tamanho, Material e Detalhes (stacked). */
export function getStatsForObjectByType(cases?: CaseListItem[]): StatsByObjectType[] {
  const list = cases ?? getAllCasesForList();
  const byTipo = new Map<
    string,
    {
      formato: Map<string, number>;
      tamanho: Map<string, number>;
      material: Map<string, number>;
      detalhes: Map<string, number>;
    }
  >();

  list.forEach((c) => {
    if (!c.objects?.length) return;
    c.objects.forEach((obj) => {
      const tipoKey = (obj.tipo ?? obj.formato)?.trim();
      if (!tipoKey) return;
      let entry = byTipo.get(tipoKey);
      if (!entry) {
        entry = { formato: new Map(), tamanho: new Map(), material: new Map(), detalhes: new Map() };
        byTipo.set(tipoKey, entry);
      }
      if (obj.formato?.trim()) {
        entry.formato.set(obj.formato, (entry.formato.get(obj.formato) ?? 0) + 1);
      }
      if (obj.tamanho?.trim()) {
        entry.tamanho.set(obj.tamanho, (entry.tamanho.get(obj.tamanho) ?? 0) + 1);
      }
      if (obj.material?.trim()) {
        entry.material.set(obj.material, (entry.material.get(obj.material) ?? 0) + 1);
      }
      (obj.detalhes ?? []).forEach((tag) => {
        if (tag?.trim()) entry!.detalhes.set(tag, (entry!.detalhes.get(tag) ?? 0) + 1);
      });
    });
  });

  const result: StatsByObjectType[] = [];
  const seenTipos = new Set(byTipo.keys());
  const order = [...OBJECT_TIPO_ORDER];
  const rest = [...seenTipos].filter((t) => !order.includes(t)).sort();
  for (const tipo of [...order, ...rest]) {
    if (!seenTipos.has(tipo)) continue;
    const entry = byTipo.get(tipo)!;

    const buildSegments = (
      map: Map<string, number>,
      orderList: string[],
      getLabel: (tag: string) => string
    ): ObjectTypeSegment[] => {
      const total = [...map.values()].reduce((a, b) => a + b, 0);
      const sorted = [...map.entries()].sort(
        (a, b) => orderList.indexOf(a[0]) - orderList.indexOf(b[0]) || a[0].localeCompare(b[0])
      );
      return sorted.map(([tag, count]) => ({
        tag,
        label: getLabel(tag) || tag,
        count,
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
      }));
    };

    result.push({
      tipo,
      tipoLabel: getObjectTipoLabel(tipo) || tipo,
      formato: buildSegments(entry.formato, OBJECT_FORMATO_ORDER, getObjectFormatoLabel),
      tamanho: buildSegments(entry.tamanho, OBJECT_TAMANHO_ORDER, getObjectTamanhoLabel),
      material: buildSegments(entry.material, OBJECT_MATERIAL_ORDER, getObjectMaterialLabel),
      detalhes: buildSegments(entry.detalhes, OBJECT_DETALHES_ORDER, getObjectDetalhesLabel),
    });
  }

  return result.filter(
    (r) =>
      r.formato.length > 0 || r.tamanho.length > 0 || r.material.length > 0 || r.detalhes.length > 0
  );
}

/** Por raça (tipo de ser): dimensões com segmentos empilhados. Barras vazias omitidas. */
export interface StatsByEntityType {
  raca: string;
  racaLabel: string;
  aparencia: ObjectTypeSegment[];
  altura: ObjectTypeSegment[];
  comunicacao: ObjectTypeSegment[];
  comportamento: ObjectTypeSegment[];
  clothing: ObjectTypeSegment[];
}

/** Estatísticas de ser/entidade agrupadas por raça: cada raça tem barras Aparência, Altura, Comunicação, Comportamento, Vestuário (stacked). */
export function getStatsForEntityByType(cases?: CaseListItem[]): StatsByEntityType[] {
  const list = cases ?? getAllCasesForList();
  const byRaca = new Map<
    string,
    {
      aparencia: Map<string, number>;
      altura: Map<string, number>;
      comunicacao: Map<string, number>;
      comportamento: Map<string, number>;
      clothing: Map<string, number>;
    }
  >();

  list.forEach((c) => {
    if (!c.beings?.length) return;
    c.beings.forEach((b) => {
      const raca = b.race?.trim();
      if (!raca) return;
      let entry = byRaca.get(raca);
      if (!entry) {
        entry = {
          aparencia: new Map(),
          altura: new Map(),
          comunicacao: new Map(),
          comportamento: new Map(),
          clothing: new Map(),
        };
        byRaca.set(raca, entry);
      }
      if (b.appearance?.trim()) {
        entry.aparencia.set(b.appearance, (entry.aparencia.get(b.appearance) ?? 0) + 1);
      }
      if (b.height?.trim()) {
        entry.altura.set(b.height, (entry.altura.get(b.height) ?? 0) + 1);
      }
      if (b.communication?.trim()) {
        entry.comunicacao.set(b.communication, (entry.comunicacao.get(b.communication) ?? 0) + 1);
      }
      if (b.behavior?.trim()) {
        entry.comportamento.set(b.behavior, (entry.comportamento.get(b.behavior) ?? 0) + 1);
      }
      (b.clothing ?? []).forEach((tag) => {
        if (tag?.trim()) entry!.clothing.set(tag, (entry!.clothing.get(tag) ?? 0) + 1);
      });
    });
  });

  const result: StatsByEntityType[] = [];
  const seenRacas = new Set(byRaca.keys());
  const order = [...ENTITY_RACA_ORDER];
  const rest = [...seenRacas].filter((r) => !order.includes(r)).sort();
  for (const raca of [...order, ...rest]) {
    if (!seenRacas.has(raca)) continue;
    const entry = byRaca.get(raca)!;

    function buildSegments(
      map: Map<string, number>,
      orderList: string[],
      getLabel: (tag: string) => string
    ): ObjectTypeSegment[] {
      const total = [...map.values()].reduce((a, b) => a + b, 0);
      const sorted = [...map.entries()].sort(
        (a, b) => orderList.indexOf(a[0]) - orderList.indexOf(b[0]) || a[0].localeCompare(b[0])
      );
      return sorted.map(([tag, count]) => ({
        tag,
        label: getLabel(tag) || tag,
        count,
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
      }));
    }

    result.push({
      raca,
      racaLabel: getEntityRacaLabel(raca) || raca,
      aparencia: buildSegments(entry.aparencia, ENTITY_APARENCIA_ORDER, getEntityAparenciaLabel),
      altura: buildSegments(entry.altura, ENTITY_ALTURA_ORDER, getEntityAlturaLabel),
      comunicacao: buildSegments(entry.comunicacao, ENTITY_COMUNICACAO_ORDER, getEntityComunicacaoLabel),
      comportamento: buildSegments(entry.comportamento, ENTITY_COMPORTAMENTO_ORDER, getEntityComportamentoLabel),
      clothing: buildSegments(entry.clothing, ENTITY_CLOTHING_ORDER, getEntityClothingLabel),
    });
  }

  return result.filter(
    (r) =>
      r.aparencia.length > 0 ||
      r.altura.length > 0 ||
      r.comunicacao.length > 0 ||
      r.comportamento.length > 0 ||
      r.clothing.length > 0
  );
}
