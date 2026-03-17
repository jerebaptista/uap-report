-- Preserva dados existentes: apenas adiciona novas tabelas e colunas.
-- Não remove colunas nem tabelas antigas.

-- Estender enum HynekScale com os novos valores (se já existir, ignora erro)
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'NL'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'DD'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'RV'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_III_A'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_III_B'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_III_C'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_III_D'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_III_E'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_III_F'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TYPE "HynekScale" ADD VALUE 'CE_V'; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Permitir latitude/longitude nulos na tabela Case (schema novo usa opcional)
ALTER TABLE "Case" ALTER COLUMN "latitude" DROP NOT NULL;
ALTER TABLE "Case" ALTER COLUMN "longitude" DROP NOT NULL;

-- Novas colunas em Case (todas opcionais para não quebrar linhas existentes)
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "address" JSONB;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "month" INTEGER;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "day" INTEGER;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "timeOfDay" INTEGER;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "phenomenonTags" TEXT[] DEFAULT '{}';
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "environmentTags" TEXT[] DEFAULT '{}';
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "object" JSONB;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "entity" JSONB;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "heroImageUrl" TEXT;
ALTER TABLE "Case" ADD COLUMN IF NOT EXISTS "photosFolder" TEXT;

-- Nova tabela CaseSource (fontes do caso)
CREATE TABLE IF NOT EXISTS "CaseSource" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT,
    CONSTRAINT "CaseSource_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "CaseSource" ADD CONSTRAINT "CaseSource_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Nova tabela CaseRelatoPhoto (fotos do relato)
CREATE TABLE IF NOT EXISTS "CaseRelatoPhoto" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "src" TEXT NOT NULL,
    "caption" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "CaseRelatoPhoto_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "CaseRelatoPhoto" ADD CONSTRAINT "CaseRelatoPhoto_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Nova tabela CaseBeing (seres avistados)
CREATE TABLE IF NOT EXISTS "CaseBeing" (
    "id" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "height" TEXT,
    "appearance" TEXT,
    "race" TEXT,
    "sex" TEXT,
    "behavior" TEXT,
    "communication" TEXT,
    "attributes" JSONB,
    CONSTRAINT "CaseBeing_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "CaseBeing" ADD CONSTRAINT "CaseBeing_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Nova tabela Envolvido (substitui uso de Ufologist no novo modelo; Ufologist permanece com dados)
CREATE TABLE IF NOT EXISTS "Envolvido" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "occupation" TEXT NOT NULL,
    "imageUrl" TEXT,
    "description" TEXT,
    "sex" TEXT,
    "age" INTEGER,
    "fontes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Envolvido_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Envolvido_slug_key" ON "Envolvido"("slug");

-- Nova tabela CaseEnvolvido (N:N caso-envolvido; CaseUfologist permanece com dados)
CREATE TABLE IF NOT EXISTS "CaseEnvolvido" (
    "caseId" TEXT NOT NULL,
    "envolvidoId" TEXT NOT NULL,
    "role" TEXT,
    CONSTRAINT "CaseEnvolvido_pkey" PRIMARY KEY ("caseId","envolvidoId")
);
ALTER TABLE "CaseEnvolvido" ADD CONSTRAINT "CaseEnvolvido_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "Case"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CaseEnvolvido" ADD CONSTRAINT "CaseEnvolvido_envolvidoId_fkey" FOREIGN KEY ("envolvidoId") REFERENCES "Envolvido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
