# Como enviar o conteúdo de um novo caso

Use **YAML** ou **JSON**. YAML é mais fácil de editar (texto longo, listas, sem escapar aspas). Eu converto para o código em `app/casos/[slug]/data.ts`.

---

## 1. Topo

| Você envia | Uso na página |
|------------|----------------|
| **nome_caso** | Nome do caso (ex.: "Caso Maria Cintra") |
| **cidade_estado** | "Cidade, Estado" (ex.: "Lins, São Paulo") |
| **data** | Data no formato que você tiver: "25 de agosto de 1968" ou "agosto de 1968" ou "1968". Eu normalizo para `date` + `datePrecision` (exact/month/year). |
| **meta_title** | Título H1 + SEO (ex.: "Caso Maria Cintra (1968): a enfermeira que deu água a uma visitante extraterrestre em Lins") |
| **meta_description** | Descrição curta para SEO e subtítulo da página |
| **imagem_hero** | Caminho da imagem no site (ex.: `/casos/maria-cintra/caso-maria-cintra.png`). Você coloca o arquivo em `public/casos/<slug>/`. |
| **escala_hynek** | CE_I, CE_II, CE_III ou CE_IV |

---

## 2. Relato (texto)

Envie o texto em **blocos separados por linha em branco**. Para títulos e listas use:

- **h2.** no início da linha → vira `<h2>`
- **h3.** → `<h3>`
- **h4.** → `<h4>` (se quiser; hoje a página já suporta h2)
- Lista: linhas começando com **`- `** viram `<ul><li>...</li></ul>`

Exemplo:

```yaml
relato: |
  O Caso Maria Cintra é um dos episódios mais curiosos da ufologia brasileira...

  h2. O início do incidente

  Na madrugada daquele dia, por volta das 5 horas...

  h2. Evidências observadas

  No local foram observadas:
  - pegadas no chão
  - uma depressão circular no gramado
  - vegetação chamuscada
```

---

## 3. Metatags (tags para SEO / filtros)

Lista de strings. Ex.: `["caso maria cintra", "ufologia brasileira", "encontro imediato terceiro grau"]`

---

## 4. Imagens do relato + legenda

Lista de itens: **src** (caminho no site) e **caption** (legenda).

Exemplo:

```yaml
imagens_relato:
  - src: /casos/maria-cintra/maria-jose-cintra.png
    caption: Dona Maria José Cintra dos Santos, a protagonista do caso.
  - src: /casos/maria-cintra/caso-maria-cintra-local-1.jpg
    caption: Maria Cintra indica o local no gramado...
```

Os arquivos ficam em `public/casos/<slug>/`.

---

## 5. Envolvidos

Para cada pessoa: **nome**, **função** (testemunha, ufólogo, militar, jornalista, etc.) e **foto** (caminho, opcional).

Exemplo:

```yaml
envolvidos:
  - nome: Maria José Cintra dos Santos
    funcao: testemunha
    foto: /casos/maria-cintra/maria-jose-cintra.png
  - nome: Major Zani
    funcao: militar
    foto: /casos/maria-cintra/major-zani.jpg
```

---

## 6. Mídia

- **spotify**: uma URL do episódio (ex.: `https://open.spotify.com/episode/...`)
- **youtube**: lista de URLs de vídeos

Exemplo:

```yaml
spotify: https://open.spotify.com/episode/5vFPv8H1uCYY88O6G4Imhb?si=...
youtube:
  - https://www.youtube.com/watch?v=tzUcqKURIPc&t=1s
  - https://www.youtube.com/watch?v=QtSubOQj4Wk
```

---

## 7. Referências

Lista de links: **url** e **título** (opcional; se não mandar, uso o domínio ou a URL).

Exemplo:

