/**
 * Blog automático: (1) seleção de pauta via OpenAI + (2) artigo com a notícia escolhida.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import OpenAI from "openai";
import type { BlogPost, BlogSource } from "../types/blog-post";
import { resolvePublisherUrl } from "../lib/resolve-publisher-url";

const POSTS_DIR = path.join(process.cwd(), "content", "blog", "posts");

const DEFAULT_RSS =
  "https://news.google.com/rss/search?q=OVNI+OR+UFO+OR+UAP+Brasil&hl=pt-BR&gl=BR&ceid=BR:pt-419";

const KEYWORD_RE =
  /ovni|ufo|\buap\b|objeto\s+voador|n[aã]o\s+identificado|fen[oô]meno\s+a[eé]reo|luz\s+misteriosa|avistamento|objeto\s+no\s+c[eé]u|extraterrestre|nave|disco\s+voador/i;

const PREFER_DAYS = 15;
const MAX_DAYS = 30;

/** Fase 1 — editor-chefe (saída JSON para o pipeline). */
const EDITOR_SELECTION_CORE = `És editor-chefe de um portal de ufologia (UAP Report).

A lista de notícias chega em TRÊS blocos (quando existirem):
- JANELA A: publicadas há no máximo ${PREFER_DAYS} dias — ORDENADAS da mais recente para a mais antiga.
- JANELA B: entre ${PREFER_DAYS + 1} e ${MAX_DAYS} dias — mesma ordem (mais nova primeiro).
- Itens sem data no RSS: última prioridade.

REGRA DE RECÊNCIA (obrigatória):
1) Percorre as notícias pela ORDEM apresentada (número 1 = mais recente dentro da sua janela).
2) A tua escolha DEVE privilegiar sempre a notícia mais recente que cumpra critérios de pauta.
3) Só podes escolher da JANELA B se NENHUMA notícia da JANELA A for pauta válida (relevante para UAP/OVNI, não duplicada, não lixo). Nesse caso, explica em explicacao_janela.
4) Só recorres a itens sem data se A e B não derem pauta aceitável.

ANTI-DUPLICAÇÃO FORTE:
- Compara o FACTO CENTRAL de cada candidata com TODOS os posts já publicados (título, slug, excerto).
- É duplicado se for o MESMO ACONTECIMENTO ou a MESMA HISTÓRIA, ainda que outro veículo, outro ângulo ou outra manchete (ex.: "OVNI em Curitiba" vs "Luzes no céu na capital paranaense"; "26 casos" no CNN e no G1 sobre o mesmo dossiê).
- Se já coberto no blog, NÃO escolhas — passa à notícia seguinte na ordem de recência.

IDIOMA: prioriza pt-BR; depois EN/ES. Brasil/América Latina antes de internacional salvo relevância muito alta.

A notícia escolhida deve relacionar-se com UAP/OVNI (não ficção, filmes, memes, ciência genérica sem UAP).

CRITÉRIOS: relevância ufológica, fonte minimamente credível, potencial de artigo.

SCORE 0–10 após escolha.

URL DA MATÉRIA NO SITE DO VEÍCULO (para a fase de redação):
- "url_original_matéria" pode ser a homepage do portal (ex.: g1.globo.com/) — nesse caso NÃO copies para selected_original_url (usa null); o sistema resolve o link real.
- Se for URL com path de artigo (slug, /noticia/, ano na URL), copia EXACTAMENTE para selected_original_url.
- Se "não consta", tenta https explícito no resumo (página da matéria, não Google); senão null. Nunca inventes URLs.

Devolve JSON com selected_link igual a um "link" da lista OU selected_index (1 = primeira notícia na ordem global).`;

const SELECTION_JSON_RULES = `
SAÍDA: um único objeto JSON (sem markdown), chaves:
{
  "selected_link": string,
  "selected_index": number (1-based na lista numerada global),
  "resumo_escolha": string,
  "tema": string,
  "nivel_relevancia": "Alta" | "Média" | "Baixa",
  "score_prioridade": number (0-10),
  "motivo_classificacao": string,
  "ja_abordado_blog": boolean,
  "relacao_post_anterior": string | null,
  "decisao_final": string,
  "usou_janela_16_30_dias": boolean (true se a escolha veio só da JANELA B ou sem data),
  "explicacao_janela": string | null (se usou B ou sem data, por que A falhou),
  "selected_original_url": string | null (URL matéria no site original; ver instruções acima)
}`;

