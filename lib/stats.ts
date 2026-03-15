/**
 * Dados agregados para a página de Estatísticas (charts).
 * Fonte: casos em app/casos/[slug]/data.
 */

import { getAllCasesForList, getCaseBySlug, getAllCaseSlugs } from "@/data/casos";
import { getEnvolvidoBySlug } from "@/data/envolvidos";
import { PHENOMENON_TAG_ORDER } from "@/types/phenomenon-tags";
import { ENVIRONMENT_TAG_ORDER } from "@/types/environment-tags";
import {
  OBJECT_FORMATO_ORDER,
  OBJECT_TAMANHO_ORDER,
  OBJECT_MATERIAL_ORDER,
  OBJECT_COMPORTAMENTO_ORDER,
} from "@/types/object-tags";
import {
  ENTITY_RACA_ORDER,
  ENTITY_APARENCIA_ORDER,
  ENTITY_ALTURA_ORDER,
  ENTITY_COMUNICACAO_ORDER,
  ENTITY_COMPORTAMENTO_ORDER,
} from "@/types/entity-tags";
import { getHynekScaleItem } from "@/types/hynek-scale";
import {
  getPhenomenonLabel,
  getEnvironmentLabel,
  getObjectFormatoLabel,
  getObjectTamanhoLabel,
  getObjectMaterialLabel,
  getObjectComportamentoLabel,
  getEntityRacaLabel,
  getEntityAparenciaLabel,
  getEntityAlturaLabel,
  getEntityComunicacaoLabel,
  getEntityComportamentoLabel,
  getHynekLabel,
  getWitnessSexLabel,
  getWitnessFaixaLabel,
  getWitnessOccupationLabel,
} from "@/lib/i18n";

/** Faixa etária da testemunha: criança <12, adolescente 12–17, jovem 18–29, adulto 30–59, idoso 60+. */
export function getWitnessAgeRange(age: number): string {
  if (age < 12) return "crianca";
  if (age <= 17) return "adolescente";
  if (age <= 29) return "jovem";
  if (age <= 59) return "adulto";
  return "idoso";
}

