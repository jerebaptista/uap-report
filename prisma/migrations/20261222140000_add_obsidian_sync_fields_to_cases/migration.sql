-- Columns already applied on the remote Supabase project as
-- 20261222014055_add_obsidian_sync_fields_to_cases. This folder brings the repo
-- history in line so local and CI databases can read the same columns.
-- Idempotent: safe to run again on a database that already has these columns.
-- Do not apply this file to production with prisma migrate deploy.

ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "case_code" TEXT;
ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "fenom_id" TEXT;
ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "obsidian_markdown" TEXT;
ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "open_questions" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "cases_case_code_unique_idx" ON "cases" ("case_code") WHERE "case_code" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "cases_fenom_id_idx" ON "cases" ("fenom_id");

COMMENT ON COLUMN "cases"."case_code" IS 'ID canonico de 4 caracteres do Obsidian (ex.: "8579").';
COMMENT ON COLUMN "cases"."fenom_id" IS 'Referencia externa opcional do Fenomenum.';
COMMENT ON COLUMN "cases"."obsidian_markdown" IS 'Texto completo da ficha do caso no Obsidian.';
COMMENT ON COLUMN "cases"."open_questions" IS 'Divergencias, lacunas e questoes em aberto extraidas da ficha do Obsidian.';
