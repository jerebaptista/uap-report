/**
 * Heurísticas determinísticas para lean (UF, data, hora).
 * Não inventa: só preenche o que o texto deixa claro.
 */

const MONTHS: Record<string, string> = {
  janeiro: "01",
  fevereiro: "02",
  marco: "03",
  março: "03",
  abril: "04",
  maio: "05",
  junho: "06",
  julho: "07",
  agosto: "08",
  setembro: "09",
  outubro: "10",
  novembro: "11",
  dezembro: "12",
};

const UF_SET = new Set([
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
]);

const STATE_NAME_TO_UF: Record<string, string> = {
  acre: "AC",
  alagoas: "AL",
  amapa: "AP",
  amapá: "AP",
  amazonas: "AM",
  bahia: "BA",
  ceara: "CE",
  ceará: "CE",
  "distrito federal": "DF",
  "espirito santo": "ES",
  "espírito santo": "ES",
  goias: "GO",
  goiás: "GO",
  maranhao: "MA",
  maranhão: "MA",
  "mato grosso": "MT",
  "mato grosso do sul": "MS",
  "minas gerais": "MG",
  pará: "PA",
  paraiba: "PB",
  paraíba: "PB",
  parana: "PR",
  paraná: "PR",
  pernambuco: "PE",
  piaui: "PI",
  piauí: "PI",
  "rio de janeiro": "RJ",
  "rio grande do norte": "RN",
  "rio grande do sul": "RS",
  rondonia: "RO",
  rondônia: "RO",
  roraima: "RR",
  "santa catarina": "SC",
  "sao paulo": "SP",
  "são paulo": "SP",
  sergipe: "SE",
  tocantins: "TO",
};

