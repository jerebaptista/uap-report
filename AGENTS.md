<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UAP Report — política de mídia (HEN-580)

Decisão editorial (25/12/2026): o UAP Report faz curadoria aberta de conteúdo já público na internet. A prioridade de segurança é impedir escrita, exclusão ou destruição do banco e do Storage — não ocultar mídia.

- Mídias com `restricted_pending` permanecem visíveis na wiki v1.
- Remoção sob demanda: se o autor reclamar, use `contato@uapreport.app`.
- Não feche a leitura pública do bucket `case-media` por causa de direito de uso pendente.

Nota: o bloco operacional mais amplo do `AGENTS.md` (citar caso pelo ID, mapa de onde fica cada coisa) ainda está só na PR #12 (`docs/contexto-e-id-do-caso`). Quando essa PR entrar em `develop`, a frase antiga “o site só mostra mídia aprovada” deve seguir esta política, não a regra anterior.
