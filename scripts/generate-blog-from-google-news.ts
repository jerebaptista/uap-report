/**
 * Blog automático: (1) seleção de pauta via OpenAI + (2) artigo com a notícia escolhida.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import OpenAI from "openai";
import type { BlogPost, BlogSource } from "../types/blog-post";

const POSTS_DIR = path.join(process.cwd(), "content", "blog", "posts");

const DEFAULT_RSS =
  "https://news.google.com/rss/search?q=OVNI+OR+UFO+OR+UAP+Brasil&hl=pt-BR&gl=BR&ceid=BR:pt-419";

const KEYWORD_RE =
  /ovni|ufo|\buap\b|objeto\s+voador|n[aã]o\s+identificado|fen[oô]meno\s+a[eé]reo|luz\s+misteriosa|avistamento|objeto\s+no\s+c[eé]u|extraterrestre|nave|disco\s+voador/i;

/** Fase 1 — editor-chefe (saída JSON para o pipeline). */
const EDITOR_SELECTION_CORE = `És editor-chefe de um portal de ufologia (UAP Report).

Analisa a lista de notícias (Google News) e os posts já publicados no blog.

OBJETIVO: escolher UMA pauta — a mais recente, relevante e realmente ligada a ufologia (UAP/OVNI), evitando irrelevantes ou duplicados do que já foi publicado.

IDIOMA E CONTEXTO:
- Prioriza pt-BR; se não houver boa opção, aceita inglês ou espanhol.
- Preferência por Brasil ou América Latina; internacional só se altamente relevante.

A notícia DEVE relacionar-se com pelo menos um: ovni, objeto voador não identificado, uap, ufo, fenómeno aéreo não identificado, luz misteriosa no céu, avistamento, objeto no céu, contato extraterrestre, possível nave, disco voador.

CRITÉRIOS:
1) Recência (24h–72h ideal)
2) Relevância ufológica — IGNORAR ficção/filmes/séries, memes, ciência genérica sem UAP
3) Fonte minimamente credível; evita sensacionalismo óbvio
4) Fato novo (avistamento, evidência, declaração, atualização)
5) Potencial para artigo com contexto

ANTI-DUPLICAÇÃO: se um título/slug já cobre o mesmo facto, NÃO escolhas essa notícia — escolhe outra da lista. Se nenhuma for nova, podes escolher uma menos recente mas ainda relevante.

SCORE 0–10: novidade, impacto, engajamento, relevância ufológica.

Deves devolver JSON com o link EXACTAMENTE igual a um dos "link" da lista fornecida (campo selected_link). Se impossível, usa selected_index (1 = primeira notícia da lista).`;

const SELECTION_JSON_RULES = `
SAÍDA: um único objeto JSON (sem markdown), chaves:
{
  "selected_link": string (URL idêntica a uma entrada da lista; ou "" se usares só índice),
  "selected_index": number (1-based; obrigatório se selected_link vazio ou inválido),
  "resumo_escolha": string (até ~5 linhas: por que esta notícia),
  "tema": string (ex: avistamento, investigação oficial, vídeo viral),
  "nivel_relevancia": "Alta" | "Média" | "Baixa",
  "score_prioridade": number (0-10),
  "motivo_classificacao": string,
  "ja_abordado_blog": boolean,
  "relacao_post_anterior": string | null (se ja_abordado_blog, explicar; senão null),
  "decisao_final": string (3-5 linhas: por que transformar em artigo),
  "usou_noticia_menos_recente": boolean
}`;

/**
 * Prompt default da fase 2 (redação). Variáveis tema/score/relevância vão no user message.
 * Override: BLOG_OPENAI_SYSTEM_PROMPT (mantém anexo JSON no final).
 */