/**
 * Prompt default da fase 2 (redação). Variáveis tema/score/relevância vão no user message.
 * Override: BLOG_OPENAI_SYSTEM_PROMPT (mantém anexo JSON no final).
 */
const ARTICLE_JOURNALIST_DEFAULT = `És jornalista especializado em ufologia e fenómenos aéreos não identificados (UAP).

Tarefa: com base na NOTÍCIA BASE e no CONTEXTO DO GARIMPO, gera um artigo original, jornalístico e forte em SEO.

O utilizador indica CONTEXTO DO GARIMPO (tema, score 0–10, relevância Alta/Média/Baixa). Ajusta tom e extensão:
- Alta → mais desenvolvido; Baixa → mais breve e cauteloso.

IMPORTANTE:
- NÃO copies o texto original da notícia.
- NÃO inventes informações. O que não estiver na NOTÍCIA BASE (título + resumo RSS) NÃO é facto.
- RIGOR: não uses números, percentagens, datas ou afirmações oficiais que não apareçam literalmente na base. Se faltar detalhe, diz que o feed não especifica.
- Diferencia factos, relatos e hipóteses. Evita sensacionalismo.
- Português do BRASIL (pt-BR), tom de portal brasileiro (claro, fluido).
- NO CORPO DO TEXTO: sem links markdown e sem bloco/seção "## Fonte". Não escrevas "Segundo o site X..." com link no meio do artigo.

TÍTULOS DE SECÇÃO (##): devem ser ENVOLVENTES e com boa intenção de busca — preparar o leitor para o bloco. PROIBIDO usar rótulos genéricos como: Introdução, Contexto, Conclusão, Resumo, Abertura, Encerramento. Inventa títulos específicos ao caso (local, tipo de fenómeno, ano se constar na base, perguntas naturais). Exemplos de estilo (adapta ao conteúdo): "Luzes no céu de [local]: o que relata a matéria", "O que ainda falta esclarecer neste relato", "UAP e relatos públicos: onde isto se encaixa".

Estrutura sugerida (3 a 6 secções ## com títulos únicos por artigo):
- Primeira secção: gancho factual (quem/o quê/onde, só o que a base permite).
- Meio: desenvolvimento por subtemas (### só se ajudar a leitura).
- Última secção: fecho com tom investigativo; podes terminar com uma pergunta ao leitor ou convite a relatos (sem link de fonte aqui ainda).

CITAÇÃO DA FONTE (obrigatória, só no fim):
- Depois do ÚLTIMO parágrafo, uma linha:
  **Fonte:** [nome do veículo](URL_EXATA_ABAIXO)
- O URL deve ser o link DIRETO desta NOTÍCIA (página do artigo), com path longo/slug (ex.: .../noticia/.../slug). PROIBIDO: homepage do portal (ex.: https://g1.globo.com/, https://www.uol.com.br/), raiz do domínio, ou secção genérica. Usa SEMPRE o valor da linha "URL da matéria (página do artigo)" na NOTÍCIA BASE — copia caractere a caractere. Nunca news.google.com.

Palavras-chave no texto, com naturalidade: ovni, uap, objeto voador não identificado quando couber.

sources (array): no máximo a fonte principal. Em cada item:
- title = nome do portal (campo "Veículo") ou, se vazio, nome curto derivado do domínio da URL (ex.: metropoles.com.br → "Metrópoles") — nunca o título da manchete.
- url = link direto da notícia (mesmo da linha "URL da matéria").

Campos JSON:
- keywords: palavras-chave SEO (5–12), termos que alguém pesquisaria no Google.
- tags: tags SEO curtas (8–15), estilo tópico (ex.: ovni brasil, avistamento 2026, fenômeno aéreo).`;

