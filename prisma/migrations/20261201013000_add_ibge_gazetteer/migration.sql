-- pg_trgm is a trusted contrib extension, so a role with CREATE on the database can install it.
-- It backs the trigram index for future fuzzy place-name search. Exact matching uses the btree index.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateTable
CREATE TABLE "geo_states_br" (
    "ibge_code" CHAR(2) NOT NULL,
    "abbreviation" CHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "name_normalized" TEXT NOT NULL,
    "centroid" geography(Point, 4326) NOT NULL,

    CONSTRAINT "geo_states_br_pkey" PRIMARY KEY ("ibge_code")
);

-- CreateTable
CREATE TABLE "geo_municipalities_br" (
    "ibge_code" CHAR(7) NOT NULL,
    "name" TEXT NOT NULL,
    "name_normalized" TEXT NOT NULL,
    "uf" CHAR(2) NOT NULL,
    "centroid" geography(Point, 4326) NOT NULL,

    CONSTRAINT "geo_municipalities_br_pkey" PRIMARY KEY ("ibge_code")
);

-- CreateIndex
CREATE UNIQUE INDEX "geo_states_br_abbreviation_key" ON "geo_states_br"("abbreviation");

-- CreateIndex
CREATE UNIQUE INDEX "geo_states_br_name_normalized_key" ON "geo_states_br"("name_normalized");

-- CreateIndex
CREATE INDEX "geo_states_br_centroid_idx" ON "geo_states_br" USING GIST ("centroid");

-- CreateIndex
CREATE INDEX "geo_municipalities_br_name_normalized_uf_idx" ON "geo_municipalities_br"("name_normalized", "uf");

-- CreateIndex
CREATE INDEX "geo_municipalities_br_name_normalized_idx" ON "geo_municipalities_br" USING GIN ("name_normalized" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "geo_municipalities_br_centroid_idx" ON "geo_municipalities_br" USING GIST ("centroid");

-- AddForeignKey
ALTER TABLE "geo_municipalities_br" ADD CONSTRAINT "geo_municipalities_br_uf_fkey" FOREIGN KEY ("uf") REFERENCES "geo_states_br"("abbreviation") ON DELETE RESTRICT ON UPDATE CASCADE;