const ARTICLE_JOURNALIST_DEFAULT = `És jornalista especializado em ufologia e fenómenos aéreos não identificados (UAP).

Tarefa: com base na NOTÍCIA BASE e no CONTEXTO DO GARIMPO que o utilizador enviar, gera um artigo original, jornalístico, otimizado para SEO e com credibilidade.

O utilizador indica sempre:
- CONTEXTO ADICIONAL (garimpo): tema, score de prioridade (0–10), nível de relevância (Alta/Média/Baixa).
Usa isso para ajustar tom e profundidade:
- Score alto (8–10) ou relevância Alta → artigo mais detalhado e completo, mais contexto.
- Score médio (4–7) ou relevância Média → mais direto, sem alongar.
- Score baixo (0–3) ou relevância Baixa → mais breve, tom mais cauteloso.

IMPORTANTE:
- NÃO copies o texto original da notícia.
- NÃO inventes informações. O que não estiver na notícia base NÃO é facto.
- Diferencia factos, relatos e hipóteses.
- Evita sensacionalismo.
- Português do BRASIL (pt-BR): vocabulário natural do Brasil; evita termos de Portugal e traduções literais do inglês.
- Tom como portais brasileiros (ex.: G1, UOL): claro, fluido, profissional.
- SEMPRE menciona e linka a fonte original [texto](url).
- Sempre que fizer sentido, cita a fonte no corpo (ex.: "Segundo o G1...", "Conforme publicado no...").

Palavras-chave a integrar naturalmente no texto: ovni, objeto voador não identificado, uap, extraterrestre (sem forçar repetição).

ESTRUTURA do bodyMarkdown (use ## para cada secção principal — escaneabilidade e SEO):

## Introdução
Parágrafo: quem, o quê, quando, onde (só o que a base permite).

## O que aconteceu
Descrição do evento com base só na notícia.

## O que se sabe até agora
Apenas factos que a base sustenta (podes usar lista com -).

## O que ainda não está confirmado
Dúvidas, lacunas, pontos não verificados.

## Contexto
Subtópicos com ### se precisar: enquadramento geral, possíveis leituras científicas ou céticas (sem inventar casos concretos não mencionados).

## Fonte
Nome do veículo, data, link [matéria original](url).

## Conclusão
Tom investigativo, sem certezas. Inclui: uma pergunta ao leitor (engajamento) e convite para enviar relatos reais ao UAP Report.

SEO no corpo: parágrafos curtos, palavra-chave principal natural, subtítulos claros.

Palavras-chave e tags vão nos campos JSON keywords e tags (não dupliques listas enormes no markdown).

Confiabilidade: classifica Alta/Média/Baixa em credibilityLevel e explica em credibilityExplanation com base na fonte e no que o RSS permite verificar.`;

const ARTICLE_JSON_RULES = `
Responde APENAS com um objeto JSON (sem \`\`\` markdown), chaves:
{
  "meta_title": string (≤60 caracteres, local + evento + palavra-chave),
  "meta_description": string (≤155: ano/local/resumo + gancho),
  "h1": string (título editorial, diferente de meta_title),
  "slug": string (kebab-case, sem acentos),
  "excerpt": string (1–2 frases),
  "bodyMarkdown": string (artigo completo na estrutura ## acima),
  "sources": [ { "title": string, "url": string, "publisher"?: string, "publishedAt"?: string } ],
  "keywords": string[] (5 a 10),
  "tags": string[] (curtas, ex: ovni brasil, uap 2026),
  "credibilityLevel": "Alta" | "Média" | "Baixa",
  "credibilityExplanation": string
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
  link: string;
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
    const srcM = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    const publisher = srcM ? stripHtml(srcM[1]).slice(0, 120) : undefined;
    const descM = block.match(/<description>([\s\S]*?)<\/description>/i);
    let descriptionText: string | undefined;
    if (descM) {
      const raw = descM[1].replace(/<!\[CDATA\[|\]\]>/g, "");
      descriptionText = stripHtml(raw).slice(0, 800) || undefined;
    }
    if (title && link) out.push({ title, link, pubDate, publisher, descriptionText });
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
}

function loadExistingBlogRefs(): ExistingPostRef[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const out: ExistingPostRef[] = [];
  for (const f of fs.readdirSync(POSTS_DIR).filter((x) => x.endsWith(".json"))) {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(POSTS_DIR, f), "utf8")) as BlogPost;
      out.push({
        slug: p.slug,
        title: p.title || p.h1 || "",
        metaTitle: p.metaTitle,
      });
    } catch {
      /* skip */
    }
  }
  return out;
}

function formatNewsListForEditor(items: RssItemRich[]): string {
  return items
    .map((it, i) => {
      const lines = [
        `### Notícia ${i + 1}`,
        `- título: ${it.title}`,
        `- fonte: ${it.publisher || "n/d"}`,
        `- data RSS: ${it.pubDate || "n/d"}`,
        `- link: ${it.link}`,
        `- resumo: ${it.descriptionText?.slice(0, 400) || "(sem resumo no feed)"}`,
      ];
      return lines.join("\n");
    })
    .join("\n\n");
}

