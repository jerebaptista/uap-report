-- PostGIS provides geography(Point, 4326) for cases.coordinates.
CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "case_status" AS ENUM ('draft', 'pending_review', 'approved', 'published');

-- CreateEnum
CREATE TYPE "hynek_scale" AS ENUM ('nl', 'dd', 'rv', 'ce_i', 'ce_ii', 'ce_iii', 'ce_iii_a', 'ce_iii_b', 'ce_iii_c', 'ce_iii_d', 'ce_iii_e', 'ce_iii_f', 'ce_iv', 'ce_v');

-- CreateEnum
CREATE TYPE "vallee_classification" AS ENUM ('an', 'ma', 'fb', 'ce');

-- CreateEnum
CREATE TYPE "location_precision" AS ENUM ('exact_site', 'neighborhood', 'city_centroid', 'state_centroid', 'region_approx', 'country_centroid', 'unknown');

-- CreateEnum
CREATE TYPE "geocode_source" AS ENUM ('manual', 'ibge_centroid', 'osm_nominatim', 'source_article');

-- CreateEnum
CREATE TYPE "date_precision" AS ENUM ('exact', 'month', 'year', 'decade', 'approximate');

-- CreateEnum
CREATE TYPE "time_precision" AS ENUM ('exact', 'approximate', 'period_only', 'unknown');

-- CreateEnum
CREATE TYPE "day_period" AS ENUM ('dawn', 'morning', 'afternoon', 'evening', 'night', 'unknown');

-- CreateEnum
CREATE TYPE "physical_effect" AS ENUM ('vehicle_failure', 'electrical_failure', 'radio_radar_interference', 'ground_marks', 'vegetation_change', 'animal_reaction', 'physiological_effect');

-- CreateEnum
CREATE TYPE "environment_tag" AS ENUM ('rural', 'urban', 'coastal', 'mountain', 'highway', 'military_facility', 'hospital', 'aerial');

-- CreateEnum
CREATE TYPE "evidence_kind" AS ENUM ('archive_photo', 'archive_video', 'radar_record', 'physical_trace');

-- CreateEnum
CREATE TYPE "source_kind" AS ENUM ('article', 'book', 'official_record', 'video', 'podcast', 'web_archive', 'other');

-- CreateEnum
CREATE TYPE "media_kind" AS ENUM ('photo', 'sketch', 'official_document', 'map_archive', 'illustration');

-- CreateEnum
CREATE TYPE "license_type" AS ENUM ('public_domain', 'gov_br_open', 'creative_commons', 'editorial_citation', 'ai_illustrative', 'restricted_pending');

-- CreateEnum
CREATE TYPE "person_sex" AS ENUM ('female', 'male', 'unknown');

-- CreateEnum
CREATE TYPE "witness_role" AS ENUM ('witness', 'victim', 'military', 'pilot', 'researcher', 'abductee', 'deceased', 'other');

-- CreateEnum
CREATE TYPE "tag_status" AS ENUM ('active', 'deprecated', 'merged');

-- CreateEnum
CREATE TYPE "tag_proposal_status" AS ENUM ('pending', 'approved', 'rejected', 'merged');

-- CreateEnum
CREATE TYPE "privacy_request_kind" AS ENUM ('rectification', 'removal');

-- CreateEnum
CREATE TYPE "privacy_request_status" AS ENUM ('received', 'in_review', 'resolved', 'rejected');

-- CreateEnum
CREATE TYPE "ingestion_batch_status" AS ENUM ('pending', 'running', 'completed', 'failed', 'cancelled');

