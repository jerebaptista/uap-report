-- HEN-580: revoke client-role write surface to the app schema and Storage.
-- Site reads stay on the server via Prisma (DATABASE_URL / service role).
-- Do not apply this file to production until Henrique reviews and approves.
-- Idempotent: safe to run again. anon/authenticated only exist on Supabase;
-- plain Postgres used by CI skips those role steps.
-- Does not enable RLS on spatial_ref_sys (PostGIS / ST_X / ST_Y must keep working).
-- Does not create a SELECT policy on storage.objects (public download stays via
-- the public bucket URL; listing the bucket must stay closed).

-- The 16 application tables that still carried GRANT ALL for anon/authenticated
-- after HEN-23 (case_index was already revoked in 20261202120000).
DO $$
DECLARE
  app_table text;
  app_tables text[] := ARRAY[
    'cases',
    'case_sources',
    'case_beings',
    'case_objects',
    'case_tags',
    'case_witnesses',
    'media_assets',
    'people',
    'tags',
    'tag_proposals',
    'ingestion_batches',
    'source_documents',
    'privacy_requests',
    'geo_states_br',
    'geo_municipalities_br',
    'editorial_articles'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    FOREACH app_table IN ARRAY app_tables LOOP
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon', app_table);
    END LOOP;
    -- Idempotent: already revoked in 20261202120000, kept here for a single remediation story.
    REVOKE ALL PRIVILEGES ON TABLE public.case_index FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    FOREACH app_table IN ARRAY app_tables LOOP
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM authenticated', app_table);
    END LOOP;
    REVOKE ALL PRIVILEGES ON TABLE public.case_index FROM authenticated;
  END IF;
END
$$;

-- PostGIS catalog: block client writes, keep SELECT for PostGIS helpers.
-- Do not enable RLS here.
DO $$
BEGIN
  IF to_regclass('public.spatial_ref_sys') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.spatial_ref_sys FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.spatial_ref_sys FROM authenticated;
  END IF;
END
$$;

-- New tables in public must not inherit broad client grants.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated';
    EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated';

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_admin') THEN
      EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated';
    END IF;
  END IF;
END
$$;

-- Storage bucket case-media: public read via public URL; no client writes.
-- No SELECT policy is created on storage.objects (avoids bucket listing).
DO $$
DECLARE
  write_policy record;
BEGIN
  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RETURN;
  END IF;

  UPDATE storage.buckets
  SET public = true
  WHERE id = 'case-media' AND public IS DISTINCT FROM true;

  -- Drop any existing write policies that target anon/authenticated/public.
  FOR write_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
      AND (
        roles::text ILIKE '%anon%'
        OR roles::text ILIKE '%authenticated%'
        OR roles::text ILIKE '%public%'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', write_policy.policyname);
  END LOOP;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE storage.objects FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE storage.objects FROM authenticated;
  END IF;
END
$$;
