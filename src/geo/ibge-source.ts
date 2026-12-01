import { z } from "zod";

import { normalizePlaceName } from "./normalize";
import type {
  GeoGazetteer,
  GeoMunicipalityRecord,
  GeoStateRecord,
} from "./types";

export interface IbgeGazetteerResult extends GeoGazetteer {
  skipped: { ibgeCode: string; name: string; reason: string }[];
}

const IBGE_API = "https://servicodados.ibge.gov.br/api";

const stateSchema = z.object({
  id: z.number().int(),
  sigla: z.string().length(2),
  nome: z.string().min(1),
});

const municipalitySchema = z.object({
  id: z.number().int(),
  nome: z.string().min(1),
  "regiao-imediata": z.object({
    "regiao-intermediaria": z.object({ UF: z.object({ sigla: z.string().length(2) }) }),
  }),
});

const metadataSchema = z
  .array(
    z.object({
      centroide: z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      }),
    }),
  )
  .min(1);

export type FetchJson = (url: string) => Promise<unknown>;

export async function fetchJsonWithRetry(url: string, attempts = 4): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
      }
    }
  }
  throw lastError;
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function fetchCentroid(fetchJson: FetchJson, level: "estados" | "municipios", id: number) {
  const body = await fetchJson(`${IBGE_API}/v3/malhas/${level}/${id}/metadados`);
  return metadataSchema.parse(body)[0].centroide;
}

export async function fetchIbgeGazetteer(
  fetchJson: FetchJson = fetchJsonWithRetry,
  concurrency = 16,
): Promise<IbgeGazetteerResult> {
  const states = z
    .array(stateSchema)
    .parse(await fetchJson(`${IBGE_API}/v1/localidades/estados`));
  const municipalities = z
    .array(municipalitySchema)
    .parse(await fetchJson(`${IBGE_API}/v1/localidades/municipios`));

  const stateRecords: GeoStateRecord[] = await mapWithConcurrency(states, concurrency, async (state) => {
    const centroid = await fetchCentroid(fetchJson, "estados", state.id);
    return {
      ibgeCode: String(state.id).padStart(2, "0"),
      abbreviation: state.sigla,
      name: state.nome,
      nameNormalized: normalizePlaceName(state.nome),
      latitude: centroid.latitude,
      longitude: centroid.longitude,
    };
  });

  const skipped: IbgeGazetteerResult["skipped"] = [];
  const municipalityRecords = (
    await mapWithConcurrency(
      municipalities,
      concurrency,
      async (municipality): Promise<GeoMunicipalityRecord | null> => {
        const ibgeCode = String(municipality.id).padStart(7, "0");
        let centroid;
        try {
          centroid = await fetchCentroid(fetchJson, "municipios", municipality.id);
        } catch (error) {
          skipped.push({
            ibgeCode,
            name: municipality.nome,
            reason: error instanceof Error ? error.message : String(error),
          });
          return null;
        }
        return {
          ibgeCode,
          name: municipality.nome,
          nameNormalized: normalizePlaceName(municipality.nome),
          uf: municipality["regiao-imediata"]["regiao-intermediaria"].UF.sigla,
          latitude: centroid.latitude,
          longitude: centroid.longitude,
        };
      },
    )
  ).filter((record): record is GeoMunicipalityRecord => record !== null);

  skipped.sort((a, b) => a.ibgeCode.localeCompare(b.ibgeCode));
  return { states: stateRecords, municipalities: municipalityRecords, skipped };
}
