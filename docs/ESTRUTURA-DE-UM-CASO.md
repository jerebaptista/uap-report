# O que um caso precisa ter para alimentar a base

Este documento descreve todos os campos e a estrutura necessária para cadastrar um novo caso no UAP Report. Os dados alimentam a página do caso, a listagem, o mapa, os gráficos de estatísticas e a busca.

---

## Onde o caso fica

- **Arquivo de dados:** `app/casos/[slug]/data/casos/caso-<slug>.ts`
- **Registro no índice:** incluir o caso em `app/casos/[slug]/data/index.ts` (import + entrada em `casesBySlug` e, se quiser, em `slugAliases`)
- **Imagens:** `public/casos/<pasta-do-caso>/` (a pasta é indicada em `photosFolder`)
- **Fotos de envolvidos:** `public/envolvidos/<slug-envolvido>.png` (ver `public/envolvidos/README.md`)

---

## 1. Identificação (obrigatório)

| Campo       | Tipo     | Descrição |
|------------|----------|-----------|
| `slug`     | string   | Identificador único do caso, em kebab-case (ex.: `caso-maria-cintra`). Usado na URL `/casos/[slug]`. |
| `title`    | string   | Nome do caso para exibição (ex.: "Caso Maria Cintra"). |

---

## 2. Local e data

### Obrigatório

| Campo            | Tipo     | Descrição |
|------------------|----------|-----------|
| `locationName`   | string \| null | Endereço ou nome do local em uma linha (ex.: "Sanatório Serafim Ferreira", "Morro do Vintém, Santa Rosa, Niterói - RJ"). Usado no topo da página e na listagem. |
| `date`           | string   | Data do evento em ISO (ex.: `"1968-08-25"`). Se só tiver ano: `"1968-01-01"`. |
| `datePrecision`  | `"exact"` \| `"month"` \| `"year"` | Precisão da data. `"year"` = só ano; `"month"` = mês e ano; `"exact"` = dia completo. |
| `year`           | number   | Ano do evento (ex.: `1968`). Usado em listagem, filtros e gráfico por ano. |

### Recomendado

| Campo        | Tipo     | Descrição |
|-------------|----------|-----------|
| `address`   | object   | Endereço separado: `placeName`, `street`, `neighborhood`, `city`, `state` (UF). Alimenta gráficos "Casos por estado" e "Casos por cidade". Se não informado, estado/cidade são extraídos de `locationName` quando possível. |
| `latitude`  | number \| null | Coordenada para o mapa. |
| `longitude` | number \| null | Coordenada para o mapa. |
| `timeOfDay` | number \| null | Hora do ocorrido (0–23). Ex.: 5 = 5h da manhã. Opcional; alimenta o gráfico "Casos por horário". |

**Exemplo de `address`:**
```ts
address: {
  placeName: "CAIS Clemente Ferreira (ex-Sanatório Serafim Ferreira)",
  street: "Estrada Lins-Guaiçara, Km 4",
  neighborhood: "Zona Rural",
  city: "Lins",
  state: "SP",
}
```

---

## 3. Classificação (tags e escala)

### Escala Hynek (obrigatório para classificação)

| Campo        | Tipo   | Descrição |
|-------------|--------|-----------|
| `hynekScale` | string \| null | Código da escala Hynek. Valores padronizados: `CE_I`, `CE_II`, `CE_III`, `CE_III_A`, `CE_III_B`, `CE_III_C`, `CE_III_D`, `CE_III_E`, `CE_III_F`, `CE_IV`, `CE_V`. Ver `types/hynek-scale.ts`. |

### Ambiente (onde ocorreu)

| Campo             | Tipo     | Descrição |
|------------------|----------|-----------|
| `environmentTags` | string[] | Tags de ambiente. Valores atuais em uso: `zona_rural`, `urbano`, `morro`. Novas tags podem ser adicionadas em `types/environment-tags.ts`. |

### Fenômeno (o que houve)

