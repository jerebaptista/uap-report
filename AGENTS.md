<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UAP Report

Regras para qualquer IA que trabalhe neste repositório. Escreva para o Henrique em português do Brasil, com frases curtas.

## O caso é chamado pelo ID

Cada caso tem um ID único de 4 dígitos, gravado em `cases.case_code`. Exemplo: `8780`, Caso Ceres.

- Em conversa, issue, commit, PR, comentário de código, teste e log, cite o caso pelo ID. Na primeira vez, junte o nome: "8780, Caso Ceres". Depois, só o ID.
- Em nome de pasta, arquivo ou conversa, use `ID_slug`: `8780_caso-ceres`.
- O ID é texto, não número. Alguns começam com zero, como `0950`.
- Não use o UUID (`cases.id`) nem o `fenom_id` para falar de um caso. O UUID é a chave interna do banco, e o `fenom_id` (`fnm-1353`) é a linha do caso em `case_index`.
- Caso que ainda não foi pesquisado não tem ID de 4 dígitos. Cite pelo `fenom_id`.
- Não invente nem reaproveite um ID.

No código, o campo é `caseCode` (`prisma/schema.prisma` e `src/domain/case.ts`).

## Onde fica cada coisa

| Assunto | Lugar |
| -- | -- |
| Código, schema e migrations | Este repositório |
| Texto e dados dos casos, índice, artigos | Supabase. É a fonte |
| Imagens e áudios dos casos | Supabase Storage |
| PDFs e documentos dos casos | Google Drive do projeto, em pasta restrita, uma subpasta `ID_slug` por caso |
| Endereço de cada mídia | `media_assets.storage_url` |
| Leitura dos casos e ligações entre eles | Vault do Obsidian, em repositório privado. É uma cópia gerada a partir do Supabase |
| Estratégia, linha editorial, processo | Documentação do Henrique, em repositório privado |
| Tarefas e prazos | Linear, time UAP Report |

O caminho é um só: pesquisa, Supabase, sincronização, vault. Correção de caso é feita no Supabase, nunca no vault.

## Regras

1. **Este repositório é público.** Não traga para cá texto de caso, mídia, chave, e-mail, link do Drive nem nada dos repositórios privados.
2. Mídia com direito de uso pendente (`restricted_pending`) aparece no site. Siga a política de mídia, no fim deste arquivo. Não mude a licença nem a aprovação de uma mídia sem o sim do Henrique.
3. Um `storage_url` pode ser de imagem (Supabase) ou de documento (Drive). Documento vira link, não imagem na página. A pasta do Drive é restrita. Como o visitante abre um PDF: A validar.
4. O endereço das mídias pode mudar. Leia sempre de `media_assets` e nunca monte o endereço no código.
5. Não invente dado de caso. O que falta fica como "A validar".
6. PR aponta para `develop`. Merge na `main`, migration no banco de produção e publicação só com o sim do Henrique.

## UAP Report: política de mídia (HEN-580)

Decisão editorial (25/12/2026): o UAP Report faz curadoria aberta de conteúdo já público na internet. A prioridade de segurança é impedir escrita, exclusão ou destruição do banco e do Storage, não ocultar mídia.

- Mídias com `restricted_pending` permanecem visíveis na wiki v1.
- Remoção sob demanda: se o autor reclamar, use `contato@uapreport.app`.
- Não feche a leitura pública do bucket `case-media` por causa de direito de uso pendente.