const WITNESS_FAIXA_ORDER = ["crianca", "adolescente", "jovem", "adulto", "idoso"];
const WITNESS_SEX_ORDER = ["feminino", "masculino"];
const WITNESS_OCCUPATION_ORDER = [
  "testemunha",
  "funcionario_hospitalar",
  "vitima",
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

/** Totais para os 4 cards da primeira linha: casos, testemunhas, seres, objetos. */
export function getStatsSummary(): {
  totalCases: number;
  totalWitnesses: number;
  totalBeings: number;
  totalObjects: number;
} {
  const cases = getAllCasesForList();
  const totalCases = cases.length;
  const totalBeings = cases.reduce((s, c) => s + (c.beings?.length ?? 0), 0);
  const totalObjects = cases.reduce((s, c) => s + (c.objects?.length ?? 0), 0);
  let totalWitnesses = 0;
  for (const slug of getAllCaseSlugs()) {
    const caseData = getCaseBySlug(slug);
    totalWitnesses += caseData?.sections?.envolvidos?.length ?? 0;
  }
  return { totalCases, totalWitnesses, totalBeings, totalObjects };
}

/** Contagem de casos por dia (YYYY-MM-DD). Para heatmap por dia. */
export function getCaseCountByDay(): Record<string, number> {
  const cases = getAllCasesForList();
  const map: Record<string, number> = {};
  for (const c of cases) {
    const key = toDayKey(c.date, c.datePrecision);
    if (key) map[key] = (map[key] ?? 0) + 1;
  }
  return map;
}

/** Contagem de casos por ano-mês (YYYY-MM). Para heatmap anos x meses (até ~100 anos). */
export function getCaseCountByYearMonth(): Record<string, number> {
  const byDay = getCaseCountByDay();
  const map: Record<string, number> = {};
  for (const [dayKey, count] of Object.entries(byDay)) {
    const ym = dayKey.slice(0, 7); // YYYY-MM
    map[ym] = (map[ym] ?? 0) + count;
  }
  return map;
}

/** Estatísticas por testemunha (envolvidos dos casos): sexo, faixa etária, ocupação. */
export function getStatsForWitnesses(): {
  byWitnessSex: StatsByTag[];
  byWitnessAgeRange: StatsByTag[];
  byWitnessOccupation: StatsByTag[];
} {
  const sexMap = new Map<string, number>();
  const faixaMap = new Map<string, number>();
  const occupationMap = new Map<string, number>();

  const slugs = getAllCaseSlugs();
  for (const slug of slugs) {
    const caseData = getCaseBySlug(slug);
    if (!caseData?.sections?.envolvidos?.length) continue;
    for (const ref of caseData.sections.envolvidos) {
      const env = getEnvolvidoBySlug(ref.slug);
      if (!env) continue;
      if (env.sex) {
        sexMap.set(env.sex, (sexMap.get(env.sex) ?? 0) + 1);
      }
      if (env.age != null && !Number.isNaN(env.age)) {
        const faixa = getWitnessAgeRange(env.age);
        faixaMap.set(faixa, (faixaMap.get(faixa) ?? 0) + 1);
      }
      if (env.occupation?.trim()) {
        occupationMap.set(env.occupation, (occupationMap.get(env.occupation) ?? 0) + 1);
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

export function getStatsForCharts(): {
  byYear: StatsByYear[];
  byMonth: StatsByMonth[];
  byHour: StatsByHour[];
  byState: StatsByState[];
  byCity: StatsByCity[];
  byPhenomenon: StatsByPhenomenon[];
  byEnvironment: StatsByEnvironment[];
  byHynek: StatsByHynek[];
  byObjectFormato: StatsByTag[];
  byObjectTamanho: StatsByTag[];
  byObjectMaterial: StatsByTag[];
  byObjectComportamento: StatsByTag[];
  byEntityRaca: StatsByTag[];
  byEntityAparencia: StatsByTag[];
  byEntityAltura: StatsByTag[];
  byEntityComunicacao: StatsByTag[];
  byEntityComportamento: StatsByTag[];
  total: number;
} {
  const cases = getAllCasesForList();
  const total = cases.length;

  const yearMap = new Map<number, number>();
  const monthMap = new Map<number, number>();
  const hourMap = new Map<number, number>();
  const stateMap = new Map<string, number>();
  const cityMap = new Map<string, number>();
  const phenomenonMap = new Map<string, number>();
  const environmentMap = new Map<string, number>();
  const hynekMap = new Map<string, number>();
  const objectFormatoByCase = new Map<string, number>();
  const objectFormatoByObject = new Map<string, number>();
  const objectTamanhoByCase = new Map<string, number>();
  const objectTamanhoByObject = new Map<string, number>();
  const objectMaterialByCase = new Map<string, number>();
  const objectMaterialByObject = new Map<string, number>();
  const objectComportamentoByCase = new Map<string, number>();
  const objectComportamentoByObject = new Map<string, number>();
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

  cases.forEach((c) => {
    yearMap.set(c.year, (yearMap.get(c.year) ?? 0) + 1);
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
      const caseFormato = new Set<string>();
      const caseTamanho = new Set<string>();
      const caseMaterial = new Set<string>();
      const caseComportamento = new Set<string>();
      c.objects.forEach((obj) => {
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
        if (obj.comportamento) {
          caseComportamento.add(obj.comportamento);
          objectComportamentoByObject.set(obj.comportamento, (objectComportamentoByObject.get(obj.comportamento) ?? 0) + 1);
        }
      });
      caseFormato.forEach((tag) => objectFormatoByCase.set(tag, (objectFormatoByCase.get(tag) ?? 0) + 1));
      caseTamanho.forEach((tag) => objectTamanhoByCase.set(tag, (objectTamanhoByCase.get(tag) ?? 0) + 1));
      caseMaterial.forEach((tag) => objectMaterialByCase.set(tag, (objectMaterialByCase.get(tag) ?? 0) + 1));
      caseComportamento.forEach((tag) => objectComportamentoByCase.set(tag, (objectComportamentoByCase.get(tag) ?? 0) + 1));
    } else {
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
      (c.object?.comportamento ?? []).forEach((tag) => {
        addCaseTag(objectComportamentoByCase, tag);
        objectComportamentoByObject.set(tag, (objectComportamentoByObject.get(tag) ?? 0) + 1);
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

  const byObjectFormato = buildByTagObject(objectFormatoByCase, objectFormatoByObject, getObjectFormatoLabel, OBJECT_FORMATO_ORDER, total);
  const byObjectTamanho = buildByTagObject(objectTamanhoByCase, objectTamanhoByObject, getObjectTamanhoLabel, OBJECT_TAMANHO_ORDER, total);
  const byObjectMaterial = buildByTagObject(objectMaterialByCase, objectMaterialByObject, getObjectMaterialLabel, OBJECT_MATERIAL_ORDER, total);
  const byObjectComportamento = buildByTagObject(objectComportamentoByCase, objectComportamentoByObject, getObjectComportamentoLabel, OBJECT_COMPORTAMENTO_ORDER, total);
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
    byObjectFormato,
    byObjectTamanho,
    byObjectMaterial,
    byObjectComportamento,
    byEntityRaca,
    byEntityAparencia,
    byEntityAltura,
    byEntityComunicacao,
    byEntityComportamento,
    total,
  };
}
