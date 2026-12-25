-- HEN-580: revoke client-role write surface to the app schema and Storage.
-- Site reads stay on the server via Prisma (DATABASE_URL / service role).
-- Do not apply this file to production until Henrique reviews and approves.
-- Idempotent: safe to run again. anon/authenticated only exist on Supabase;
-- plain Postgres used by CI skips those role steps.
-- Does not enable RLS on spatial_ref_sys (PostGIS / ST_X / ST_Y must keep working).
-- Does not create a SELECT policy on storage.objects (public download stays via
-- the public bucket URL; listing the bucket must stay closed).
--
-- Hosted Supabase applies migrations as postgres, which is not a superuser:
-- spatial_ref_sys is owned by supabase_admin, and storage.objects is owned by
-- supabase_storage_admin. REVOKE only removes privileges when the current role
-- is the owner, a superuser, or holds the privilege WITH GRANT OPTION.
-- App tables are owned by postgres, so those revokes apply.
--
-- Accepted residual risk (v1): client write grants on public.spatial_ref_sys may
-- remain when applied as hosted postgres. That surface is limited to the PostGIS
-- EPSG catalog (not cases, media, sources, or articles). Fully clearing those
-- grants later requires the table owner (supabase_admin) or Supabase support.
-- Do not enable RLS on spatial_ref_sys to work around this.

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
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    app_tables := app_tables || ARRAY['_prisma_migrations'];
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    FOREACH app_table IN ARRAY app_tables LOOP
      IF to_regclass(format('public.%I', app_table)) IS NOT NULL THEN
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon', app_table);
      END IF;
    END LOOP;
    -- Idempotent: already revoked in 20261202120000, kept here for a single remediation story.
    IF to_regclass('public.case_index') IS NOT NULL THEN
      REVOKE ALL PRIVILEGES ON TABLE public.case_index FROM anon;
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    FOREACH app_table IN ARRAY app_tables LOOP
      IF to_regclass(format('public.%I', app_table)) IS NOT NULL THEN
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM authenticated', app_table);
      END IF;
    END LOOP;
    IF to_regclass('public.case_index') IS NOT NULL THEN
      REVOKE ALL PRIVILEGES ON TABLE public.case_index FROM authenticated;
    END IF;
  END IF;
END
$$;

-- PostGIS catalog: try to block client writes, keep SELECT for PostGIS helpers.
-- Do not enable RLS here. Hosted postgres cannot revoke supabase_admin grants;
-- leftover write access is the accepted residual risk above (EPSG catalog only).
DO $$
BEGIN
  IF to_regclass('public.spatial_ref_sys') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    BEGIN
      REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.spatial_ref_sys FROM anon;
    EXCEPTION
      WHEN insufficient_privilege THEN
        NULL;
    END;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    BEGIN
      REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.spatial_ref_sys FROM authenticated;
    EXCEPTION
      WHEN insufficient_privilege THEN
        NULL;
    END;
  END IF;
END
$$;

-- New tables created by postgres must not inherit broad client grants.
-- Do not run ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin: hosted postgres
-- is neither that role nor a member of it, and the statement aborts the migration.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated';
    EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated';
  END IF;
END
$$;

-- Storage bucket case-media: public read via public URL; no client writes.
-- No SELECT policy is created on storage.objects (avoids bucket listing).
-- storage.objects already has RLS enabled and, on the current project, no policies,
-- so anon/authenticated writes are denied even when table GRANT INSERT remains
-- (postgres cannot revoke grants issued by supabase_storage_admin).
DO $$
DECLARE
  write_policy record;
  objects_owner name;
BEGIN
  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RETURN;
  END IF;

  UPDATE storage.buckets
  SET public = true
  WHERE id = 'case-media' AND public IS DISTINCT FROM true;

  SELECT pg_catalog.pg_get_userbyid(c.relowner)
  INTO objects_owner
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'storage' AND c.relname = 'objects';

  IF objects_owner = current_user
     OR EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND rolsuper) THEN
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
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    BEGIN
      REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE storage.objects FROM anon;
    EXCEPTION
      WHEN insufficient_privilege THEN
        NULL;
    END;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    BEGIN
      REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE storage.objects FROM authenticated;
    EXCEPTION
      WHEN insufficient_privilege THEN
        NULL;
    END;
  END IF;
END
$$;
