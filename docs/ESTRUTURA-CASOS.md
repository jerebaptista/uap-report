# Estrutura de casos: padronizado + flexível

## Problema

- Todo caso é diferente: alguns têm impacto cultural, outros não; alguns têm muitos testemunhos, outros só radar.
- Queremos um **relatório padronizado** (para listagem, mapa, filtros) mas **flexível** (seções que existem só quando fazem sentido).
- Queremos poder **adicionar novas categorias** no futuro sem quebrar o sistema.

---

## 1. O que todo caso DEVE ter (núcleo fixo)

Isso vira colunas no banco e é obrigatório para aparecer no mapa e nos filtros.

| Campo | Uso |
|-------|-----|
| **Título** | Nome do caso |
| **Data / Ano** | Quando ocorreu (pode ser aproximado) |
| **Local** | Nome do lugar (cidade, estado) |
| **Coordenadas** | lat/lng para o mapa |
| **Resumo** | Um parágrafo curto (SEO, cards, lista) |
| **Categorias principais** | Tipo de fenômeno, ambiente, credibilidade (para filtros) |
| **Nota de confiabilidade** | 0–10 (pode ser null até calcular) |
| **Fontes** | Sempre que possível (tabela `Source`) |

Ou seja: **identificação + localização + resumo + categorias + fontes**. O resto pode faltar.

---

## 2. Seções do relatório: mínimo obrigatório + uma opcional

Em vez de uma coluna por seção (e “vazio” quando não se aplica), usamos **um único campo JSON** `sections` (ou `secoes`). Cada chave é uma seção; se o caso não tem aquela seção, a chave **não existe** ou é `null`.

**Chaves previstas (podem crescer):**

| Chave | Conteúdo | Obrigatório? |
|-------|----------|--------------|
| `relato` | Narrativa principal | Sim |
| `linha_do_tempo` | `[{ date, description }]` | Sim (pode ser `[]`) |
| `testemunhos` | Texto | Sim |
| `evidencias` | Texto (fotos, vídeos, docs) | Sim |
| `explicacoes_ceticas` | `["teoria 1", ...]` | Sim (pode ser `[]`) |
| `analise` | Texto | Sim |
| `links_externos` | `[{ title, url }]` | Sim (pode ser `[]`) |
| **`impacto_cultural`** | Texto | **Não** — só se houver repercussão |

A **nota de confiabilidade** fica no núcleo do caso (`credibilityScore`). As seções acima (exceto impacto_cultural) são o **mínimo para embasamento**: a IA sempre preenche; se não houver nas fontes, usa "Não consta nas fontes consultadas" ou `[]`.

**Vantagens:**

- Todo relatório tem a mesma **estrutura mínima** (relato, timeline, testemunhos, evidências, teorias, análise, links, nota).
- Na UI: você percorre as chaves de `sections` e renderiza só as que existem (e não são vazias).
- **Novas seções:** basta definir uma nova chave no JSON e no prompt da IA / no formulário; **não precisa migration** para novas “gavetas” de texto/lista.

---

## 3. Categorias: fixas + extensíveis

**Categorias principais (filtros, mapa):**

- **Tipo de fenômeno:** nave, luz_no_ceu, criatura, abdução, radar_militar, vídeo_foto (enum).
- **Ambiente:** urbano, rural, militar, oceano (enum).
- **Credibilidade:** testemunha_civil, piloto, militar, radar (enum).

Elas continuam como estão. Quando precisar de um valor novo (ex.: novo tipo de fenômeno), fazemos **uma migration** e adicionamos ao enum. É controlado e simples.

**Tags (categorias extras por caso):**

- Um caso pode ter **tags** adicionais: ex. `["operacao_prato", "comandante", "documento_liberado"]`.
- Guardamos como **array de strings** em um campo JSON `tags` no `Case`.
- Novas “categorias” (na prática, novos rótulos) = só acrescentar strings novas no cadastro/edição; **não precisa migration**.
- Na UI: filtros por tag podem ser “qualquer tag que contenha X” ou lista de tags mais usadas.

Resumo: **enums = categorias principais (estrutura estável); `tags` = categorias livres e extensíveis.**

---

## 4. Resumo da proposta

| Conceito | Onde fica | Extensível? |
|----------|-----------|-------------|
| Núcleo (título, data, local, resumo, categorias, fontes, nota) | Colunas no `Case` | Novos campos = migration |
| Seções opcionais (relato, timeline, testemunhos, etc.) | Um JSON `sections` | Novas seções = nova chave no JSON + prompt/UI |
| Categorias principais | Enums (phenomenonType, etc.) | Novo valor = migration |
| Tags / categorias extras | JSON `tags: string[]` | Novas tags = só usar no cadastro |

Assim você tem **relatório padronizado** (núcleo + lista conhecida de seções), **casos que podem ter só algumas seções** (sem impacto cultural, sem testemunhos, etc.) e **possibilidade de novos tipos de seção e de categoria** sem quebrar o que já existe.

---

## 5. Como adicionar no futuro

**Nova seção no relatório (ex.: "entrevistas", "documentos oficiais"):**
1. Em `types/case-sections.ts`: adicione a chave em `CaseSections`, em `SECTION_KEYS` e em `SECTION_LABELS`.
2. No prompt em `lib/generate-case-report.ts`: inclua a chave na descrição do JSON e na instrução para a IA.
3. Em `app/casos/[slug]/page.tsx`: trate a nova chave no `SECTION_KEYS.map` (como renderizar).
4. **Não precisa** de migration no banco (o JSON `sections` aceita qualquer chave).

**Nova categoria principal (ex.: novo tipo de fenômeno):**
1. No `prisma/schema.prisma`: adicione o novo valor ao enum (ex.: `PhenomenonType`).
2. Rode `npx prisma migrate dev` (ou `db:push`) para atualizar o banco.
3. Atualize `types/case-report.ts` e `types/index.ts` (labels) e o prompt da IA com o novo valor.

**Nova tag (categoria livre):**
- Basta usar uma nova string no array `tags` ao criar/editar o caso (ex.: `tags: ["operacao_prato"]`). Nada de migration.

---

## 6. Casos manuais (MVP)

Para cadastrar casos **sem** geração por IA/Tavily, use o fluxo manual:

1. **Schema:** Cada caso tem `categories` (string[]), `hynekScale` (enum CE_I–CE_IV) e relação `blogPosts` (artigos do blog vinculados ao caso).
2. **Dados:** Crie um arquivo em `data/cases/<slug>.ts` seguindo o tipo `ManualCaseInput` (ver `types/manual-case.ts`): nome, descrição, local, lat/lon, data, escala Hynek, categorias, SEO, ufólogos, mídia (fotos, YouTube, Spotify), fontes.
3. **Registre** o caso em `data/cases/index.ts` e em `scripts/seed-manual-case.ts` (ou use apenas o index e importe de lá no script).
4. **Criar no banco:** `npx tsx scripts/seed-manual-case.ts <slug>` (ex.: `maria-cintra`).
5. **Blog:** Quando houver uma postagem do blog relacionada ao caso, crie um registro em `CaseBlogPost` (caseId, title, slug, url, excerpt, publishedAt); ele aparecerá na seção "Artigos do blog" no final da página do caso.
6. **Listagem:** A página `/casos` lista todos os casos com filtros por categoria, ano e escala Hynek.
