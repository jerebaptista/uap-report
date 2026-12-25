-- Table already applied on the remote Supabase project as
-- 20261222020657_create_editorial_articles. This folder brings the repo history
-- in line so local and CI databases can map the same table.
-- Idempotent: safe to run again on a database that already has this table.
-- Do not apply this file to production with prisma migrate deploy.
-- The remote Storage bucket migration 20261222015256_create_case_media_storage_bucket
-- is not modelled in Prisma and is not copied here.

CREATE TABLE IF NOT EXISTS "editorial_articles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID NOT NULL,
    "linear_issue_identifier" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "slug" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'pt-BR',
    "body_markdown" TEXT NOT NULL,
    "summary" TEXT,
    "seo_metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "evidence_notes" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "editorial_status" TEXT NOT NULL DEFAULT 'draft',
    "version" INTEGER NOT NULL DEFAULT 1,
    "author_agent" TEXT NOT NULL DEFAULT 'ChatGPT',
    "researched_at" TIMESTAMPTZ(6),
    "reviewed_at" TIMESTAMPTZ(6),
    "approved_at" TIMESTAMPTZ(6),
    "approver" TEXT,
    "editorial_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "editorial_articles_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "editorial_articles_editorial_status_check" CHECK ("editorial_status" IN ('draft', 'ready_for_review', 'approved', 'superseded')),
    CONSTRAINT "editorial_articles_version_check" CHECK ("version" > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS "editorial_articles_case_id_version_key" ON "editorial_articles"("case_id", "version");
CREATE UNIQUE INDEX IF NOT EXISTS "editorial_articles_linear_issue_identifier_version_key" ON "editorial_articles"("linear_issue_identifier", "version");
CREATE INDEX IF NOT EXISTS "editorial_articles_case_id_idx" ON "editorial_articles"("case_id");
CREATE INDEX IF NOT EXISTS "editorial_articles_issue_idx" ON "editorial_articles"("linear_issue_identifier");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'editorial_articles_case_id_fkey'
  ) THEN
    ALTER TABLE "editorial_articles"
      ADD CONSTRAINT "editorial_articles_case_id_fkey"
      FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

ALTER TABLE "editorial_articles" ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE "editorial_articles" IS 'Editorial article drafts and approved versions, kept separate from canonical UAP case ingestion data.';
COMMENT ON COLUMN "editorial_articles"."body_markdown" IS 'Full editorial article in Markdown. Claude consumes this field for downstream video production.';
COMMENT ON COLUMN "editorial_articles"."evidence_notes" IS 'Research quality, evidence classification, limitations and source/evidence matrix metadata.';