-- CreateTable
CREATE TABLE "cases" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "status" "case_status" NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ(6),
    "occurred_on" DATE NOT NULL,
    "date_precision" "date_precision" NOT NULL,
    "occurred_year" SMALLINT NOT NULL,
    "occurred_month" SMALLINT,
    "occurred_day" SMALLINT,
    "time_of_day_hour" SMALLINT,
    "time_precision" "time_precision" NOT NULL DEFAULT 'unknown',
    "day_period" "day_period" NOT NULL DEFAULT 'unknown',
    "duration_minutes" INTEGER,
    "coordinates" geography(Point, 4326),
    "location_precision" "location_precision" NOT NULL DEFAULT 'unknown',
    "uncertainty_radius_m" INTEGER,
    "country_code" CHAR(2) NOT NULL DEFAULT 'BR',
    "admin_level_1" TEXT,
    "admin_level_2" TEXT,
    "ibge_municipality_code" CHAR(7),
    "place_name" TEXT,
    "geocode_source" "geocode_source",
    "hynek_scale" "hynek_scale",
    "vallee_classification" "vallee_classification",
    "physical_effects" "physical_effect"[] NOT NULL DEFAULT ARRAY[]::"physical_effect"[],
    "environment_tags" "environment_tag"[] NOT NULL DEFAULT ARRAY[]::"environment_tag"[],
    "evidence_kinds" "evidence_kind"[] NOT NULL DEFAULT ARRAY[]::"evidence_kind"[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_sources" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID NOT NULL,
    "source_document_id" UUID,
    "kind" "source_kind" NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT,
    "archive_url" TEXT,
    "publisher" TEXT,
    "author" TEXT,
    "reference_code" TEXT,
    "published_on" DATE,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID NOT NULL,
    "kind" "media_kind" NOT NULL,
    "storage_url" TEXT NOT NULL,
    "source_url" TEXT,
    "archive_url" TEXT,
    "author_or_collection" TEXT,
    "license_type" "license_type" NOT NULL DEFAULT 'restricted_pending',
    "attribution_text" TEXT,
    "caption" TEXT,
    "reviewed_by" TEXT,
    "is_approved" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_objects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID NOT NULL,
    "shape" TEXT,
    "size_category" TEXT,
    "material_appearance" TEXT,
    "luminosity" TEXT,
    "sound_profile" TEXT,
    "flight_behavior" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_objects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_beings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID NOT NULL,
    "archetype" TEXT,
    "apparent_height_cm" SMALLINT,
    "morphology" TEXT,
    "clothing" TEXT,
    "communication_mode" TEXT,
    "behavior" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_beings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "people" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "description" TEXT,
    "sex" "person_sex" NOT NULL DEFAULT 'unknown',
    "birth_year" SMALLINT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "people_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_witnesses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID NOT NULL,
    "person_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "role" "witness_role" NOT NULL,
    "occupation" TEXT,
    "age_years" SMALLINT,
    "age_bracket" TEXT,
    "sex" "person_sex",
    "account" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_witnesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "namespace" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label_pt_br" TEXT NOT NULL,
    "label_pt_pt" TEXT,
    "description" TEXT,
    "is_core" BOOLEAN NOT NULL DEFAULT false,
    "status" "tag_status" NOT NULL DEFAULT 'active',
    "merged_into_tag_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_tags" (
    "case_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "case_tags_pkey" PRIMARY KEY ("case_id","tag_id")
);

-- CreateTable
CREATE TABLE "tag_proposals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id" UUID,
    "batch_id" UUID,
    "namespace" TEXT NOT NULL,
    "proposed_slug" TEXT NOT NULL,
    "example_excerpt" TEXT,
    "occurrence_count" INTEGER NOT NULL DEFAULT 1,
    "status" "tag_proposal_status" NOT NULL DEFAULT 'pending',
    "resolved_tag_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),

    CONSTRAINT "tag_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingestion_batches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "label" TEXT,
    "status" "ingestion_batch_status" NOT NULL DEFAULT 'pending',
    "target_count" INTEGER NOT NULL,
    "budget_limit_usd" DECIMAL(10,2) NOT NULL,
    "tokens_used" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMPTZ(6),
    "finished_at" TIMESTAMPTZ(6),

    CONSTRAINT "ingestion_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "batch_id" UUID,
    "kind" "source_kind" NOT NULL,
    "url" TEXT NOT NULL,
    "archive_url" TEXT,
    "content_hash" TEXT NOT NULL,
    "clean_text" TEXT,
    "fetched_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "source_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "privacy_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "kind" "privacy_request_kind" NOT NULL,
    "status" "privacy_request_status" NOT NULL DEFAULT 'received',
    "requester_email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "case_id" UUID,
    "person_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),

    CONSTRAINT "privacy_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cases_slug_key" ON "cases"("slug");

-- CreateIndex
CREATE INDEX "cases_coordinates_idx" ON "cases" USING GIST ("coordinates");

-- CreateIndex
CREATE INDEX "cases_occurred_year_idx" ON "cases"("occurred_year");

-- CreateIndex
CREATE INDEX "cases_country_code_admin_level_1_idx" ON "cases"("country_code", "admin_level_1");

-- CreateIndex
CREATE INDEX "cases_status_idx" ON "cases"("status");

-- CreateIndex
CREATE INDEX "cases_hynek_scale_idx" ON "cases"("hynek_scale");

-- CreateIndex
CREATE INDEX "case_sources_case_id_idx" ON "case_sources"("case_id");

-- CreateIndex
CREATE INDEX "case_sources_source_document_id_idx" ON "case_sources"("source_document_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_sources_case_id_id_key" ON "case_sources"("case_id", "id");

-- CreateIndex
CREATE INDEX "media_assets_case_id_idx" ON "media_assets"("case_id");

-- CreateIndex
CREATE INDEX "case_objects_case_id_idx" ON "case_objects"("case_id");

-- CreateIndex
CREATE INDEX "case_beings_case_id_idx" ON "case_beings"("case_id");

-- CreateIndex
CREATE UNIQUE INDEX "people_slug_key" ON "people"("slug");

-- CreateIndex
CREATE INDEX "case_witnesses_person_id_idx" ON "case_witnesses"("person_id");

-- CreateIndex
CREATE INDEX "case_witnesses_source_id_idx" ON "case_witnesses"("source_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_witnesses_case_id_person_id_key" ON "case_witnesses"("case_id", "person_id");

-- CreateIndex
CREATE INDEX "tags_status_idx" ON "tags"("status");

-- CreateIndex
CREATE UNIQUE INDEX "tags_namespace_slug_key" ON "tags"("namespace", "slug");

-- CreateIndex
CREATE INDEX "case_tags_tag_id_idx" ON "case_tags"("tag_id");

-- CreateIndex
CREATE INDEX "tag_proposals_status_idx" ON "tag_proposals"("status");

-- CreateIndex
CREATE INDEX "tag_proposals_namespace_proposed_slug_idx" ON "tag_proposals"("namespace", "proposed_slug");

-- CreateIndex
CREATE INDEX "ingestion_batches_status_idx" ON "ingestion_batches"("status");

-- CreateIndex
CREATE UNIQUE INDEX "source_documents_content_hash_key" ON "source_documents"("content_hash");

-- CreateIndex
CREATE INDEX "source_documents_batch_id_idx" ON "source_documents"("batch_id");

-- CreateIndex
CREATE INDEX "privacy_requests_status_idx" ON "privacy_requests"("status");

-- AddForeignKey
ALTER TABLE "case_sources" ADD CONSTRAINT "case_sources_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_sources" ADD CONSTRAINT "case_sources_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "source_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_objects" ADD CONSTRAINT "case_objects_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_beings" ADD CONSTRAINT "case_beings_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_witnesses" ADD CONSTRAINT "case_witnesses_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_witnesses" ADD CONSTRAINT "case_witnesses_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_witnesses" ADD CONSTRAINT "case_witnesses_case_id_source_id_fkey" FOREIGN KEY ("case_id", "source_id") REFERENCES "case_sources"("case_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tags" ADD CONSTRAINT "tags_merged_into_tag_id_fkey" FOREIGN KEY ("merged_into_tag_id") REFERENCES "tags"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_tags" ADD CONSTRAINT "case_tags_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_tags" ADD CONSTRAINT "case_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tag_proposals" ADD CONSTRAINT "tag_proposals_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tag_proposals" ADD CONSTRAINT "tag_proposals_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "ingestion_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tag_proposals" ADD CONSTRAINT "tag_proposals_resolved_tag_id_fkey" FOREIGN KEY ("resolved_tag_id") REFERENCES "tags"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_documents" ADD CONSTRAINT "source_documents_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "ingestion_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Invariants Prisma cannot express. They mirror src/domain/case.ts.

-- occurred_month stays NULL for YEAR and DECADE so cases without a known month
-- never pile up in January. Month is required for EXACT and MONTH. The day is
-- known only for EXACT.
ALTER TABLE "cases" ADD CONSTRAINT "cases_occurred_month_by_precision_check" CHECK (
  ("date_precision" IN ('year', 'decade') AND "occurred_month" IS NULL)
  OR ("date_precision" IN ('exact', 'month') AND "occurred_month" IS NOT NULL)
  OR "date_precision" = 'approximate'
);

ALTER TABLE "cases" ADD CONSTRAINT "cases_occurred_day_by_precision_check" CHECK (
  ("date_precision" = 'exact' AND "occurred_day" IS NOT NULL)
  OR ("date_precision" <> 'exact' AND "occurred_day" IS NULL)
);

ALTER TABLE "cases" ADD CONSTRAINT "cases_occurred_year_matches_anchor_check" CHECK (
  "occurred_year" = EXTRACT(YEAR FROM "occurred_on")
);

ALTER TABLE "cases" ADD CONSTRAINT "cases_occurred_month_range_check" CHECK (
  "occurred_month" IS NULL OR "occurred_month" BETWEEN 1 AND 12
);

ALTER TABLE "cases" ADD CONSTRAINT "cases_occurred_day_range_check" CHECK (
  "occurred_day" IS NULL OR "occurred_day" BETWEEN 1 AND 31
);

ALTER TABLE "cases" ADD CONSTRAINT "cases_time_of_day_hour_range_check" CHECK (
  "time_of_day_hour" IS NULL OR "time_of_day_hour" BETWEEN 0 AND 23
);

ALTER TABLE "cases" ADD CONSTRAINT "cases_uncertainty_radius_check" CHECK (
  "uncertainty_radius_m" IS NULL OR "uncertainty_radius_m" >= 0
);

-- A case without coordinates cannot claim a spatial precision.
ALTER TABLE "cases" ADD CONSTRAINT "cases_coordinates_need_precision_check" CHECK (
  "coordinates" IS NOT NULL
  OR ("location_precision" = 'unknown' AND "uncertainty_radius_m" IS NULL)
);
