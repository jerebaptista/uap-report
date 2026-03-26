# Organização de dados e pastas — análise e proposta

Este documento analisa a estrutura atual e sugere uma organização melhor antes de migrar para Supabase + Directus, alinhada a:

- **Caso** = detalhes do caso + fotos + links (Spotify, YouTube, URLs)
- **Envolvidos** = nome + foto + descrição + casos associados (incluindo ufólogos; no futuro, filtrar casos por ufólogo)

---

## 1. Situação atual

### 1.1 Onde estão os dados

| Conteúdo | Localização | Uso |
|----------|-------------|-----|
| Casos (completos, UI) | `app/casos/[slug]/data/casos/*.ts` | Página do caso, listagem, mapa, estatísticas |
| Índice e funções de caso | `app/casos/[slug]/data/index.ts` | getCaseBySlug, getAllCasesForList, filtros, mapa, envolvidos |
| Envolvidos | `app/casos/[slug]/data/envolvidos/*.ts` + `index.ts` | Drawer na página do caso; “casos associados” é derivado varrendo todos os casos |
| Casos “manuais” (Prisma) | `data/cases/*.ts` | Scripts (seed, update) para o banco; formato diferente de CasePageData |
| Fotos do caso e do envolvido | `public/casos/<pasta>/` | Hero, galeria do relato, avatar (`profilePic` em `data/people`) |

### 1.2 Problemas da organização atual

1. **Dados dentro da rota dinâmica**  
   Toda a fonte de verdade de casos e envolvidos fica em `app/casos/[slug]/data/`. Assim fica parecendo que os dados “pertencem” à rota `[slug]`, quando na verdade são um domínio global (casos + pessoas).

2. **Duas fontes de “caso”**  
   - `app/.../data/casos/` → CasePageData (UI, rico).  
   - `data/cases/` → ManualCaseInput (scripts/Prisma).  
   Duas estruturas e dois lugares para manter.

3. **Envolvidos sem destaque para ufólogos**  
   Envolvidos têm `occupation` (ex.: `"testemunha"`, `"ufologo"`). A relação “caso ↔ envolvido” hoje é: no caso, `sections.envolvidos = [{ slug }]`; “casos associados” ao envolvido é calculado no `index.ts` varrendo todos os casos. Para “filtrar casos por ufólogo” no futuro, basta ter essa relação (caso ↔ pessoa) e o campo que identifica ufólogo; não é necessário filtrar por outras ocupações.

4. **Fotos e links espalhados**  
   - Fotos: paths no caso (`heroImageUrl`, `relatoImages`) e em `data/people` (`profilePic`) + ficheiros em `public/casos/<pasta-do-caso>/`.  
   - Links: dentro do caso em `sections` (youtube_videos, spotify_podcasts, midia_embasamento, links_externos) e em `sources`.  
   Conceitualmente está correto (caso = detalhes + fotos + links); a confusão é mais de pastas do que de modelo.

---

## 2. Proposta de organização de pastas (repositório)

Objetivo: **uma única fonte de dados de domínio**, separada das rotas, e preparada para depois virar tabelas no Supabase.

### 2.1 Estrutura sugerida

```
data/
  casos/
    index.ts              # getCaseBySlug, getAllCasesForList, getCasesForMap, getCasesFiltered, etc.
    caso-maria-cintra.ts
    caso-mascaras-de-chumbo.ts
  envolvidos/
    index.ts              # getEnvolvidoBySlug, getEnvolvidoWithCases (ou buildEnvolvidoMap a partir dos casos)
    maria-jose-cintra.ts
    jacques-vallee.ts
    ...
  resolve-relato-images.server.ts   # se continuar necessário (resolve relatoImages / photosFolder)

app/
  casos/
    [slug]/
      page.tsx
      components/
    page.tsx
  ...

public/
  casos/
    <pasta-caso>/         # fotos do caso (hero, galeria)
  envolvidos/
    <slug>.png            # foto do envolvido
```

**Vantagens:**

