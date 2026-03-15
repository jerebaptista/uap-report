# Configuração do Directus (e estado do Supabase)

## Estado do Supabase

O **schema Prisma** está alinhado ao modelo de dados (Case, Envolvido, CaseEnvolvido, CaseBeing, CaseSource, etc.) e configurado para PostgreSQL no Supabase.

**Sincronizar o Supabase** = criar as tabelas no banco a partir do `prisma/schema.prisma`:

1. **Variáveis de ambiente**  
   No `.env` (copie do `.env.example`), preencha:
   - `DATABASE_URL` — connection string do Supabase (porta **6543**, com `?pgbouncer=true` para uso no app).
   - `DIRECT_URL` — connection string **direta** (porta **5432**) para migrations.  
   Valores em: [Supabase Dashboard](https://supabase.com/dashboard) → seu projeto → **Settings** → **Database**.

2. **Enviar o schema para o banco**
   - **Opção A (rápida, sem histórico de migrações):**
     ```bash
     npm run db:push
     ```
   - **Opção B (com migrações versionadas):**
     ```bash
     npx prisma migrate dev --name init
     ```
     Depois, em produção/host: `npx prisma migrate deploy`.

3. **Conferir**  
   `npm run db:studio` abre o Prisma Studio no banco; você pode ver as tabelas no Supabase (Table Editor) também.

Se você já rodou `db:push` ou `migrate deploy` contra o projeto Supabase, o **Supabase já está sincronizado** com o schema atual.

---

## Próximo passo: configurar o Directus

O **Directus** é um CMS headless que pode usar o **mesmo banco PostgreSQL** do Supabase. Assim, você edita casos, envolvidos e relações no painel do Directus, e o Next.js continua usando Prisma (ou a API do Directus) para ler os dados.

### 1. Onde rodar o Directus

- **Local (Docker):** ideal para desenvolvimento.
- **Directus Cloud** ou **VPS:** apontando a conexão para o PostgreSQL do Supabase (usar a connection string direta, porta 5432, sem pgbouncer para o Directus).

### 2. Conexão com o Supabase (PostgreSQL)

Use a **connection string direta** do Supabase (porta **5432**), não a do pooler (6543):

```
postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
```

Ou a **URI “Session mode”** que o Supabase mostra em **Settings → Database** (Transaction mode não é adequado para o Directus).

### 3. Usar o banco existente (Database as Source)

Na **primeira configuração** do Directus (wizard de instalação):

- Escolha **“Use existing database”** / **“Database as Source”**.
- Informe a connection string do PostgreSQL (Supabase) acima.
- O Directus vai **ler o schema já criado pelo Prisma** e expor as tabelas como coleções (Case → `case`, Envolvido → `envolvido`, etc.).

Assim você não duplica tabelas: o mesmo banco que o Prisma usa é o que o Directus administra.

### 4. Ajustes no Directus após conectar

- **Nomes:** Directus costuma pluralizar ou usar snake_case. Ajuste os “Display Names” das coleções para ficarem legíveis (ex.: Case → Casos).
- **Relacionamentos:** Directus detecta FKs; confira os relacionamentos entre Case ↔ CaseBeing, Case ↔ CaseEnvolvido ↔ Envolvido, etc.
- **Campos JSON:** `address`, `sections`, `object`, `entity`, `fontes`, `attributes` são JSON; o Directus os exibe como “JSON” ou “Interface” e permite edição no painel.
- **Enums:** O enum `HynekScale` no Prisma vira um campo tipo dropdown; você pode mapear os valores no Directus para os mesmos do Prisma.

### 5. (Opcional) API do Directus e app Next.js

Depois de configurado, você pode:

- Manter o app lendo pelo **Prisma** (Supabase como única fonte) e usar o Directus só para **edição** (admin).
- Ou passar a ler **via API REST/GraphQL do Directus** e usar o Directus como backend de conteúdo. Nesse caso, a “fonte de verdade” passa a ser o que está no Directus (mesmo banco).

---

## Resumo

| Item | Estado |
|------|--------|
| Schema Prisma | Pronto (Case, Envolvido, CaseBeing, CaseEnvolvido, etc.) |
| Supabase “sincronizado” | Sim, quando `db:push` ou `migrate deploy` foi executado contra o projeto |
| Directus | Conectar ao mesmo PostgreSQL (Supabase) em modo “existing database” e ajustar nomes/relacionamentos/JSON conforme acima |

Se quiser, no próximo passo podemos detalhar um `docker-compose.yml` para subir o Directus em local apontando para o seu `.env` (sem expor a senha no repositório).
