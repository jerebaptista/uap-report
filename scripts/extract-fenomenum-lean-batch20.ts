import fs from "fs";
import path from "path";
import type { FenomenumQueueFile, LeanCaseInventory } from "../lib/ingest/types";

const QUEUE_PATH = path.join("tmp", "ingest", "fenomenum-queue.json");
const BATCH_PATH = path.join("tmp", "ingest", "fenomenum-batch20.json");
const SCRAPE_DIR = path.join("tmp", "ingest", "scrapes");

function slugFromUrl(url: string) {
  return url.replace(/\/$/, "").split("/").pop()!;
}

const now = new Date().toISOString();

/** Extrações manuais (agente) — só o que o texto oferece; estado só UF. */
const EXTRACTED: Record<
  string,
  Omit<LeanCaseInventory, "sourceUrl" | "updatedAt" | "country" | "latitude" | "longitude" | "city" | "locationName">
> = {
  "39-anos-da-noite-oficial-temos-muito-a-descobrir-e-entender": {
    name: "Noite Oficial dos OVNIs",
    slug: "noite-oficial-dos-ovnis-1986",
    occurrenceDate: "1986-05-19",
    timeOfDayHour: null,
    timeNote: "manifestação de cerca de 3 horas (hora inicial não precisada no texto)",
    state: null,
    confidence: 0.85,
    extractionNotes:
      "Ocorrência multiestado (São Paulo, Rio de Janeiro e Goiás). Estado deixado em branco. Data clássica 19/05/1986 citada pelo aniversário de 39 anos em 2025.",
    status: "lean_extracted",
  },
  "a-forca-aerea-brasileira-e-os-ufos": {
    name: "A Força Aérea Brasileira e os UFOs",
    slug: "a-forca-aerea-brasileira-e-os-ufos",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: null,
    confidence: 0.3,
    extractionNotes: "Artigo geral/histórico; sem ocorrência única com data/hora/estado.",
    status: "lean_extracted",
  },
  "abducao-em-maringa-pr": {
    name: "Abdução em Maringá (PR)",
    slug: "abducao-em-maringa-pr-1979",
    occurrenceDate: "1979-04-13",
    timeOfDayHour: 23,
    timeNote: "das ~23h às ~1:30; sexta-feira 13, abril/1979 (semana santa)",
    state: "PR",
    confidence: 0.9,
    extractionNotes: "Texto: Jardim Alvorada, Maringá (PR). Dia 13 inferido de 'sexta-feira 13' em abril/1979.",
    status: "lean_extracted",
  },
  "abducao-em-niteroi": {
    name: "Abdução em Niterói",
    slug: "abducao-em-niteroi-1956",
    occurrenceDate: "1956-09",
    timeOfDayHour: 11,
    timeNote: "dia 10 ou 11/09/1956; das ~11h às ~16:30",
    state: "RJ",
    confidence: 0.85,
    extractionNotes: "Data do dia ambígua (10 ou 11); mês/ano firmes. Local: Praia do Saco de São Francisco, Niterói.",
    status: "lean_extracted",
  },
  "avistamento-em-itiquira-go": {
    name: "Avistamento em Itiquira (GO)",
    slug: "avistamento-em-itiquira-go-1977",
    occurrenceDate: "1977-02-19",
    timeOfDayHour: 19,
    timeNote: "por volta das 19h; sábado de carnaval",
    state: "GO",
    confidence: 0.9,
    extractionNotes: "Texto: '19 de fevereiro ultimo' com nota editorial ano 1977.",
    status: "lean_extracted",
  },
  "avistamento-em-sidrolandia-ms": {
    name: "Avistamento em Sidrolândia (MS)",
    slug: "avistamento-em-sidrolandia-ms-1973",
    occurrenceDate: "1973-12-19",
    timeOfDayHour: 21,
    timeNote: "por volta das 21h",
    state: "MS",
    confidence: 0.85,
    extractionNotes:
      "Título/texto: Sidrolândia (MS). Há menção isolada '60 km de Sidrolândia (MT)' — tratado como tipo; UF do município é MS.",
    status: "lean_extracted",
  },
  "caso-chupa-chupa-e-operacao-prato": {
    name: "Caso Chupa-Chupa e Operação Prato",
    slug: "caso-chupa-chupa-e-operacao-prato",
    occurrenceDate: "1977",
    timeOfDayHour: null,
    timeNote: "ocorrências noturnas (hora não única)",
    state: null,
    confidence: 0.7,
    extractionNotes:
      "Onda multiestado (PA, AM, MA, PI) 1977–1979. Estado em branco. Há typo no texto citando 1997 na Ilha dos Caranguejos — evento conhecido é 1977.",
    status: "lean_extracted",
  },
  "caso-varginha-sob-a-otica-dos-bastidores": {
    name: "Caso Varginha",
    slug: "caso-varginha-1996",
    occurrenceDate: "1996-01-20",
    timeOfDayHour: null,
    timeNote: null,
    state: "MG",
    confidence: 0.9,
    extractionNotes: "Artigo de bastidores; data 20.01.96 citada. Hora do episódio principal não precisada neste texto.",
    status: "lean_extracted",
  },
  "caso-varginha-sob-a-otica-dos-holofotes": {
    name: "Caso Varginha",
    slug: "caso-varginha-1996",
    occurrenceDate: "1996-01-20",
    timeOfDayHour: null,
    timeNote: null,
    state: "MG",
    confidence: 0.85,
    extractionNotes: "Mesmo caso que caso-varginha / bastidores — página irmã. Hora não precisada no trecho.",
    status: "lean_extracted",
  },
  "caso-varginha": {
    name: "Caso Varginha",
    slug: "caso-varginha-1996",
    occurrenceDate: "1996-01-20",
    timeOfDayHour: null,
    timeNote: null,
    state: "MG",
    confidence: 0.9,
    extractionNotes: "Página principal do caso; data 20/01/1996. Hora não extraída do trecho disponível.",
    status: "lean_extracted",
  },
  "chupa-chupa1": {
    name: "Morte na Ilha do Caranguejo",
    slug: "ilha-do-caranguejo-1977",
    occurrenceDate: "1977-04-25",
    timeOfDayHour: null,
    timeNote: "noite de 25/04/1977; ferimentos antes da meia-noite; descoberta ~05h",
    state: "MA",
    confidence: 0.9,
    extractionNotes: "Ilha do Caranguejo, Baía de São Marcos (MA). Pescadores de São Luís.",
    status: "lean_extracted",
  },
  "chupa-chupa10": {
    name: "Depoimentos de Testemunhas do Chupa-Chupa",
    slug: "chupa-chupa-depoimentos",
    occurrenceDate: "1977",
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.5,
    extractionNotes: "Compilação de depoimentos (onda 1977+); não é ocorrência única. Contexto Pará/Colares.",
    status: "lean_extracted",
  },
  "chupa-chupa11": {
    name: "Reportagens de Jornal sobre o Chupa-Chupa",
    slug: "chupa-chupa-reportagens-11",
    occurrenceDate: "1977",
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.5,
    extractionNotes: "Página de índice/reportagens; sem ocorrência única com hora.",
    status: "lean_extracted",
  },
  "chupa-chupa12": {
    name: "Entrevista com o Dr. Daniel Rebisso Giese",
    slug: "entrevista-daniel-rebisso-giese",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.4,
    extractionNotes: "Entrevista (meta), não registro de avistamento. Contexto Belém/PA / chupa-chupa.",
    status: "lean_extracted",
  },
  "chupa-chupa13": {
    name: "Entrevista com Dra. Wellaide Cecim Carvalho",
    slug: "entrevista-wellaide-cecim-carvalho",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.4,
    extractionNotes: "Entrevista (meta). Contexto Colares/Belém (PA).",
    status: "lean_extracted",
  },
  "chupa-chupa14": {
    name: "Entrevista com o Coronel Hollanda",
    slug: "entrevista-coronel-hollanda",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.4,
    extractionNotes: "Entrevista (meta). Operação Prato no Pará (set–dez/1977 citada).",
    status: "lean_extracted",
  },
  "chupa-chupa15": {
    name: "Entrevista com o Jornalista Carlos Mendes",
    slug: "entrevista-carlos-mendes",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.4,
    extractionNotes: "Entrevista (meta). Cobertura Colares (PA).",
    status: "lean_extracted",
  },
  "chupa-chupa16": {
    name: "Entrevista com o piloto Ubiratan Pinón Frias",
    slug: "entrevista-ubiratan-pinon-frias",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.4,
    extractionNotes: "Entrevista (meta) sobre Operação Prato / litoral do Pará.",
    status: "lean_extracted",
  },
  "chupa-chupa17": {
    name: "Colares ontem, hoje e sempre",
    slug: "colares-chupa-chupa-continuidade",
    occurrenceDate: "1977",
    timeOfDayHour: null,
    timeNote: null,
    state: "PA",
    confidence: 0.65,
    extractionNotes:
      "Artigo sobre onda em Colares (PA) a partir de abr/1977 e continuidade; sem evento único data+hora.",
    status: "lean_extracted",
  },
  "chupa-chupa18": {
    name: "Filmes e Documentários sobre a Operação Prato",
    slug: "filmes-documentarios-operacao-prato",
    occurrenceDate: null,
    timeOfDayHour: null,
    timeNote: null,
    state: null,
    confidence: 0.2,
    extractionNotes: "Página de mídia/índice; sem ocorrência observacional.",
    status: "lean_extracted",
  },
};

