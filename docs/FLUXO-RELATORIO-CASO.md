# Fluxo: criar caso com IA (Tavily + OpenAI)

## Visão geral

1. **Entrada:** nome do caso (+ data e local opcionais).
2. **Tavily** busca na internet por fontes (Brasil, até 15 resultados, profundidade “advanced”).
3. **OpenAI** recebe o contexto (títulos, URLs e conteúdo das fontes) e gera um **JSON** com o relatório estruturado.
4. O JSON é validado e salvo no banco: **Case** + **Sources**.

## Estrutura do relatório (entrada do usuário → saída da IA)

| Campo no prompt / DB | Descrição |
|----------------------|-----------|
| **Caso** | Nome do caso → `titulo` |
| **Data** | Opcional para refinar busca → inferida no `data` (YYYY-MM-DD ou ano) |
| **Local** | Opcional para refinar busca → `local` (cidade, estado, país) |
| **Coordenadas** | Inferidas pela IA a partir do local → `latitude`, `longitude` |
| **Categorias** | Inferidas pela IA → `phenomenonType`, `environmentType`, `credibilityType` |
| **Resumo** | 2–4 frases → `resumo` |
| **Linha do tempo** | Eventos datados → `linhaDoTempo[]` |
| **Testemunhos** | Texto reunindo depoimentos → `testemunhos` |
| **Evidências** | Descrição de fotos, vídeos, documentos → `evidencias` |
| **Explicações céticas** | Teorias alternativas → `explicacoesCeticas[]` |
| **Impacto cultural** | Repercussão, mídia → `impactoCultural` |
| **Análise** | Análise objetiva → `analise` |
| **Nota de confiabilidade** | 0–10 → `notaConfiabilidade` |
| **Fontes** | Lista título + URL → `fontes[]` (viram registros `Source`) |

## Onde está no código

- **Query Tavily:** `lib/tavily.ts` — `buildTavilyQuery()`, `searchCaseSources()`.
- **Prompt + OpenAI:** `lib/generate-case-report.ts` — `generateCaseReport()`.
- **Tipos do JSON:** `types/case-report.ts` — `CaseReportFromAI`.
- **Salvar no banco:** `lib/case-service.ts` — `saveCaseReport()`.

## Como chamar

```ts
import { generateCaseReport } from "@/lib/generate-case-report";
import { saveCaseReport } from "@/lib/case-service";

const { report, tavilyResultsCount } = await generateCaseReport({
  nomeCaso: "Caso Varginha",
  data: "1996",
  local: "Varginha MG",
});

const { caseId, slug } = await saveCaseReport(report);
// Caso criado em /casos/{slug}
```

## Próximo passo

Criar uma rota (API ou Server Action) que receba `nomeCaso`, `data?`, `local?`, chame `generateCaseReport` e `saveCaseReport`, e retorne o `slug` (ou erro). Depois, uma tela admin para preencher o formulário e disparar a geração.
