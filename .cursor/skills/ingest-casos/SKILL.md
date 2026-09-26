---
name: ingest-casos
description: >-
  Pipeline de ingestão de casos UAP (scraper → extrator → matcher → upsert).
  Use when the user asks to crawlear/ingerir casos, Fenomenum, scrape de fontes,
  extrair metadados de URLs ufológicas, deduplicar ou gravar casos no Supabase.
---

# Ingestão de casos (agente = pipeline)

O agente Cursor executa as 4 etapas. **Extrator = o próprio agente** (sem OpenAI/xAI).
Scripts determinísticos fazem scrape, match e upsert.

## Regras legais

- Nunca copiar o artigo fonte. `shortSummary` / `journalisticSummary` = síntese factual própria.
- Sempre manter `sources[].url` apontando para a página original.
- Não inventar lat/lng; se incerto, deixar `null` (upsert pula até geocode/revisão).

## Inventário lean (Brasil) — recomendado no backfill

Campos só: **nome, local (UF), data, hora, slug**. Sem relato editorial.

### Fenomenum via Wayback (site suspenso)

```bash
npm run ingest:wayback-classify   # classifica 919 URLs (ocorrencia/entrevista/…)
npm run ingest:wayback-scrape -- --limit 20   # só ocorrencia BR
npm run ingest:wayback-heuristic -- --limit 20
npm run ingest:wayback-status
```

Fluxo em fases: scrapa 20 → heurística UF/data/hora → agente só revisa baixa confiança.
Tipos: `ocorrencia` | `serie_onda` | `entrevista` | `indice_midia` | `artigo_geral`.

1. `npm run ingest:fenomenum-discover` → `tmp/ingest/fenomenum-queue.json` (live; se site voltar)
2. Scrape batch / Wayback phase → `tmp/ingest/scrapes/*.scrape.json`
3. **Extrator:** heurística + agente em dudosos → `inventory[]` + status `lean_extracted`
4. Depois: match/upsert ou enriquecer com `ExtractedCase` completo

Schema: `LeanCaseInventory` em [lib/ingest/types.ts](lib/ingest/types.ts).
`country` fixo `"BR"`. Sem coords → `skipped_no_coords` (ainda guarda nome/data/local).

## Fluxo completo (caso a caso) — opcional

### 1. Scraper

```bash
npx tsx scripts/ingest-step.ts scrape "https://fenomenum.com.br/<slug>/"
```

Lê `tmp/ingest/<slug>.scrape.json` (title, text, url, publishedAt).

Amostra em lote: `npm run ingest:fenomenum -- --scrape-only`

### 2. Extrator (você, o agente)

Leia o `.scrape.json`. Produza `tmp/ingest/<slug>.extracted.json` com o schema de `ExtractedCase` em [lib/ingest/types.ts](lib/ingest/types.ts):

- `title`, `slug` (kebab, sem acentos)
- `occurrenceDate` (evento, não publicação): `YYYY-MM-DD` | `YYYY-MM` | `YYYY` | null
- `locationName`, `city`, `state`, `country`
- `latitude` / `longitude` só com confiança; senão null
- `hynekScale`, `periodOfDay`, testemunhas, objeto/seres, `evidenceTypes`, `caseStatus`
- `shortSummary` (1–3 frases), `journalisticSummary` (síntese curta)
- `phenomenonTags`, `environmentTags`, `confidence` (0–1), `extractionNotes`

Grave o arquivo com a ferramenta Write. Não chame API OpenAI/xAI.

### 3. Matcher

```bash
npx tsx scripts/ingest-step.ts match tmp/ingest/<slug>.extracted.json
```

Gera `tmp/ingest/<slug>.json` com `match`:
- `new` → pode upsert (se tiver data + coords)
- `possible_match` → mostrar candidatos; pedir OK do usuário
- `likely_duplicate` → **não** upsert automático

### 4. Upsert

Só após confirmação do usuário (ou se `match.kind === "new"` e o usuário pediu gravar):

```bash
npx tsx scripts/ingest-step.ts upsert tmp/ingest/<slug>.json
```

Requer `DATABASE_URL` no `.env`. Sem lat/lng/data → script responde `skipped`.

## Fontes

| Fonte | Notas |
|-------|--------|
| Fenomenum | WordPress HTML; Cheerio; retries em HTTP 500; `robots.txt` Allow |
| Outras | Adaptar scraper; extrator/matcher/upsert iguais |

## Lote de teste Fenomenum

1. `npm run ingest:fenomenum -- --scrape-only`
2. Para cada `.scrape.json`: extrair → match
3. Resumir tabela (slug, match, coords?) e perguntar quais upsertar

## Saída ao usuário

Ao terminar um caso ou lote, mostre: URL, slug, occurrenceDate, local, match.kind, se upsertou ou por que não.