function main() {
  const batch = JSON.parse(fs.readFileSync(BATCH_PATH, "utf8")) as Array<{
    url: string;
    waybackUrl?: string;
  }>;
  const q = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")) as FenomenumQueueFile;

  const inventory: LeanCaseInventory[] = [];

  for (const item of batch) {
    const slug = slugFromUrl(item.url);
    const ex = EXTRACTED[slug];
    if (!ex) throw new Error(`Sem extração para ${slug}`);

    const row: LeanCaseInventory = {
      sourceUrl: item.url,
      name: ex.name,
      slug: ex.slug,
      occurrenceDate: ex.occurrenceDate,
      timeOfDayHour: ex.timeOfDayHour,
      timeNote: ex.timeNote,
      locationName: null,
      city: null,
      state: ex.state,
      country: "BR",
      latitude: null,
      longitude: null,
      confidence: ex.confidence,
      extractionNotes: ex.extractionNotes,
      status: ex.status,
      updatedAt: now,
    };
    inventory.push(row);

    const urlRow = q.urls.find((u) => u.url === item.url);
    if (urlRow) urlRow.status = "lean_extracted";
  }

  // merge inventory by sourceUrl
  const byUrl = new Map(q.inventory.map((i) => [i.sourceUrl, i] as const));
  for (const row of inventory) byUrl.set(row.sourceUrl, row);
  q.inventory = [...byUrl.values()];
  q.updatedAt = now;
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(q, null, 2), "utf8");

  const summaryPath = path.join("tmp", "ingest", "fenomenum-lean-batch20.json");
  fs.writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        generatedAt: now,
        count: inventory.length,
        items: inventory.map((i) => ({
          name: i.name,
          state: i.state,
          occurrenceDate: i.occurrenceDate,
          timeOfDayHour: i.timeOfDayHour,
          timeNote: i.timeNote,
          sourceUrl: i.sourceUrl,
          confidence: i.confidence,
          extractionNotes: i.extractionNotes,
        })),
      },
      null,
      2
    ),
    "utf8"
  );

  console.log(
    inventory
      .map(
        (i) =>
          `${i.name} | UF=${i.state ?? "—"} | data=${i.occurrenceDate ?? "—"} | hora=${
            i.timeOfDayHour ?? "—"
          }${i.timeNote ? ` (${i.timeNote})` : ""}`
      )
      .join("\n")
  );
  console.log(`\nOK ${inventory.length} → ${summaryPath}`);
}

main();