- **Domínio claro:** tudo que é “dado de caso” e “dado de envolvido” fica em `data/`.
- **Rotas só com UI:** `app/casos/[slug]/` fica só com página e componentes; importa de `@/data/casos` e `@/data/envolvidos`.
- **Uma fonte de caso:** removemos (ou unificamos) `data/cases/` dos scripts; os scripts passam a usar a mesma estrutura de caso que a app (ou leem do Supabase, no futuro).
- **Preparado para Supabase:** quando o banco existir, `data/casos` e `data/envolvidos` podem ser substituídos por chamadas à API/Prisma sem mudar onde a app importa (`@/data/...` pode apontar para um módulo que lê do DB).

### 2.2 O que fazer na prática

1. Criar `data/casos/` e `data/envolvidos/` na raiz.
2. Mover os arquivos de `app/casos/[slug]/data/casos/*.ts` → `data/casos/`.
3. Mover os arquivos de `app/casos/[slug]/data/envolvidos/*.ts` → `data/envolvidos/`.
4. Mover a lógica de `app/casos/[slug]/data/index.ts` para `data/casos/index.ts` (e, se fizer sentido, parte para `data/envolvidos/index.ts`), mantendo as mesmas funções e tipos exportados.
5. Mover `resolve-relato-images.server.ts` para `data/` (ou manter em `app/casos/[slug]/` se depender de path da rota; senão, em `data/`).
6. Atualizar todos os imports:
   - `@/app/casos/[slug]/data` → `@/data/casos`
   - `@/app/casos/[slug]/data/envolvidos` → `@/data/envolvidos`
   - E quaisquer imports relativos aos casos/envolvidos.
7. Decidir o que fazer com `data/cases/` (manual/Prisma): unificar com `data/casos/` (um formato que sirva UI e scripts) ou manter só até a migração para Supabase e depois deprecar.

---

## 3. Modelo conceitual: Caso vs Envolvidos (para o banco)

Pensando em Directus + Supabase e no filtro futuro “casos por ufólogo”.

### 3.1 Caso

- **Um registro = um caso** com:
  - Detalhes: slug, título, local, data, ano, precisão, hora, coordenadas, escala Hynek, tags (fenômeno, ambiente), objeto, entidade, etc.
  - Conteúdo: relato (texto), SEO, keywords.
  - **Fotos:** lista de imagens do caso (hero + galeria). Pode ser:
    - JSON no próprio registro (ex.: `relatoImages: [{ src, caption }]`), ou
    - Tabela separada `case_photos(case_id, url, caption, order, is_hero)`.
  - **Links:** YouTube, Spotify, URLs externas, fontes. Podem ficar em JSON (ex.: `sections.youtube_videos`, `sections.spotify_podcasts`, `sources`) ou em tabelas normalizadas (ex.: `case_links(case_id, type, url, title)`). Para Directus, JSON costuma ser mais simples de editar num único form.

Resumo: **Caso = detalhes + fotos + links** num único recurso (ou com poucas tabelas relacionadas).

### 3.2 Envolvidos (pessoas)

- **Um registro = uma pessoa** com:
  - Nome, slug, foto (URL), descrição.
  - **Ocupação:** ex. `testemunha`, `ufologo`, `militar`, `jornalista`.  
    Para o filtro “só por ufólogo”, basta um campo que identifique ufólogo:
  - Opção A: `occupation: string` (e filtrar onde `occupation === "ufologo"`).
  - Opção B: `is_ufologist: boolean` (mais explícito para o filtro; você pode derivar do occupation na UI).

- **Casos associados:** relação **muitos-para-muitos** caso ↔ pessoa:
  - Tabela de junção: `case_envolvidos(case_id, person_id, role)`.
  - **Papel no caso (role):** `abduzido` | `testemunha` | `investigador` | `outro`. Permite contar quantos abduzidos há por caso (ex.: “2 abduzidos”).
  - No caso: lista de refs com slug + role; na pessoa: casos em que participa (derivado da junção).

Assim você tem: **Envolvido = nome + foto + descrição + casos associados** (via tabela de junção). Ufólogos são envolvidos com `occupation = "ufologo"`. A contagem de **abduzidos** por caso vem de `sections.envolvidos` onde `role === "abduzido"` (ou no banco: `CaseEnvolvido.role`).

### 3.3 Seres avistados no caso