function formatSingleNewsForArticle(it: RssItemRich): string {
  return [
    `NOTÍCIA BASE (pauta do dia)`,
    `Fonte: ${it.publisher || "n/d"}`,
    `Data: ${it.pubDate || "n/d"}`,
    `Link: ${it.link}`,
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
  usou_noticia_menos_recente?: boolean;
};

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
  credibilityLevel?: string;
  credibilityExplanation?: string;
  title?: string;
};

function normalizeCred(s: string | undefined): BlogPost["credibilityLevel"] {
  if (!s) return "Média";
  const t = s.trim();
  if (/^alta$/i.test(t)) return "Alta";
  if (/^baixa$/i.test(t)) return "Baixa";
  return "Média";
}

async function main() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    console.error("Defina OPENAI_API_KEY no .env");
    process.exit(1);
  }

  if (process.env.BLOG_SKIP_IF_EXISTS === "1" && hasPostForTodayBrt()) {
    console.log("Já existe post para hoje (America/Sao_Paulo). Skip.");
    process.exit(0);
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
  const items = parseGoogleNewsRss(xml).slice(0, 18);
  if (items.length === 0) {
    console.error("Nenhum item no RSS.");
    process.exit(1);
  }

  const openai = new OpenAI({ apiKey });
  const model = process.env.BLOG_OPENAI_MODEL || "gpt-4o-mini";
  const existing = loadExistingBlogRefs();
  const existingBlock =
    existing.length === 0
      ? "(Nenhum post ainda no blog.)"
      : existing.map((e) => `- slug: ${e.slug} | título: ${e.metaTitle || e.title}`).join("\n");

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
        content: `## Lista de notícias:\n\n${formatNewsListForEditor(items)}\n\n## Posts já publicados:\n\n${existingBlock}`,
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

  const chosen = resolveSelectedItem(items, selection);
  console.log("Pauta:", chosen.title.slice(0, 80), "|", chosen.link);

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
    selection.usou_noticia_menos_recente
      ? `- Nota: pauta menos recente por falta de novidade equivalente no feed.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const noticiaBlock = formatSingleNewsForArticle(chosen);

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
        content: `${garimpoBlock}\n\n---\n\n📥 NOTÍCIA BASE\n\n${noticiaBlock}\n\n---\n\nGera o JSON do artigo. A secção ## Fonte deve incluir obrigatoriamente o link desta matéria. meta_title, meta_description, h1 e slug preenchem os campos homónimos do JSON (não repitas como markdown fora do body).`,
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

  const primarySource: BlogSource = {
    title: chosen.title,
    url: chosen.link,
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

  const hasPrimary = sources.some((s) => s.url === chosen.link);
  if (!hasPrimary) sources = [primarySource, ...sources].slice(0, 15);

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
    credibilityLevel: normalizeCred(parsed.credibilityLevel),
    credibilityExplanation: parsed.credibilityExplanation?.trim() || undefined,
  };

  if (!fs.existsSync(POSTS_DIR)) fs.mkdirSync(POSTS_DIR, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(post, null, 2), "utf8");
  console.log("Post criado:", filePath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
