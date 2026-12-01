-- An accepted removal request sets redacted_at. The row stays for audit; public
-- reads skip it (src/db/people.ts).

-- AlterTable
ALTER TABLE "case_witnesses" ADD COLUMN     "redacted_at" TIMESTAMPTZ(6);

-- AlterTable
ALTER TABLE "people" ADD COLUMN     "redacted_at" TIMESTAMPTZ(6);
