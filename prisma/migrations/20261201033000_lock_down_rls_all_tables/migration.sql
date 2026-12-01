-- Only the project owner and the agent change data, through the service role, which bypasses RLS.
-- RLS is enabled with no policies, so anon and authenticated cannot read or write any row.

-- AlterTable
ALTER TABLE "cases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "case_sources" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "case_beings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "case_objects" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "case_tags" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "case_witnesses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "media_assets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "people" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tag_proposals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ingestion_batches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "source_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "privacy_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "geo_states_br" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "geo_municipalities_br" ENABLE ROW LEVEL SECURITY;
