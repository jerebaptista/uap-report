# Blog automático (Google News + OpenAI + GitHub Actions)

## O que faz

1. **RSS do Google News** — lista de manchetes (até ~18).
2. **OpenAI — fase 1 (editor-chefe)** — analisa a lista + **títulos/slugs dos posts já no blog**; escolhe **uma** pauta (anti-duplicação, relevância UAP, recência); saída em JSON (`selected_link` ou `selected_index`).
3. **OpenAI — fase 2** — prompt jornalístico pt-BR (estilo G1/UOL), tom conforme **score/relevância** do garimpo; estrutura ## Introdução … ## Conclusão (pergunta + convite a relatos); saída JSON.
3. **Ficheiro** — grava `content/blog/posts/{slug}.json` no repositório.
4. **GitHub Action** — todos os dias às **6h (horário de Brasília)**, aprox. `9:00 UTC` (quando não há horário de verão +1 no BR).

## Local (.env)

```bash
OPENAI_API_KEY=sk-...
npm run blog:generate
```

Opcional:

| Variável | Descrição |
|----------|-----------|
| `BLOG_SELECTION_SYSTEM_PROMPT` | Opcional — **substitui** o prompt default de seleção de pauta (deve pedir o mesmo JSON final: `selected_link`, `score_prioridade`, etc.). |
| `BLOG_OPENAI_SYSTEM_PROMPT` | Opcional — reforça a **fase 2** (artigo); o schema JSON do artigo é sempre anexado. |
| `BLOG_GOOGLE_NEWS_RSS` | URL do feed RSS do Google News. |
| `BLOG_OPENAI_MODEL` | Ex.: `gpt-4o-mini` (default). |
| `BLOG_SKIP_IF_EXISTS=1` | **Só no CI.** Limita a 1 post por dia (calendário America/Sao_Paulo). Em local deixe **sem definir** para gerar manualmente quantos quiser. |

**Manual vs automático**

- **Manual** (`npm run blog:generate` no teu PC): não definas `BLOG_SKIP_IF_EXISTS` no `.env` — o script gera um novo post sempre que rodas (sem limite por dia).
- **Automático** (GitHub Action às 6h BRT): o workflow define `BLOG_SKIP_IF_EXISTS=1`, logo no máximo 1 post por dia.

**Por que o Action pode “ter sucesso” em ~30s sem novo post?**

Se já existir um post cujo **`publishedAt` cai no mesmo dia de calendário em America/Sao_Paulo** que “hoje” no runner, o script faz **skip**. O site e o CI usam o mesmo fuso para essa regra; as datas do blog na UI também usam **America/Sao_Paulo** (evita confusão com UTC no servidor).

No log do passo **Gerar post** aparece uma linha `[blog] Limite 1/dia: match em …` com o ficheiro, `data BRT do post` e `hoje BRT` — útil para confirmar qual post bloqueou.

O workflow continua em sucesso, mas o passo "Commit e push" não tem alterações. No fim podes ver *"Sem post novo…"* — é o comportamento esperado. Para gerar mais de um post no mesmo dia, usa execução manual local (sem `BLOG_SKIP_IF_EXISTS`).

**Ao disparar manualmente (Run workflow):** escolhe a branch onde está o código do blog e onde queres que o commit do post seja feito (normalmente `main`). O checkout usa essa branch.

## GitHub (produção)

**Settings → Secrets and variables → Actions**

1. **`OPENAI_API_KEY`** — obrigatória (mesma chave que usas no `.env`).
2. **`BLOG_SELECTION_SYSTEM_PROMPT`** — opcional (prompt editor-chefe + JSON de seleção).
3. **`BLOG_OPENAI_SYSTEM_PROMPT`** — opcional (prompt do artigo).
4. **`BLOG_GOOGLE_NEWS_RSS`** — opcional.
5. **`BLOG_OPENAI_MODEL`** — opcional (mesmo modelo nas duas fases).

**Permissões:** o workflow faz `git push` para o repo. Em **Settings → Actions → General → Workflow permissions**, ativa **Read and write**.

O workflow corre na branch default (ex.: `main`). Cada post novo dispara deploy na Vercel.

## Google News

Não há API oficial paga para isto; o script usa o **feed RSS público** do Google News. Respeita os termos de uso do Google e das fontes; o artigo deve ser **original** (reescrever + contexto), com **links às fontes**.

## Prompt personalizado

O script já inclui um prompt jornalístico alinhado ao UAP Report. Para **reforçar** regras, cola texto em `BLOG_OPENAI_SYSTEM_PROMPT` — o bloco que define o **JSON de saída** é sempre anexado automaticamente.

O input do modelo usa o formato **Fonte / Data / Link / Texto** por item do RSS (manchete + resumo do feed, não o artigo completo).
