-- Staging index of the Fenomenum cases, opened in the Supabase Table Editor. No coordinates, pins or geocoding.
-- RLS is enabled with no policies and anon/authenticated have no privileges: only the owner and the agent
-- (service role / postgres) read or write it. Rows come from `npm run db:seed:case-index`.

-- CreateEnum
CREATE TYPE "case_index_kind" AS ENUM ('individual', 'multi_place', 'series_event');

-- CreateEnum
CREATE TYPE "case_index_date_precision" AS ENUM ('exact', 'month', 'year', 'decade', 'approximate', 'unknown');

-- CreateEnum
CREATE TYPE "case_index_location_precision" AS ENUM ('neighborhood', 'city', 'region', 'country');

-- CreateEnum
CREATE TYPE "case_index_pin_status" AS ENUM ('pinned', 'no_city_cited');

-- CreateTable
CREATE TABLE "case_index" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "case_index_kind" NOT NULL,
    "country_code" CHAR(2) NOT NULL,
    "country_name" TEXT NOT NULL,
    "continent" TEXT,
    "admin_level_1" TEXT,
    "city" TEXT,
    "neighborhood" TEXT,
    "location_precision" "case_index_location_precision" NOT NULL,
    "location_reviewed" BOOLEAN NOT NULL,
    "occurred_year" SMALLINT,
    "occurred_month" SMALLINT,
    "occurred_day" SMALLINT,
    "occurred_decade" SMALLINT,
    "date_precision" "case_index_date_precision" NOT NULL,
    "date_note" TEXT,
    "date_range_start" TEXT,
    "date_range_end" TEXT,
    "publication_date_fallback" DATE,
    "pin_status" "case_index_pin_status" NOT NULL,
    "pin_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pin_needs_review" BOOLEAN,
    "source_post_id" INTEGER NOT NULL,
    "source_url" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "source_published_on" DATE NOT NULL,
    "merged_post_ids" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "external_links" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "series_id" TEXT,
    "doubt" TEXT,
    "flags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_index_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "case_index_country_code_admin_level_1_city_idx" ON "case_index"("country_code", "admin_level_1", "city");

-- CreateIndex
CREATE INDEX "case_index_occurred_year_idx" ON "case_index"("occurred_year");

-- CreateIndex
CREATE INDEX "case_index_source_post_id_idx" ON "case_index"("source_post_id");

-- Date and location sanity, kept outside Prisma (it does not model CHECK constraints).
ALTER TABLE "case_index" ADD CONSTRAINT "case_index_occurred_month_check" CHECK ("occurred_month" BETWEEN 1 AND 12);
ALTER TABLE "case_index" ADD CONSTRAINT "case_index_occurred_day_check" CHECK ("occurred_day" BETWEEN 1 AND 31);
ALTER TABLE "case_index" ADD CONSTRAINT "case_index_country_code_check" CHECK ("country_code" ~ '^[A-Z]{2}$');

-- Security: closed by default.
ALTER TABLE "case_index" ENABLE ROW LEVEL SECURITY;
-- anon and authenticated only exist on Supabase, so the plain Postgres used by CI skips this.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "case_index" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "case_index" FROM authenticated;
  END IF;
END
$$;

COMMENT ON TABLE "case_index" IS 'Fenomenum case index (staging). One row per case; city and date stay NULL when the source does not give them.';