export interface LeanHeuristicResult {
  state: string | null;
  occurrenceDate: string | null;
  timeOfDayHour: number | null;
  timeNote: string | null;
  confidence: number;
  notes: string[];
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

export function extractStateHeuristic(title: string, text: string, url = ""): string | null {
  const paren = title.match(/\(([A-Z]{2})\)/);
  if (paren && UF_SET.has(paren[1]!)) return paren[1]!;

  const slugUf = url.match(/-([a-z]{2})\/?$/i);
  if (slugUf) {
    const uf = slugUf[1]!.toUpperCase();
    if (UF_SET.has(uf)) return uf;
  }

  // NÃO usar "para" sem acento — colide com a preposição PT.
  for (const [name, uf] of Object.entries(STATE_NAME_TO_UF)) {
    if (name === "para") continue;
    if (new RegExp(`\\b${name}\\b`, "i").test(title)) return uf;
  }
  if (/\bestado do par[aá]\b|\bpar[aá]\s*\(/i.test(title)) return "PA";

  // Multiestado explícito → null
  if (/\bestados?\s+de\b.+\be\b.+\be\b/i.test(text.slice(0, 600))) {
    return null;
  }

  const head = text.slice(0, 1200);
  for (const [name, uf] of Object.entries(STATE_NAME_TO_UF)) {
    if (name === "para") {
      if (/\bestado do par[aá]\b/i.test(head) || (/\bpar[aá]\b/i.test(head) && /\b(bel[eé]m|colares|amaz[oô]n)/i.test(head))) {
        return "PA";
      }
      continue;
    }
    if (new RegExp(`\\b${name}\\b`, "i").test(head)) return uf;
  }

  // Sigla UF só com contexto (evita PA solto / iniciais)
  const contextualUf = head.match(
    /\b(?:estado\s+d[oea]\s+|munic[ií]pio\s+d[oea]\s+.{0,40}?|\()(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\)/
  );
  if (contextualUf && UF_SET.has(contextualUf[1]!)) return contextualUf[1]!;

  // Cidades comuns no título/início
  const cityMap: Array<[RegExp, string]> = [
    [/\bmirassol\b/i, "SP"],
    [/\bpelotas\b/i, "RS"],
    [/\bvarginha\b/i, "MG"],
    [/\bmaring[aá]\b/i, "PR"],
    [/\bniter[oó]i\b/i, "RJ"],
    [/\bitiquira\b/i, "GO"],
    [/\bsidrol[aâ]ndia\b/i, "MS"],
    [/\bcolares\b/i, "PA"],
    [/\bs[aã]o\s+lu[ií]s\b/i, "MA"],
  ];
  const cityBlob = `${title}\n${head}`;
  for (const [re, uf] of cityMap) {
    if (re.test(cityBlob)) return uf;
  }

  return null;
}

export function extractDateHeuristic(text: string, title = ""): string | null {
  const blob = `${title}\n${text.slice(0, 3500)}`;

  // 20.01.96 / 20/01/1996
  const dmy = blob.match(
    /\b(\d{1,2})[./](\d{1,2})[./](\d{2,4})\b/
  );
  if (dmy) {
    let y = Number(dmy[3]);
    if (y < 100) y += y >= 50 ? 1900 : 2000;
    const m = dmy[2]!.padStart(2, "0");
    const d = dmy[1]!.padStart(2, "0");
    if (y >= 1900 && y <= 2100) return `${y}-${m}-${d}`;
  }

  // 19 de fevereiro de 1977 / 19 de fevereiro ultimo
  const long = blob.match(
    /\b(\d{1,2})\s+de\s+(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+(?:de\s+|ultimo\s*\(?\s*n\.?\s*e\.?[^)]*ano\s+de\s+)?)(\d{4})?/i
  );
  if (long) {
    const monKey = norm(long[2]!).replace("ç", "c");
    const mon = MONTHS[monKey] || MONTHS[long[2]!.toLowerCase()];
    const year = long[3];
    if (mon && year) {
      return `${year}-${mon}-${long[1]!.padStart(2, "0")}`;
    }
    if (mon && !year) {
      // procura ano perto
      const near = blob.slice(0, (long.index ?? 0) + 120).match(/\b(19|20)\d{2}\b/g);
      const y2 = near?.[near.length - 1];
      if (y2) return `${y2}-${mon}-${long[1]!.padStart(2, "0")}`;
    }
  }

  // mês/ano: setembro de 1956
  const my = blob.match(
    /\b(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})\b/i
  );
  if (my) {
    const monKey = norm(my[1]!);
    const mon = MONTHS[monKey];
    if (mon) return `${my[2]}-${mon}`;
  }

  // só ano com âncora de ocorrência
  const yearOnly = blob.match(
    /\b(?:ocorrido em|ocorreu em|no ano de|em)\s+(\d{4})\b/i
  );
  if (yearOnly) return yearOnly[1]!;

  return null;
}

export function extractTimeHeuristic(text: string): {
  hour: number | null;
  note: string | null;
} {
  const head = text.slice(0, 3500);

  const range = head.match(
    /(?:das?|entre)\s+(?:~|por volta das?\s*)?(\d{1,2})\s*(?:hrs?|h|:00)?\s*(?:à|a|às|as|-|–)\s*(?:~|por volta das?\s*)?(\d{1,2})/i
  );
  if (range) {
    const h = Number(range[1]);
    if (h >= 0 && h <= 23) {
      return {
        hour: h,
        note: `das ~${range[1]}h às ~${range[2]}h`,
      };
    }
  }

  const approx = head.match(
    /(?:por volta das?|às?|as)\s+(\d{1,2})\s*(?:hrs?|h|:00|horas)?\b/i
  );
  if (approx) {
    const h = Number(approx[1]);
    if (h >= 0 && h <= 23) {
      return {
        hour: h,
        note: /por volta/i.test(approx[0]) ? `por volta das ${h}h` : null,
      };
    }
  }

  if (/\b(meia[-\s]?noite|00h|0h)\b/i.test(head)) {
    return { hour: 0, note: "meia-noite / ~00h" };
  }

  if (/\b(madrugada|durante a noite|à noite|a noite)\b/i.test(head) && !approx) {
    return { hour: null, note: "noite (hora não precisada)" };
  }

  return { hour: null, note: null };
}

export function extractLeanHeuristics(input: {
  url: string;
  title: string;
  text: string;
}): LeanHeuristicResult {
  const notes: string[] = [];
  const state = extractStateHeuristic(input.title, input.text, input.url);
  const occurrenceDate = extractDateHeuristic(input.text, input.title);
  const time = extractTimeHeuristic(input.text);

  let confidence = 0.35;
  if (state) confidence += 0.2;
  if (occurrenceDate) {
    confidence += occurrenceDate.length === 10 ? 0.25 : occurrenceDate.length === 7 ? 0.15 : 0.08;
  }
  if (time.hour != null) confidence += 0.15;
  else if (time.note) confidence += 0.05;

  if (!state) notes.push("UF não resolvida (multiestado ou ausente)");
  if (!occurrenceDate) notes.push("data não resolvida");
  if (time.hour == null && !time.note) notes.push("hora ausente");

  return {
    state,
    occurrenceDate,
    timeOfDayHour: time.hour,
    timeNote: time.note,
    confidence: Math.min(0.95, confidence),
    notes,
  };
}