- **Um caso pode ter vários seres.** Cada ser tem: altura, aparência, raça, comportamento, comunicação (e opcionalmente atributos extras).
- No tipo: `CasePageData.beings: CasePageBeing[]`; no banco: tabela `CaseBeing(caseId, order, height, appearance, race, behavior, communication, attributes)`.
- **Quantidade de seres** = `beings.length` (ou no banco: `COUNT` de `CaseBeing` por caso). Ex.: Caso Maria Cintra = 1 ser; outros casos podem ter 2, 3 ou mais.
- O campo `entity` (tags agregadas: raca, aparencia, altura, etc.) continua para filtros; pode ser preenchido em paralelo ou derivado dos `beings` ao agregar tags.

### 3.4 Filtro "Casos por ufólogo"

- Consulta: “Casos em que existe pelo menos um envolvido ufólogo.”
- Em SQL: casos que tenham em `case_envolvidos` uma pessoa com `occupation = 'ufologo'` (ou `is_ufologist = true`).
- Não é necessário filtrar por outras ocupações; o modelo suporta só esse filtro sem complicar.

---

## 4. Resumo das decisões

| Tema | Proposta |
|------|----------|
| **Pastas** | Dados de domínio em `data/casos/` e `data/envolvidos/` na raiz; `app/casos/[slug]/` só página e componentes. |
| **Caso** | Um recurso “caso” = detalhes + fotos (lista/JSON ou tabela) + links (JSON ou tabela). |
| **Envolvidos** | Um recurso “pessoa” = nome + foto + descrição + ocupação; relação N:N com casos (`case_envolvidos`); em cada caso, **role** = abduzido, testemunha, investigador ou outro (contagem de abduzidos). |
| **Seres** | Lista `beings[]` por caso (altura, aparência, raça, etc.); quantidade = `beings.length`; no banco: tabela `CaseBeing`. |
| **Contagens** | `getBeingsCount(case)` e `getAbduzidosCount(case)` em `lib/case-counts.ts`. |
| **Ufólogos** | Campo em pessoa: `occupation = "ufologo"` (ou `is_ufologist`). Filtro futuro: casos que tenham pelo menos um envolvido com esse valor. |
| **Fonte única** | Unificar ou eliminar `data/cases/` (manual/Prisma) com `data/casos/` para não ter duas fontes de caso. |

Se quiser, o próximo passo pode ser aplicar a reorganização de pastas (criar `data/`, mover arquivos e ajustar imports) e, em seguida, alinhar o schema do Prisma/Supabase a esse modelo (Caso + Envolvidos + case_envolvidos + occupation/is_ufologist).

---

## 3. Envolvidos: testemunhas, vítimas e óbitos

Na seção **Envolvidos** de cada caso entram pessoas com papéis distintos:

| Tipo | Descrição | No banco |
|------|-----------|----------|
| **Testemunhas** | Quem presenciou ou relatou (ex.: Maria Cintra). | `Envolvido.occupation = "testemunha"` (ou outro); `CaseEnvolvido.role` pode refinar. |
| **Vítimas** | Pessoas que sofreram o evento (abduzidos, feridos, etc.). | `Envolvido.occupation = "vitima"`; em `CaseEnvolvido` pode haver `obito = true` quando a vítima veio a óbito **nesse caso**. |
| **Militares / Ufólogos / Outros** | Investigadores, pesquisadores, etc. | `occupation` e `role` conforme o caso. |

- **Quantidade de seres** e **quantidade de objetos**: continuam no próprio Caso (beings[], object/objects).
- **Quantidade de testemunhas e vítimas**: derivadas de `CaseEnvolvido` + `Envolvido.occupation`.
- **Óbitos**: (1) casos com fenômeno "óbito" (`phenomenonTags`); (2) vítimas com `CaseEnvolvido.obito = true`. A estatística "Qtd. de Óbitos" pode usar um ou ambos no futuro.

Na página de estatísticas, o bloco **Detalhes das testemunhas e vítimas** agrega **todas** as pessoas vinculadas aos casos (testemunhas + vítimas + demais), por sexo, faixa etária e ocupação. Filtro por tipo (só testemunhas / só vítimas) fica para depois.
