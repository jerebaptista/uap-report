/**
 * Seed de casos mínimos para teste de mapa + heatmap.
 *
 * Uso:
 *   npm run seed:map-test
 *   npm run seed:map-test -- 15
 */

import { prisma } from "../lib/db";

const PREFIX = "[TEST MAP]";

type TestCaseInput = {
  name: string;
  date: string;
  datePrecision: "exact" | "month";
  latitude: number;
  longitude: number;
};

const CASES: TestCaseInput[] = [
  { name: "Caso Mario Restier", date: "1949-12-04", datePrecision: "exact", latitude: -22.54379837958994, longitude: -44.156581748588735 },
  { name: "Caso Jose Higgins", date: "1947-07-23", datePrecision: "exact", latitude: -24.314938288111225, longitude: -52.55909914976576 },
  { name: "Caso Joao Prestes", date: "1946-03-04", datePrecision: "exact", latitude: -23.435786433577444, longitude: -47.07710381031661 },
  { name: "Caso da Ilha de Trindade", date: "1958-01-16", datePrecision: "exact", latitude: -20.509909098938092, longitude: -29.32812146852823 },
  { name: "Caso Pedro Zilli", date: "1957-11-18", datePrecision: "exact", latitude: -28.639384638871835, longitude: -49.40677299653347 },
  { name: "Caso do Forte de Itaipu", date: "1957-11-03", datePrecision: "exact", latitude: -24.029478683026987, longitude: -46.398387696449284 },
  { name: "Caso da Lagoa Negra", date: "1958-01", datePrecision: "month", latitude: -30.371170589307823, longitude: -50.97776467866104 },
  { name: "Caso Antonio Villas-Boas", date: "1957-10-15", datePrecision: "exact", latitude: -19.85044145849763, longitude: -49.771460852323365 },
  { name: "Caso de Ubatuba", date: "1957-09", datePrecision: "month", latitude: -23.486950131024255, longitude: -45.07367452306576 },
  { name: "Caso Lanca-chamas", date: "1956-09", datePrecision: "month", latitude: -22.9099892956889, longitude: -47.05691719954542 },
  { name: "Caso de Ceres - Quebra Coco", date: "1957-10-10", datePrecision: "exact", latitude: -15.05477042476641, longitude: -49.65247369457839 },
  { name: "Caso de abducao em Niteroi", date: "1956-09-10", datePrecision: "exact", latitude: -22.918001041569124, longitude: -43.0944079478385 },
  { name: "Caso Joao de Freitas Guimaraes", date: "1956-07-16", datePrecision: "exact", latitude: -23.640313573293266, longitude: -45.42173871772812 },
  { name: "Caso Varginha", date: "1996-01-20", datePrecision: "exact", latitude: -21.56830109652029, longitude: -45.43407295253875 },
  { name: "Caso da Ilha do Caranguejo", date: "1977-04", datePrecision: "month", latitude: -2.7939618964006523, longitude: -44.51321367608956 },
];

function compact(date: string): string {
  return date.replace(/-/g, "");
}

function buildRow(i: number, c: TestCaseInput) {
  const title = `${PREFIX} ${c.name}`;
  const slug = `test-map-${compact(c.date)}-${i + 1}`;
  const date = c.datePrecision === "month" ? `${c.date}-15` : c.date;
  const year = Number(c.date.slice(0, 4));
  const month = Number(c.date.slice(5, 7));
  const day = c.datePrecision === "exact" ? Number(c.date.slice(8, 10)) : null;
  return {
    id: `test-map-${i + 1}-${compact(c.date)}`,
    slug,
    title,
    date,
    year,
    datePrecision: c.datePrecision,
    month,
    day,
    latitude: c.latitude,
    longitude: c.longitude,
    locationName: c.name,
  };
}

async function main() {
  const requested = Number(process.argv[2] ?? CASES.length);
  const count = Number.isFinite(requested) && requested > 0 ? Math.min(Math.floor(requested), CASES.length) : CASES.length;

  console.log(`Criando ${count} casos de teste (prefixo: ${PREFIX})...`);
  for (let i = 0; i < count; i++) {
    const row = buildRow(i, CASES[i]!);
    await prisma.$executeRaw`
      insert into "Case" (
        "id","slug","title","country","date","year","datePrecision","month","day",
        "latitude","longitude","locationName",
        "phenomenonType","environmentType","credibilityType",
        "witnessCount","hasOfficialInvestigation","hasRadarData","hasPhotoVideo",
        "updatedAt","publishedAt"
      ) values (
        ${row.id}, ${row.slug}, ${row.title}, 'BR', ${new Date(`${row.date}T12:00:00Z`)}, ${row.year}, ${row.datePrecision}, ${row.month}, ${row.day},
        ${row.latitude}, ${row.longitude}, ${row.locationName},
        'nave','urbano','testemunha_civil',
        0,false,false,false,
        now(), now()
      )
      on conflict ("slug") do update set
        "title" = excluded."title",
        "date" = excluded."date",
        "year" = excluded."year",
        "datePrecision" = excluded."datePrecision",
        "month" = excluded."month",
        "day" = excluded."day",
        "latitude" = excluded."latitude",
        "longitude" = excluded."longitude",
        "locationName" = excluded."locationName",
        "updatedAt" = now(),
        "publishedAt" = excluded."publishedAt"
    `;
    console.log(`- ok: ${row.slug}`);
  }
  console.log("Pronto. Abra / e /estatisticas para validar mapa + heatmap.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
