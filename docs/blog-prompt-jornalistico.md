# Prompt jornalístico — blog UAP Report (referência)

Este conteúdo está incorporado no script `scripts/generate-blog-from-google-news.ts` como instrução de sistema, com **saída em JSON** para o pipeline automático.

**Entrada real:** várias manchetes do Google News (título, link, fonte, data, trecho da descrição do RSS) — não temos o corpo completo da matéria; o modelo deve trabalhar só com o que foi fornecido e não inventar factos além disso.

Para **uma única notícia** com texto completo (workflow manual), podes colar no Secret `BLOG_OPENAI_SYSTEM_PROMPT` o teu texto longo **e** garantir que o final pede o mesmo schema JSON (ver script).
