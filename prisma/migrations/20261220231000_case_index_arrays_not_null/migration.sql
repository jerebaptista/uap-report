-- The four list columns of case_index are required lists in prisma/schema.prisma, like the list
-- columns of "cases". The first migration left them nullable, so a row saved from the Table Editor
-- could hold NULL where the Prisma client expects an array. Existing NULLs become empty lists first.

UPDATE "case_index" SET "pin_ids" = ARRAY[]::TEXT[] WHERE "pin_ids" IS NULL;
UPDATE "case_index" SET "merged_post_ids" = ARRAY[]::INTEGER[] WHERE "merged_post_ids" IS NULL;
UPDATE "case_index" SET "external_links" = ARRAY[]::TEXT[] WHERE "external_links" IS NULL;
UPDATE "case_index" SET "flags" = ARRAY[]::TEXT[] WHERE "flags" IS NULL;

ALTER TABLE "case_index"
    ALTER COLUMN "pin_ids" SET DEFAULT ARRAY[]::TEXT[],
    ALTER COLUMN "pin_ids" SET NOT NULL,
    ALTER COLUMN "merged_post_ids" SET DEFAULT ARRAY[]::INTEGER[],
    ALTER COLUMN "merged_post_ids" SET NOT NULL,
    ALTER COLUMN "external_links" SET DEFAULT ARRAY[]::TEXT[],
    ALTER COLUMN "external_links" SET NOT NULL,
    ALTER COLUMN "flags" SET DEFAULT ARRAY[]::TEXT[],
    ALTER COLUMN "flags" SET NOT NULL;