const ARTICLE_JSON_RULES = `
Responde APENAS com um objeto JSON (sem \`\`\` markdown), chaves:
{
  "meta_title": string (≤60 caracteres, SEO),
  "meta_description": string (≤155, gancho + keywords naturais),
  "h1": string (título editorial forte),
  "slug": string (kebab-case, sem acentos),
  "excerpt": string (1–2 frases),
  "bodyMarkdown": string (## envolventes; **Fonte:** [nome](url = página desta matéria, NÃO homepage)),
  "sources": [ { "title": string (veículo do feed OU nome curto do site pelo domínio; nunca manchete), "url": string (URL da matéria), "publisher"?: string, "publishedAt"?: string } ],
  "keywords": string[] (5–12, SEO / intenção de busca),
  "tags": string[] (8–15, tags SEO curtas, minúsculas onde fizer sentido)
}`;

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1")
    .trim();
}

function stripHtml(html: string): string {
  return decodeXmlEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

export interface RssItemRich {
  title: string;
  /** Link Google News (feed). */
  link: string;
  /** URL da matéria no site do veículo (atributo url em &lt;source&gt; do RSS). */
  sourceArticleUrl?: string;
  pubDate?: string;
  publisher?: string;
  descriptionText?: string;
}

function parseGoogleNewsRss(xml: string): RssItemRich[] {
  const out: RssItemRich[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkM = block.match(/<link>([\s\S]*?)<\/link>/i);
    if (!titleM || !linkM) continue;
    const title = decodeXmlEntities(titleM[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim());
    const link = linkM[1].trim();
    const pubM = block.match(/<pubDate>([^<]*)<\/pubDate>/i);
    const pubDate = pubM?.[1]?.trim();
    const srcBlock = block.match(/<source([^>]*)>([\s\S]*?)<\/source>/i);
    let publisher: string | undefined;
    let sourceArticleUrl: string | undefined;
    if (srcBlock) {
      const urlAttr = srcBlock[1].match(/\burl=["']([^"']+)["']/i);
      if (urlAttr?.[1]) {
        sourceArticleUrl = decodeXmlEntities(urlAttr[1].trim());
      }
      publisher = stripHtml(srcBlock[2]).slice(0, 120) || undefined;
    }
    const descM = block.match(/<description>([\s\S]*?)<\/description>/i);
    let descriptionText: string | undefined;
    if (descM) {
      const raw = descM[1].replace(/<!\[CDATA\[|\]\]>/g, "");
      descriptionText = stripHtml(raw).slice(0, 800) || undefined;
    }
    if (title && link)
      out.push({
        title,
        link,
        sourceArticleUrl,
        pubDate,
        publisher,
        descriptionText,
      });
  }
  return out;
}

function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
}

/** Nome do site a partir do domínio (RSS sem publisher). */
function siteDisplayNameFromUrl(rawUrl: string): string {
  try {
    const host = new URL(rawUrl.trim()).hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host.includes("news.google") || host === "google.com") return "";
    if (host.startsWith("g1.")) return "G1";
    if (host.includes("cnnbrasil")) return "CNN Brasil";
    if (host.startsWith("uol.") || /^uol\.com/.test(host)) return "UOL";
    if (host.includes("folha")) return "Folha";
    if (host.includes("estadao")) return "Estadão";
    if (host.includes("oglobo") || host.includes("o-globo")) return "O Globo";
    if (host.includes("metropoles")) return "Metrópoles";
    if (host.includes("bbc.")) return "BBC";
    if (host.includes("r7.com")) return "R7";
    if (host.includes("ig.com.br") || host.startsWith("ig.")) return "iG";
    if (host.includes(".globo.com")) {
      const sub = host.split(".")[0];
      if (sub && sub !== "g1" && sub.length <= 5)
        return sub.charAt(0).toUpperCase() + sub.slice(1).toLowerCase();
      return "Globo";
    }
    const skip = new Set(["com", "br", "org", "net", "co", "uk", "io"]);
    const segs = host.split(".").filter((x) => x && !skip.has(x));
    const brand = segs[0] || host.split(".")[0];
    if (!brand) return "";
    return brand
      .split(/[-_]/)
      .map((w) =>
        w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
      )
      .join(" ");
  } catch {
    return "";
  }
}

