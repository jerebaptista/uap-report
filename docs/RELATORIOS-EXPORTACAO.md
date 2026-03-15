# Relatórios e exportação de casos (futuro)

Este doc descreve a base já existente para, no futuro, permitir que o usuário **gere relatórios** de casos por ano, ambiente, fenômeno, escala Hynek, cidade, etc., e **exporte** em Excel, JSON, PDF, etc.

## É possível?

Sim. Os dados e filtros já estão estruturados para isso.

## O que já existe

### 1. Fonte única de casos

- **`getAllCasesForList()`** — retorna todos os casos em formato de listagem (`CaseListItem`).
- **`getCasesFiltered(filters)`** — retorna os casos já filtrados. Usado pela página `/casos` e preparado para ser usado por relatórios e exportação.

Ambos em: `app/casos/[slug]/data/index.ts`.

### 2. Parâmetros de filtro (`CaseListFilters`)

| Parâmetro        | Tipo   | Uso atual / futuro                          |
|------------------|--------|---------------------------------------------|
| `categoria`      | string | Categoria do caso (avistamento, abducao…)   |
| `ano`            | number | Ano do evento                               |
| `hynek`          | string | Escala Hynek (NL, CE_I, CE_III_B…)         |
| `q`              | string | Busca em título/resumo                      |
| `phenomenonTag`  | string | Tag de fenômeno (ex.: humanóide)           |
| `environmentTag` | string | Tag de ambiente (ex.: urbano)              |

Para **cidade/estado**: hoje dá para derivar de `locationName` (ex.: lógica em `lib/stats.ts`: `extractUF`, `extractCity`). No futuro pode-se adicionar `cidade` e `estado` em `CaseListFilters` e filtrar por eles.

### 3. Dados por caso (`CaseListItem`)

Cada item tem: `slug`, `title`, `summary`, `year`, `locationName`, `hynekScale`, `categories`, `phenomenonTags`, `environmentTags`. Suficiente para tabelas e exportação.

## Como implementar a exportação depois

1. **Obter a lista filtrada**  
   Chamar `getCasesFiltered(filters)` com os critérios escolhidos pelo usuário (ano, ambiente, fenômeno, escala, etc.). A página de estatísticas (ou uma tela “Relatórios”) pode montar esse objeto `filters` a partir de formulário ou da URL.

2. **Exportar em cada formato**
   - **JSON**: `JSON.stringify(cases, null, 2)` e download (ou API que retorne esse JSON).
   - **Excel**: usar lib como `xlsx` (SheetJS) ou `exceljs` para montar uma planilha a partir do array de casos e fazer download.
   - **PDF**: usar `@react-pdf/renderer`, `jspdf` ou geração no servidor para montar um relatório em PDF a partir da mesma lista.

3. **Onde colocar o fluxo**  
   Ex.: botão “Exportar” na página de estatísticas ou em `/casos` que chame uma API Route (ex.: `POST /api/relatorios/export`) recebendo os filtros e o formato (excel | json | pdf); a rota chama `getCasesFiltered(filters)` e gera o arquivo.

## Resumo

- **Sim, é possível** gerar relatórios por ano, ambiente, fenômeno, escala, cidade, etc., e exportar em Excel, JSON, PDF.
- A **lista filtrada** já está centralizada em **`getCasesFiltered(filters)`**; basta usá-la na UI de relatórios e nas funções de exportação quando for implementar.
