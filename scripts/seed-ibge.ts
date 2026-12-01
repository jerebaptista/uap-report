import "dotenv/config";

import { Client } from "pg";

import { fetchIbgeGazetteer } from "../src/geo/ibge-source";

const MAX_SKIPPED_RATIO = 0.01;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to seed the IBGE gazetteer.");
  }

  const gazetteer = await fetchIbgeGazetteer();
  for (const { ibgeCode, name, reason } of gazetteer.skipped) {
    console.warn(`Skipped ${ibgeCode} ${name}: IBGE has no centroid (${reason}).`);
  }
  const total = gazetteer.municipalities.length + gazetteer.skipped.length;
  if (gazetteer.skipped.length > total * MAX_SKIPPED_RATIO) {
    throw new Error(
      `${gazetteer.skipped.length} of ${total} municipalities had no centroid; refusing a partial seed.`,
    );
  }
  console.log(
    `Fetched ${gazetteer.states.length} states and ${gazetteer.municipalities.length} municipalities from IBGE.`,
  );

  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO geo_states_br (ibge_code, abbreviation, name, name_normalized, centroid)
       SELECT code, abbreviation, name, name_normalized,
              ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::float8[], $6::float8[])
         AS t(code, abbreviation, name, name_normalized, latitude, longitude)
       ON CONFLICT (ibge_code) DO UPDATE SET
         abbreviation = EXCLUDED.abbreviation,
         name = EXCLUDED.name,
         name_normalized = EXCLUDED.name_normalized,
         centroid = EXCLUDED.centroid`,
      [
        gazetteer.states.map((row) => row.ibgeCode),
        gazetteer.states.map((row) => row.abbreviation),
        gazetteer.states.map((row) => row.name),
        gazetteer.states.map((row) => row.nameNormalized),
        gazetteer.states.map((row) => row.latitude),
        gazetteer.states.map((row) => row.longitude),
      ],
    );
    await client.query(
      `INSERT INTO geo_municipalities_br (ibge_code, name, name_normalized, uf, centroid)
       SELECT code, name, name_normalized, uf,
              ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::float8[], $6::float8[])
         AS t(code, name, name_normalized, uf, latitude, longitude)
       ON CONFLICT (ibge_code) DO UPDATE SET
         name = EXCLUDED.name,
         name_normalized = EXCLUDED.name_normalized,
         uf = EXCLUDED.uf,
         centroid = EXCLUDED.centroid`,
      [
        gazetteer.municipalities.map((row) => row.ibgeCode),
        gazetteer.municipalities.map((row) => row.name),
        gazetteer.municipalities.map((row) => row.nameNormalized),
        gazetteer.municipalities.map((row) => row.uf),
        gazetteer.municipalities.map((row) => row.latitude),
        gazetteer.municipalities.map((row) => row.longitude),
      ],
    );
    await client.query("COMMIT");
    console.log("IBGE gazetteer seeded.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
