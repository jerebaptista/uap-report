/**
 * Sincroniza os casos com localização do projeto para um dataset no Mapbox.
 * Assim os dados aparecem no Mapbox Studio e podem ser editados lá.
 *
 * Uso: npm run sync-mapbox
 * Env: MAPBOX_USERNAME, MAPBOX_SECRET_ACCESS_TOKEN, opcional MAPBOX_DATASET_ID ou MAPBOX_DATASET_NAME
 *
 * Token precisa dos scopes: datasets:list, datasets:read, datasets:write
 * Crie em: https://account.mapbox.com/access-tokens/
 */

import { config } from "dotenv";

config({ path: ".env" });

const DATASET_ID = process.env.MAPBOX_DATASET_ID;
const DATASET_NAME = process.env.MAPBOX_DATASET_NAME ?? "Casos UAP";
const USERNAME = process.env.MAPBOX_USERNAME;
const TOKEN = process.env.MAPBOX_SECRET_ACCESS_TOKEN ?? process.env.MAPBOX_DATASET_ACCESS_TOKEN;
const BASE = "https://api.mapbox.com/datasets/v1";

if (!USERNAME || !TOKEN) {
  console.error(
    "Defina MAPBOX_USERNAME e MAPBOX_SECRET_ACCESS_TOKEN (ou MAPBOX_DATASET_ACCESS_TOKEN) no .env"
  );
  process.exit(1);
}

type CaseMapItem = {
  slug: string;
  title: string;
  year: number;
  latitude: number;
  longitude: number;
  locationName: string | null;
  dateDisplay: string;
  metaTitle: string;
  metaDescription: string | null;
  heroImageUrl: string | null;
  hynekScale: string | null;
};

type PointFeature = {
  type: "Feature";
  id: string;
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: Record<string, unknown>;
};

function toGeoJSONFeature(c: CaseMapItem): PointFeature {
  return {
    type: "Feature",
    id: c.slug,
    geometry: {
      type: "Point",
      coordinates: [c.longitude, c.latitude],
    },
    properties: {
      slug: c.slug,
      title: c.title,
      year: c.year,
      locationName: c.locationName ?? undefined,
      dateDisplay: c.dateDisplay,
      metaTitle: c.metaTitle,
      metaDescription: c.metaDescription ?? undefined,
      hynekScale: c.hynekScale ?? undefined,
    },
  };
}

async function api<T>(
  path: string,
  opts?: { method?: string; body?: string }
): Promise<T> {
  const url = `${BASE}${path}${path.includes("?") ? "&" : "?"}access_token=${TOKEN}`;
  const res = await fetch(url, {
    method: opts?.method ?? "GET",
    headers: opts?.body ? { "Content-Type": "application/json" } : undefined,
    body: opts?.body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Mapbox API ${res.status}: ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

type DatasetMeta = { id: string; name: string };

async function getOrCreateDataset(): Promise<string> {
  const list = await api<DatasetMeta[]>(`/${USERNAME}`);
  const found = list.find((d) => d.name === DATASET_NAME);
  if (found) {
    console.log("Dataset existente:", found.name, "id:", found.id);
    return found.id;
  }
  const created = await api<DatasetMeta>(`/${USERNAME}`, {
    method: "POST",
    body: JSON.stringify({
      name: DATASET_NAME,
      description: "Casos UAP com localização — sincronizado pelo projeto",
    }),
  });
  console.log("Dataset criado:", created.name, "id:", created.id);
  return created.id;
}

async function putFeature(
  datasetId: string,
  featureId: string,
  feature: PointFeature
): Promise<void> {
  await api(
    `/${USERNAME}/${datasetId}/features/${encodeURIComponent(featureId)}`,
    {
      method: "PUT",
      body: JSON.stringify(feature),
    }
  );
}

async function main() {
  const mod = await import("../app/casos/[slug]/data/index");
  const cases = mod.getCasesForMap() as CaseMapItem[];
  if (cases.length === 0) {
    console.log("Nenhum caso com coordenadas para sincronizar.");
    return;
  }

  const datasetId = DATASET_ID ?? (await getOrCreateDataset());
  if (DATASET_ID) console.log("Usando dataset ID:", datasetId);
  console.log("Enviando", cases.length, "caso(s)...");

  for (const c of cases) {
    const feature = toGeoJSONFeature(c);
    await putFeature(datasetId, c.slug, feature);
    console.log("  ", c.slug);
    await new Promise((r) => setTimeout(r, 100));
  }

  console.log("Pronto. Abra o dataset no Mapbox Studio:");
  console.log("  https://studio.mapbox.com/datasets/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
