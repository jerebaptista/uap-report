-- Adiciona coluna obito em CaseEnvolvido (vítima que veio a óbito neste caso).
ALTER TABLE "CaseEnvolvido" ADD COLUMN IF NOT EXISTS "obito" BOOLEAN DEFAULT false;