| Campo             | Tipo     | Descrição |
|------------------|----------|-----------|
| `phenomenonTags`  | string[] | Tags de fenômeno. Valores atuais: `humanóide`, `pouso`, `objeto_voador`, `interação`, `óbito`, `inconclusivo`. Novas em `types/phenomenon-tags.ts`. |

---

## 4. Detalhes do OBJETO (opcional)

Quando o relato descreve um objeto/nave, use a categoria **OBJETO** com subcategorias. Chaves em **snake_case**; os rótulos de exibição ficam em `types/object-tags.ts`.

| Subcategoria   | Campo no objeto | Exemplo de valor   | Label de exibição    |
|----------------|-----------------|--------------------|-----------------------|
| Formato        | `formato`       | `["sino_pera"]`    | Sino/Pera             |
| Tamanho        | `tamanho`       | `["6_8m"]`         | 6-8 m                 |
| Material       | `material`      | `["metalico_brilhante"]` | Metálico brilhante |
| Comportamento  | `comportamento` | `["pairando_ao_solo"]`   | Pairando ao solo  |

**Exemplo:**
```ts
object: {
  formato: ["sino_pera"],
  tamanho: ["6_8m"],
  material: ["metalico_brilhante"],
  comportamento: ["pairando_ao_solo"],
}
```

Para **novos valores** (ex.: novo formato ou tamanho), adicione a chave e o label em `types/object-tags.ts` nas constantes correspondentes (`*_LABELS` e `*_ORDER`).

---

## 5. Detalhes da ENTIDADE (opcional)

Quando o relato descreve um ser/entidade, use a categoria **ENTIDADE**. Chaves em **snake_case**; rótulos em `types/entity-tags.ts`.

| Subcategoria   | Campo na entidade | Exemplo de valor      | Label de exibição  |
|----------------|-------------------|------------------------|--------------------|
| Raça           | `raca`            | `["nordico"]`          | Nórdico            |
| Aparência      | `aparencia`       | `["feminina"]`         | Feminina           |
| Altura         | `altura`          | `["1_60m"]`            | 1,60 m             |
| Comunicação    | `comunicacao`     | `["verbal_limitada"]`  | Verbal limitada    |
| Comportamento  | `comportamento`   | `["calmo"]`            | Calmo              |

**Exemplo:**
```ts
entity: {
  raca: ["nordico"],
  aparencia: ["feminina"],
  altura: ["1_60m"],
  comunicacao: ["verbal_limitada"],
  comportamento: ["calmo"],
}
```

Novos valores: adicionar em `types/entity-tags.ts` nas constantes correspondentes.

---

## 6. Conteúdo (relato e mídia)

### Obrigatório

| Campo      | Tipo   | Descrição |
|-----------|--------|-----------|
| `sections` | object | Contém pelo menos `relato` e as seções que forem usadas (SEO, envolvidos, imagens, etc.). |

### Dentro de `sections`

| Campo           | Tipo     | Descrição |
|-----------------|----------|-----------|
| `relato`        | string   | Texto do relato. Suporta formatação: `h2. Título`, `h3. Subtítulo`, `**negrito**`, listas com `- item`. |
| `relatoImages`  | array    | Lista de imagens da galeria: `{ src: "/casos/pasta/arquivo.jpg", caption: "Legenda" }`. A ordem define a exibição. A primeira costuma ser a "capa" do caso. |
| `keywords`      | string[] | Palavras-chave para a busca na listagem (não são as tags de SEO). |
| `envolvidos`    | array    | Lista de referências: `[{ slug: "maria-jose-cintra" }]`. Cada slug deve ter um arquivo em `app/casos/[slug]/data/envolvidos/<slug>.ts` e, se houver foto, em `public/envolvidos/<slug>.png`. |
| `seo`           | object   | `title`, `meta_title`, `meta_description`, `tags` (tags para SEO). |
| `youtube_videos`| array    | `[{ url: "https://www.youtube.com/watch?v=...", title: "" }]`. Os vídeos aparecem como thumbnails que abrem no YouTube em nova aba. |
| `spotify_podcasts` | array | `[{ url: "https://open.spotify.com/episode/...", title: "Nome do episódio" }]`. |
| `midia_embasamento` | array | Mídia de apoio: `{ url, type: "youtube" \| "spotify" \| "photo", label?, title? }`. |