function resolveBlogSourceTitle(
  publisher: string | undefined,
  articleUrl: string,
  fallbackLink: string
): string {
  const p = publisher?.trim();
  if (p) return p;
  const fromArticle = siteDisplayNameFromUrl(articleUrl);
  if (fromArticle) return fromArticle;
  return siteDisplayNameFromUrl(fallbackLink);
}

function todayBrtYmd(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function hasPostForTodayBrt(): boolean {
  if (!fs.existsSync(POSTS_DIR)) return false;
  const ymd = todayBrtYmd();
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".json"));
  for (const f of files) {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(POSTS_DIR, f), "utf8")) as BlogPost;
      const d = new Date(p.publishedAt);
      const postYmd = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
      if (postYmd === ymd) return true;
    } catch {
      /* ignore */
    }
  }
  return false;
}

interface ExistingPostRef {
  slug: string;
  title: string;
  metaTitle?: string;
  excerpt?: string;
}

function loadExistingBlogRefs(): ExistingPostRef[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const out: ExistingPostRef[] = [];
  for (const f of fs.readdirSync(POSTS_DIR).filter((x) => x.endsWith(".json"))) {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(POSTS_DIR, f), "utf8")) as BlogPost;
      const ex = (p.excerpt || p.metaDescription || "").trim().slice(0, 220);
      out.push({
        slug: p.slug,
        title: p.title || p.h1 || "",
        metaTitle: p.metaTitle,
        excerpt: ex || undefined,
      });
    } catch {
      /* skip */
    }
  }
  return out;
}