```yaml
referencias:
  - url: https://www.ovnihoje.com/2021/08/15/revisitando-o-caso-lins...
    titulo: Revisitando o Caso Lins — OVNI Hoje
  - url: https://arquivoufo.eurisko.com.br/2017/09/01/caso-maria-cintra...
    titulo: Caso Maria Cintra e Leoncio Nunes Viana
```

---

## Exemplo completo em YAML

```yaml
# Identificação (slug = nome normalizado para URL, ex.: caso-maria-cintra)
slug: caso-maria-cintra

# —— TOPO ——
nome_caso: Caso Maria Cintra
cidade_estado: Lins, São Paulo
data: 25 de agosto de 1968
meta_title: "Caso Maria Cintra (1968): a enfermeira que deu água a uma visitante extraterrestre em Lins"
meta_description: "Conheça o Caso Maria Cintra, um relato ufológico ocorrido em 1968 em São Paulo envolvendo o avistamento de uma possível criatura humanoide."
imagem_hero: /casos/maria-cintra/caso-maria-cintra.png
escala_hynek: CE_III

# —— RELATO (sintaxe h2., h3., listas com - ) ——
relato: |
  O Caso Maria Cintra, também conhecido como Caso Lins...

  h2. O início do incidente
  Na madrugada daquele dia...

  h2. Evidências observadas
  No local foram observadas:
  - pegadas no chão
  - uma depressão circular no gramado

# —— METATAGS ——
tags:
  - caso maria cintra
  - ufologia brasileira

# —— IMAGENS DO RELATO ——
imagens_relato:
  - src: /casos/maria-cintra/maria-jose-cintra.png
    caption: Dona Maria José Cintra dos Santos, a protagonista do caso.

# —— ENVOLVIDOS ——
envolvidos:
  - nome: Maria José Cintra dos Santos
    funcao: testemunha
    foto: /casos/maria-cintra/maria-jose-cintra.png

# —— MÍDIA ——
spotify: https://open.spotify.com/episode/5vFPv8H1uCYY88O6G4Imhb?si=...
youtube:
  - https://www.youtube.com/watch?v=tzUcqKURIPc&t=1s

# —— REFERÊNCIAS ——
referencias:
  - url: https://www.ovnihoje.com/2021/08/15/revisitando-o-caso-lins...
    titulo: Revisitando o Caso Lins
```

---

## Se preferir JSON

Mesma estrutura; apenas use chaves em inglês/snake_case e strings entre aspas. Para o texto longo do relato, pode ser uma string com `\n` ou um array de parágrafos que eu uno. Ex.:

```json
{
  "slug": "caso-maria-cintra",
  "nome_caso": "Caso Maria Cintra",
  "cidade_estado": "Lins, São Paulo",
  "data": "25 de agosto de 1968",
  "meta_title": "Caso Maria Cintra (1968): ...",
  "meta_description": "...",
  "imagem_hero": "/casos/maria-cintra/caso-maria-cintra.png",
  "escala_hynek": "CE_III",
  "relato": "O Caso Maria Cintra...\n\nh2. O início do incidente\n\nNa madrugada...",
  "tags": ["caso maria cintra", "ufologia brasileira"],
  "imagens_relato": [{ "src": "/casos/...", "caption": "..." }],
  "envolvidos": [{ "nome": "Maria José Cintra dos Santos", "funcao": "testemunha", "foto": "/casos/..." }],
  "spotify": "https://open.spotify.com/episode/...",
  "youtube": ["https://www.youtube.com/watch?v=..."],
  "referencias": [{ "url": "https://...", "titulo": "..." }]
}
```

---

## Resumo

| Formato | Vantagem |
|---------|----------|
| **YAML** | Fácil de colar, editar e ler; multilinha natural. |
| **JSON** | Estruturado; bom se você gerar por script. |

Pode enviar em **YAML** ou **JSON** com os blocos acima. Eu adapto ao `CasePageData` e adiciono o caso em `app/casos/[slug]/data.ts` (e, se precisar, crio a pasta `public/casos/<slug>/` e o README com os nomes das imagens esperados).