### Fora de `sections` (raiz do caso)

| Campo         | Tipo   | Descrição |
|---------------|--------|-----------|
| `sources`    | array  | **Obrigatório.** Fontes/bibliografia: `[{ url: "...", title: "Título do link" }]`. Aparecem na seção Referências. |
| `photosFolder`| string | Nome da pasta em `public/casos/` onde estão as imagens (ex.: `"maria-cintra"`). Usado quando não há `relatoImages` ou para resolver caminhos. |
| `blogPosts`   | array  | Posts do blog sobre o caso: `[{ id, title, url, excerpt?, publishedAt }]`. Pode ser `[]`. |

---

## 7. Imagens

- **Hero (topo da página):** campo `heroImageUrl` (ex.: `"/casos/maria-cintra/caso-maria-cintra-hero.png"`). Arquivo em `public/casos/<photosFolder>/`.
- **Galeria do relato:** definida em `sections.relatoImages`. Cada item tem `src` (caminho público) e `caption`. Ordem = ordem de exibição.
- **Taxonomia sugerida** (em `public/casos/<pasta>/README.md`):
  - `<slug>-hero.{ext}` → hero
  - `<slug>.{ext}` → primeira da galeria (capa)
  - `<slug>-<descrição>.{ext}` → demais fotos do relato

---

## 8. Checklist para um novo caso

- [ ] Criar `app/casos/[slug]/data/casos/caso-<slug>.ts` com tipo `CasePageData`
- [ ] Preencher: `slug`, `title`, `locationName`, `date`, `datePrecision`, `year`, `hynekScale`
- [ ] Se tiver local preciso: `address` (ao menos `city`, `state`) e/ou `latitude`, `longitude`
- [ ] Se souber a hora: `timeOfDay` (0–23)
- [ ] Tags: `environmentTags`, `phenomenonTags` (usar apenas valores existentes em `types/environment-tags.ts` e `types/phenomenon-tags.ts`, ou adicionar lá)
- [ ] Se houver objeto descrito: `object` (formato, tamanho, material, comportamento); adicionar novos valores em `types/object-tags.ts` se necessário
- [ ] Se houver entidade descrita: `entity` (raça, aparência, altura, comunicação, comportamento); adicionar novos valores em `types/entity-tags.ts` se necessário
- [ ] `sections`: `relato`, `relatoImages` (ou garantir `photosFolder`), `keywords`, `seo`, `envolvidos` (se houver)
- [ ] `sources` com pelo menos uma referência
- [ ] Registrar o caso em `app/casos/[slug]/data/index.ts` (import + `casesBySlug` e opcionalmente `slugAliases`)
- [ ] Colocar imagens em `public/casos/<photosFolder>/` e, se houver, hero em `heroImageUrl`
- [ ] Para cada envolvido: arquivo em `data/envolvidos/<slug>.ts` e, se houver foto, `public/envolvidos/<slug>.png`

---

## Referência rápida dos arquivos de tipos

| Arquivo | Conteúdo |
|---------|----------|
| `types/case-page-data.ts` | Interfaces do caso (CasePageData, CasePageObject, CasePageEntity, sections, etc.) |
| `types/environment-tags.ts` | Labels e ordem das tags de ambiente |
| `types/phenomenon-tags.ts` | Labels e ordem das tags de fenômeno |
| `types/object-tags.ts` | Labels e ordem das subcategorias do objeto (formato, tamanho, material, comportamento) |
| `types/entity-tags.ts` | Labels e ordem das subcategorias da entidade (raça, aparência, altura, comunicação, comportamento) |
| `types/hynek-scale.ts` | Escala Hynek padronizada |

Casos de exemplo completos: `app/casos/[slug]/data/casos/caso-maria-cintra.ts` e `caso-mascaras-de-chumbo.ts`.