function parsePubDate(pubDate?: string): Date | null {
  if (!pubDate?.trim()) return null;
  const d = new Date(pubDate);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Só entram notícias com data ≤ MAX_DAYS; ordenação mais recente primeiro por janela. */
function partitionForSelection(items: RssItemRich[]): {
  tier15: RssItemRich[];
  tier30: RssItemRich[];
  undated: RssItemRich[];
  flat: RssItemRich[];
} {
  const now = Date.now();
  const day = 86400000;
  const tier15: RssItemRich[] = [];
  const tier30: RssItemRich[] = [];
  const undated: RssItemRich[] = [];
  for (const it of items) {
    const d = parsePubDate(it.pubDate);
    if (!d) {
      undated.push(it);
      continue;
    }
    const ageDays = (now - d.getTime()) / day;
    if (ageDays < 0) {
      tier15.push(it);
      continue;
    }
    if (ageDays <= PREFER_DAYS) tier15.push(it);
    else if (ageDays <= MAX_DAYS) tier30.push(it);
  }
  const byNewest = (a: RssItemRich, b: RssItemRich) =>
    (parsePubDate(b.pubDate)?.getTime() ?? 0) - (parsePubDate(a.pubDate)?.getTime() ?? 0);
  tier15.sort(byNewest);
  tier30.sort(byNewest);
  const flat = [...tier15, ...tier30, ...undated];
  return { tier15, tier30, undated, flat };
}

function formatOneNews(num: number, it: RssItemRich): string {
  const orig =
    it.sourceArticleUrl?.startsWith("http") && !/news\.google/i.test(it.sourceArticleUrl)
      ? it.sourceArticleUrl
      : null;
  const origLine =
    !orig
      ? "— não consta no feed —"
      : looksLikeSpecificArticleUrl(orig)
        ? orig
        : `${orig} (apenas raiz/homepage no RSS — selected_original_url=null)`;
  return [
    `### Notícia ${num}`,
    `- título: ${it.title}`,
    `- fonte: ${it.publisher || "n/d"}`,
    `- data RSS: ${it.pubDate || "n/d"}`,
    `- link (Google News / feed): ${it.link}`,
    `- url_original_matéria: ${origLine}`,
    `- resumo: ${it.descriptionText?.slice(0, 400) || "(sem resumo no feed)"}`,
  ].join("\n");
}

function buildSelectionNewsBlock(
  tier15: RssItemRich[],
  tier30: RssItemRich[],
  undated: RssItemRich[]
): { flat: RssItemRich[]; text: string } {
  const flat = [...tier15, ...tier30, ...undated];
  let n = 0;
  const parts: string[] = [];
  parts.push(
    `## JANELA A — até ${PREFER_DAYS} dias (ordem: mais recente → mais antiga; escolher aqui primeiro)\n`
  );
  if (tier15.length === 0) {
    parts.push("(Nenhuma notícia nesta janela.)\n");
  } else {
    for (const it of tier15) parts.push(formatOneNews(++n, it), "");
  }
  parts.push(
    `\n## JANELA B — ${PREFER_DAYS + 1} a ${MAX_DAYS} dias (só se nenhuma da JANELA A for pauta válida)\n`
  );
  if (tier30.length === 0) {
    parts.push("(Nenhuma.)\n");
  } else {
    for (const it of tier30) parts.push(formatOneNews(++n, it), "");
  }
  if (undated.length > 0) {
    parts.push(`\n## Sem data no RSS (última prioridade)\n`);
    for (const it of undated) parts.push(formatOneNews(++n, it), "");
  }
  return { flat, text: parts.join("\n").trim() };
}

function formatSingleNewsForArticle(it: RssItemRich): string {
  const articlePageUrl =
    it.sourceArticleUrl?.startsWith("http") ? it.sourceArticleUrl : it.link;
  return [
    `NOTÍCIA BASE (pauta do dia)`,
    `Veículo: ${it.publisher || "n/d"}`,
    `Data: ${it.pubDate || "n/d"}`,
    `URL da matéria (página do artigo — copiar em **Fonte:** e sources.url; NÃO homepage): ${articlePageUrl}`,
    it.link !== articlePageUrl ? `Link Google News (referência): ${it.link}` : "",
    `Título: ${it.title}`,
    it.descriptionText ? `Resumo feed:\n${it.descriptionText}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

type SelectionParsed = {
  selected_link?: string;
  selected_index?: number;
  resumo_escolha?: string;
  tema?: string;
  nivel_relevancia?: string;
  score_prioridade?: number;
  motivo_classificacao?: string;
  ja_abordado_blog?: boolean;
  relacao_post_anterior?: string | null;
  decisao_final?: string;
  usou_janela_16_30_dias?: boolean;
  explicacao_janela?: string | null;
  selected_original_url?: string | null;
};

function isLikelyPublisherArticleUrl(u: string): boolean {
  if (!u?.trim().startsWith("http")) return false;
  try {
    const h = new URL(u.trim()).hostname.toLowerCase();
    if (h.includes("news.google")) return false;
    if (h === "google.com" || h === "www.google.com") return false;
    return true;
  } catch {
    return false;
  }
}

/** O Google News muitas vezes mete a homepage do veículo em &lt;source url&gt;; isso NÃO é a matéria. */
function looksLikeSpecificArticleUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    const path = (u.pathname.replace(/\/+$/, "") || "/").toLowerCase();
    if (path === "/" || path === "") return false;
    const segs = path.split("/").filter(Boolean);
    if (segs.length === 0) return false;
    const articlePathHints =
      /noticia|notícia|materia|matéria|news\/|article|\/post\/|story|\/\d{4}\/\d{2}\/|\/\d{4}\/\d{1,2}\/|\.html$/i;
    if (articlePathHints.test(path)) return true;
    if (path.length >= 45) return true;
    if (segs.length >= 4) return true;
    if (segs.length >= 3 && path.length >= 28) return true;
    if (/\d{4}/.test(path) && segs.length >= 2) return true;
    if (segs.length <= 1 && segs[0].length <= 14) return false;
    if (segs.length === 2 && path.length < 32 && !/\d/.test(path)) return false;
    return path.length >= 30;
  } catch {
    return false;
  }
}

function extractHttpUrlFromText(text: string): string | null {
  if (!text?.trim()) return null;
  const re = /https?:\/\/[^\s\]<>"')]+/gi;
  const hits = text.match(re) || [];
  let best: string | null = null;
  for (const raw of hits) {
    const u = raw.replace(/[),.;:]+$/g, "");
    if (
      isLikelyPublisherArticleUrl(u) &&
      looksLikeSpecificArticleUrl(u) &&
      (!best || u.length > best.length)
    ) {
      best = u;
    }
  }
  return best;
}

/** Ordem: URL de artigo no RSS → resumo → garimpo → resolve Google News (nunca homepage do &lt;source&gt;). */
async function resolveArticleUrlForPipeline(
  chosen: RssItemRich,
  sel: SelectionParsed
): Promise<string> {
  const rss = chosen.sourceArticleUrl?.trim() || "";
  if (
    rss.startsWith("http") &&
    isLikelyPublisherArticleUrl(rss) &&
    looksLikeSpecificArticleUrl(rss)
  ) {
    return rss;
  }
  const ai = (sel.selected_original_url || "").trim();
  if (isLikelyPublisherArticleUrl(ai) && looksLikeSpecificArticleUrl(ai)) {
    const desc = chosen.descriptionText || "";
    if (desc.includes(ai) || ai === rss) return ai;
  }
  const fromFeed = extractHttpUrlFromText(chosen.descriptionText || "");
  if (fromFeed) return fromFeed;
  const resolved = await resolvePublisherUrl(chosen.link);
  if (isLikelyPublisherArticleUrl(resolved) && looksLikeSpecificArticleUrl(resolved)) {
    return resolved;
  }
  return chosen.link;
}

function resolveSelectedItem(items: RssItemRich[], sel: SelectionParsed): RssItemRich {
  const link = (sel.selected_link || "").trim();
  if (link) {
    for (const it of items) {
      if (it.link === link) return it;
    }
    for (const it of items) {
      try {
        const a = new URL(it.link).pathname;
        const b = new URL(link).pathname;
        if (a && b && (it.link.includes(link) || link.includes(it.link))) return it;
      } catch {
        if (it.link.includes(link) || link.includes(it.link)) return it;
      }
    }
  }
  const idx = Number(sel.selected_index);
  if (Number.isFinite(idx) && idx >= 1 && idx <= items.length) return items[idx - 1]!;
  return fallbackKeywordItem(items);
}

function fallbackKeywordItem(items: RssItemRich[]): RssItemRich {
  for (const it of items) {
    const t = `${it.title} ${it.descriptionText || ""}`;
    if (KEYWORD_RE.test(t)) return it;
  }
  return items[0]!;
}

type ParsedAi = {
  meta_title?: string;
  meta_description?: string;
  h1?: string;
  slug?: string;
  excerpt?: string;
  bodyMarkdown?: string;
  sources?: BlogSource[];
  keywords?: string[];
  tags?: string[];
  title?: string;
};

async function main() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    console.error("Defina OPENAI_API_KEY no .env");
    process.exit(1);
  }

  // Só aplica limite "1 post por dia" quando BLOG_SKIP_IF_EXISTS=1 (ex.: GitHub Action às 6h).
  // Em execução manual (sem esta variável ou =0), pode gerar quantos posts quiser.
  if (process.env.BLOG_SKIP_IF_EXISTS === "1" && hasPostForTodayBrt()) {
    console.log("Modo automático: já existe post para hoje (America/Sao_Paulo). Skip.");
    process.exit(0);
  }
  if (process.env.BLOG_SKIP_IF_EXISTS !== "1") {
    console.log("Modo manual: geração permitida (sem limite por dia).");
  }

  const rssUrl = (process.env.BLOG_GOOGLE_NEWS_RSS || DEFAULT_RSS).trim();
  const res = await fetch(rssUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; UAP-Report-Bot/1.0; +https://uapreport.app/blog)",
    },
  });
  if (!res.ok) {
    console.error("RSS fetch failed:", res.status);
    process.exit(1);
  }
  const xml = await res.text();
  const rawItems = parseGoogleNewsRss(xml).slice(0, 80);
  if (rawItems.length === 0) {
    console.error("Nenhum item no RSS.");
    process.exit(1);
  }
  const { tier15, tier30, undated, flat } = partitionForSelection(rawItems);
  if (flat.length === 0) {
    console.error(
      `Nenhuma notícia com data ≤${MAX_DAYS} dias (e sem itens só com data em falta). Ajuste o RSS ou tente mais tarde.`
    );
    process.exit(1);
  }
  const { flat: orderedFlat, text: newsBlock } = buildSelectionNewsBlock(tier15, tier30, undated);

  const openai = new OpenAI({ apiKey });
  const model = process.env.BLOG_OPENAI_MODEL || "gpt-4o-mini";
  const existing = loadExistingBlogRefs();
  const existingBlock =
    existing.length === 0
      ? "(Nenhum post ainda no blog.)"
      : existing
          .map((e) => {
            const ex = e.excerpt ? ` | excerto: ${e.excerpt}` : "";
            return `- slug: ${e.slug} | título: ${e.metaTitle || e.title}${ex}`;
          })
          .join("\n");

  const selectionSystem = (
    process.env.BLOG_SELECTION_SYSTEM_PROMPT?.trim()
      ? `${process.env.BLOG_SELECTION_SYSTEM_PROMPT.trim()}\n\n---\n${SELECTION_JSON_RULES}`
      : `${EDITOR_SELECTION_CORE}\n\n${SELECTION_JSON_RULES}`
  );

  const selCompletion = await openai.chat.completions.create({
    model,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: selectionSystem },
      {
        role: "user",
        content: `${newsBlock}\n\n---\n\n## Posts já publicados no blog\n\n${existingBlock}`,
      },
    ],
    temperature: 0.35,
    max_tokens: 2048,
  });

  const selRaw = selCompletion.choices[0]?.message?.content;
  if (!selRaw) {
    console.error("Seleção: resposta vazia");
    process.exit(1);
  }
  let selection: SelectionParsed;
  try {
    selection = JSON.parse(selRaw) as SelectionParsed;
  } catch {
    console.error("Seleção JSON inválido:", selRaw.slice(0, 400));
    process.exit(1);
  }

  const chosen = resolveSelectedItem(orderedFlat, selection);
  const articleUrl = await resolveArticleUrlForPipeline(chosen, selection);
  const chosenForArticle: RssItemRich = {
    ...chosen,
    ...(isLikelyPublisherArticleUrl(articleUrl)
      ? { sourceArticleUrl: articleUrl }
      : {}),
  };
  console.log("Pauta:", chosen.title.slice(0, 80), "|", chosen.link);
  console.log("URL matéria:", articleUrl.slice(0, 80));

  const score = Number(selection.score_prioridade);
  const scoreNum = Number.isFinite(score) ? score : 5;
  const relev = (selection.nivel_relevancia || "Média").trim();

  const garimpoBlock = [
    `CONTEXTO ADICIONAL (gerado pelo sistema de garimpo):`,
    `Tema: ${selection.tema || "—"}`,
    `Score de prioridade: ${selection.score_prioridade ?? "—"} (0 a 10)`,
    `Nível de relevância: ${relev}`,
    ``,
    `Referência editorial (não copiar literalmente; usar só para tom e foco):`,
    `- Resumo da escolha da pauta: ${selection.resumo_escolha || "—"}`,
    `- Decisão final: ${selection.decisao_final || "—"}`,
    selection.usou_janela_16_30_dias
      ? `- Pauta fora da janela de ${PREFER_DAYS} dias preferencial (JANELA B ou sem data no RSS).\n- Motivo: ${selection.explicacao_janela || "—"}`
      : "",
    ``,
    `URL da matéria no site do veículo (usar na redação em **Fonte:** e sources): ${articleUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const noticiaBlock = formatSingleNewsForArticle(chosenForArticle);

  const articleSystem = process.env.BLOG_OPENAI_SYSTEM_PROMPT?.trim()
    ? `${process.env.BLOG_OPENAI_SYSTEM_PROMPT.trim()}\n\n---\n${ARTICLE_JSON_RULES}`
    : `${ARTICLE_JOURNALIST_DEFAULT}\n\n---\n${ARTICLE_JSON_RULES}`;

  const articleMaxTokens =
    scoreNum >= 8 || /^alta$/i.test(relev) ? 8192 : scoreNum <= 3 || /^baixa$/i.test(relev) ? 4096 : 6144;

  const artCompletion = await openai.chat.completions.create({
    model,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: articleSystem },
      {
        role: "user",
        content: `${garimpoBlock}\n\n---\n\n📥 NOTÍCIA BASE\n\n${noticiaBlock}\n\n---\n\nGera o JSON. sources[0]: title = nome do veículo (campo Veículo), url = URL da matéria. **Fonte:** [mesmo nome](mesma url). meta_title, meta_description, h1, slug, keywords, tags.`,
      },
    ],
    temperature: 0.5,
    max_tokens: articleMaxTokens,
  });

  const raw = artCompletion.choices[0]?.message?.content;
  if (!raw) {
    console.error("Artigo: resposta vazia");
    process.exit(1);
  }

  let parsed: ParsedAi;
  try {
    parsed = JSON.parse(raw) as ParsedAi;
  } catch {
    console.error("JSON artigo inválido:", raw.slice(0, 500));
    process.exit(1);
  }

  const h1 = (parsed.h1 || parsed.title || "").trim() || chosen.title.slice(0, 120);
  const metaTitle = (parsed.meta_title || h1).slice(0, 65);
  const metaDescription = (parsed.meta_description || parsed.excerpt || h1).slice(0, 160);
  const body = parsed.bodyMarkdown?.trim();
  if (!body) {
    console.error("bodyMarkdown em falta");
    process.exit(1);
  }

  let slug = slugify(parsed.slug || h1);
  if (!slug) slug = `post-${Date.now()}`;
  let filePath = path.join(POSTS_DIR, `${slug}.json`);
  let n = 2;
  while (fs.existsSync(filePath)) {
    slug = `${slugify(parsed.slug || h1)}-${n++}`;
    filePath = path.join(POSTS_DIR, `${slug}.json`);
  }

  const primaryArticleUrl =
    looksLikeSpecificArticleUrl(articleUrl) && isLikelyPublisherArticleUrl(articleUrl)
      ? articleUrl
      : chosen.link;
  const sourceDisplayName =
    resolveBlogSourceTitle(chosen.publisher, primaryArticleUrl, chosen.link) ||
    chosen.title.slice(0, 80);
  const primarySource: BlogSource = {
    title: sourceDisplayName,
    url: primaryArticleUrl,
    publisher: chosen.publisher,
    publishedAt: chosen.pubDate,
  };

  let sources: BlogSource[] =
    Array.isArray(parsed.sources) && parsed.sources.length > 0
      ? parsed.sources.slice(0, 12).map((s) => ({
          title: s.title || s.url,
          url: s.url,
          publisher: s.publisher,
          publishedAt: s.publishedAt,
        }))
      : [primarySource];

  const hasPrimary = sources.some(
    (s) => s.url === primaryArticleUrl || s.url === chosen.link
  );
  if (!hasPrimary) sources = [primarySource, ...sources].slice(0, 15);
  sources = sources.map((s, i) => {
    if (
      i === 0 &&
      /news\.google\.com|\/\/news\.google/i.test(s.url) &&
      looksLikeSpecificArticleUrl(primaryArticleUrl)
    ) {
      return { ...s, url: primaryArticleUrl };
    }
    return s;
  });

  if (looksLikeSpecificArticleUrl(primaryArticleUrl) && sources.length > 0) {
    sources[0] = {
      ...sources[0],
      url: primaryArticleUrl,
      title:
        resolveBlogSourceTitle(chosen.publisher, primaryArticleUrl, chosen.link) ||
        sources[0].title,
      publisher: sources[0].publisher ?? chosen.publisher,
    };
  }

  if (sources.length > 0) {
    const ix = sources.findIndex(
      (s) => s.url === primaryArticleUrl || s.url === chosen.link
    );
    const i = ix >= 0 ? ix : 0;
    const t =
      resolveBlogSourceTitle(chosen.publisher, primaryArticleUrl, chosen.link) ||
      sources[i].title;
    if (t) sources[i] = { ...sources[i], title: t };
  }

  const now = new Date().toISOString();
  const post: BlogPost = {
    slug,
    title: h1.slice(0, 200),
    h1,
    metaTitle,
    metaDescription,
    excerpt: (parsed.excerpt || metaDescription).slice(0, 280),
    publishedAt: now,
    bodyMarkdown: body,
    sources,
    generatedAt: now,
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 12) : undefined,
    tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 15) : undefined,
  };

  if (!fs.existsSync(POSTS_DIR)) fs.mkdirSync(POSTS_DIR, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(post, null, 2), "utf8");
  console.log("Post criado:", filePath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
