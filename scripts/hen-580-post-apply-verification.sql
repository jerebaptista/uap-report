-- HEN-580 read-only verification after the remediation migration is applied.
-- Run in the Supabase SQL editor (or psql) as a privileged role that can SET ROLE.
-- Do not print secrets, service-role keys, or JWT values.
-- Replace the sample public object path only with a known public media URL path.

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
  FOREACH app_table IN ARRAY app_tables LOOP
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
    'case_index'
  ])
GROUP BY table_name, grantee
ORDER BY table_name, grantee;
-- Expect: zero rows.

-- 3) spatial_ref_sys: write denied; SELECT may remain; RLS must stay off.
SELECT
  has_table_privilege('anon', 'public.spatial_ref_sys', 'INSERT') AS anon_insert,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'UPDATE') AS anon_update,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'DELETE') AS anon_delete,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'TRUNCATE') AS anon_truncate,
  has_table_privilege('anon', 'public.spatial_ref_sys', 'SELECT') AS anon_select,
  c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname = 'spatial_ref_sys';
-- Expect: insert/update/delete/truncate = false; rls_enabled = false.

SELECT ST_X(ST_SetSRID(ST_MakePoint(-46.6333, -23.5505), 4326)::geometry) AS x,
       ST_Y(ST_SetSRID(ST_MakePoint(-46.6333, -23.5505), 4326)::geometry) AS y;
-- Expect: x/y coordinates returned.

-- 4) Default privileges: new tables must not grant ALL to client roles.
SELECT r.rolname AS grantor, d.defaclacl::text AS acl
FROM pg_default_acl d
JOIN pg_roles r ON r.oid = d.defaclrole
JOIN pg_namespace n ON n.oid = d.defaclnamespace
WHERE n.nspname = 'public' AND d.defaclobjtype = 'r';
-- Expect: acl strings for tables no longer include anon=arwdDxt... or authenticated=arwdDxt...

-- 5) Storage: bucket stays public; client writes revoked; no SELECT policy on objects.
SELECT id, public FROM storage.buckets WHERE id = 'case-media';
-- Expect: public = true.

SELECT
  has_table_privilege('anon', 'storage.objects', 'INSERT') AS anon_insert,
  has_table_privilege('anon', 'storage.objects', 'UPDATE') AS anon_update,
  has_table_privilege('anon', 'storage.objects', 'DELETE') AS anon_delete,
  has_table_privilege('authenticated', 'storage.objects', 'INSERT') AS authenticated_insert,
  has_table_privilege('authenticated', 'storage.objects', 'UPDATE') AS authenticated_update,
  has_table_privilege('authenticated', 'storage.objects', 'DELETE') AS authenticated_delete;
-- Expect: all false.

SELECT policyname, cmd, roles::text
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd = 'SELECT';
-- Expect: zero rows (do not add a SELECT policy).

-- 6) Public object download (outside SQL): open a known public URL in the browser
-- or with curl -I, for example:
--   https://<project-ref>.supabase.co/storage/v1/object/public/case-media/<known-path>
-- Expect: HTTP 200. Do not paste tokens or private paths into tickets.
