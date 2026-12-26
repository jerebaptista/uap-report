-- HEN-580 read-only verification after the remediation migration is applied.
-- Run in the Supabase SQL editor (or psql) as a privileged role that can SET ROLE.
-- Do not print secrets, service-role keys, or JWT values.
-- Replace the sample public object path only with a known public media URL path.
--
-- Hosted Supabase: postgres can revoke app-table grants.
-- spatial_ref_sys write grants from supabase_admin are an accepted residual risk
-- in v1 (EPSG catalog only); section 3 is informational and must not fail the run.
-- storage.objects write denial is RLS with no INSERT/UPDATE/DELETE/SELECT policy;
-- table GRANT INSERT may remain because the grantor is supabase_storage_admin.

-- 1) App tables: anon must have zero privileges and see zero rows.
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
    'editorial_articles',
    'case_index'
  ];
  remaining text;
  row_count bigint;
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    app_tables := app_tables || ARRAY['_prisma_migrations'];
  END IF;

  FOREACH app_table IN ARRAY app_tables LOOP
    IF to_regclass(format('public.%I', app_table)) IS NULL THEN
      CONTINUE;
    END IF;

    SELECT string_agg(privilege_type, ', ' ORDER BY privilege_type)
    INTO remaining
    FROM information_schema.role_table_grants
    WHERE table_schema = 'public'
      AND table_name = app_table
      AND grantee = 'anon';

    IF remaining IS NOT NULL THEN
      RAISE EXCEPTION 'anon still has privileges on %.%: %', 'public', app_table, remaining;
    END IF;
  END LOOP;

  SET LOCAL ROLE anon;

  FOREACH app_table IN ARRAY app_tables LOOP
    IF to_regclass(format('public.%I', app_table)) IS NULL THEN
      CONTINUE;
    END IF;

    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I', app_table) INTO row_count;
      IF row_count <> 0 THEN
        RAISE EXCEPTION 'anon saw % row(s) on public.%', row_count, app_table;
      END IF;
    EXCEPTION
      WHEN insufficient_privilege THEN
        -- Expected after REVOKE ALL.
        NULL;
    END;
  END LOOP;

  RESET ROLE;
  RAISE NOTICE 'App table checks passed for anon.';
END
$$;

-- 2) App tables: authenticated must also have zero privileges.
SELECT table_name, string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated')
  AND table_name = ANY (ARRAY[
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
    'editorial_articles',
    'case_index',
    '_prisma_migrations'
  ])
GROUP BY table_name, grantee
ORDER BY table_name, grantee;
-- Expect: zero rows. _prisma_migrations is absent on the current production project.

-- 3) spatial_ref_sys (informational, not a fail gate for v1).
-- Hosted postgres cannot revoke supabase_admin grants. Residual client write
-- access is accepted in v1 and limited to the EPSG catalog. Clearing it fully
-- later needs supabase_admin or Supabase support. RLS must stay off.
SELECT
  'anon' AS role_name,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'INSERT') AS can_insert,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'UPDATE') AS can_update,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'DELETE') AS can_delete,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'TRUNCATE') AS can_truncate,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'SELECT') AS can_select
UNION ALL
SELECT
  'authenticated',
  has_table_privilege('authenticated', 'public.spatial_ref_sys', 'INSERT'),
  has_table_privilege('authenticated', 'public.spatial_ref_sys', 'UPDATE'),
  has_table_privilege('authenticated', 'public.spatial_ref_sys', 'DELETE'),
  has_table_privilege('authenticated', 'public.spatial_ref_sys', 'TRUNCATE'),
  has_table_privilege('authenticated', 'public.spatial_ref_sys', 'SELECT');
-- Interpret: write columns may still be true after a postgres apply; that is the
-- accepted residual risk. Do not treat those true values as a failed remediation.

SELECT
  c.relrowsecurity AS rls_enabled,
  pg_catalog.pg_get_userbyid(c.relowner) AS owner
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname = 'spatial_ref_sys';
-- Expect: rls_enabled = false; owner = supabase_admin on hosted Supabase.

SELECT ST_X(ST_SetSRID(ST_MakePoint(-46.6333, -23.5505), 4326)::geometry) AS x,
       ST_Y(ST_SetSRID(ST_MakePoint(-46.6333, -23.5505), 4326)::geometry) AS y;
-- Expect: x/y coordinates returned.

-- 4) Default privileges for tables created by postgres.
SELECT r.rolname AS grantor, d.defaclacl::text AS acl
FROM pg_default_acl d
JOIN pg_roles r ON r.oid = d.defaclrole
JOIN pg_namespace n ON n.oid = d.defaclnamespace
WHERE n.nspname = 'public' AND d.defaclobjtype = 'r';
-- Expect: postgres table defaults no longer include anon=arwdDxt / authenticated=arwdDxt.
-- supabase_admin defaults are intentionally left alone (postgres cannot change them).

-- 5) Storage: bucket stays public; writes blocked by RLS; no client policies.
SELECT id, public FROM storage.buckets WHERE id = 'case-media';
-- Expect: public = true.

SELECT c.relrowsecurity AS objects_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'storage' AND c.relname = 'objects';
-- Expect: objects_rls = true.

SELECT policyname, cmd, roles::text
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  AND (
    roles::text ILIKE '%anon%'
    OR roles::text ILIKE '%authenticated%'
    OR roles::text ILIKE '%public%'
  );
-- Expect: zero rows (no write policies for anon/authenticated/public).

SELECT policyname, cmd, roles::text
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND cmd = 'SELECT'
  AND (
    roles::text ILIKE '%anon%'
    OR roles::text ILIKE '%authenticated%'
    OR roles::text ILIKE '%public%'
  );
-- Expect: zero rows (do not add a SELECT policy; public download uses the public URL).
-- Do not require has_table_privilege(... INSERT/UPDATE/DELETE) = false: those
-- table grants may remain when the grantor is supabase_storage_admin.

-- 6) Public object download (outside SQL): open a known public URL in the browser
-- or with curl -I, for example:
--   https://<project-ref>.supabase.co/storage/v1/object/public/case-media/<known-path>
-- Expect: HTTP 200. Do not paste tokens or private paths into tickets.
