-- Sanger Sequencing Mini System (MVP)
-- Core model:
-- Sample -> Reaction (Sample x Primer) -> Result (.ab1)

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reaction_status') THEN
    CREATE TYPE reaction_status AS ENUM ('draft', 'submitted', 'processing', 'done');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sample (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sample_code TEXT NOT NULL UNIQUE,

  sample_name TEXT NOT NULL,
  sample_type TEXT NOT NULL,
  resistance TEXT NULL,
  vector_name TEXT NULL,
  fragment_length_bp INTEGER NULL,
  sample_note TEXT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reaction_code TEXT NOT NULL UNIQUE,

  sample_id UUID NOT NULL REFERENCES sample(id) ON DELETE CASCADE,

  sequencing_requirement TEXT NOT NULL,

  primer_type TEXT NOT NULL,
  primer_name TEXT NOT NULL,
  primer_sequence TEXT NULL,

  status reaction_status NOT NULL DEFAULT 'submitted',

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT reaction_unique_per_sample_primer UNIQUE (sample_id, primer_type, primer_name)
);

CREATE INDEX IF NOT EXISTS idx_reaction_sample_id ON reaction(sample_id);
CREATE INDEX IF NOT EXISTS idx_reaction_status ON reaction(status);

CREATE TABLE IF NOT EXISTS result (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  reaction_id UUID NOT NULL REFERENCES reaction(id) ON DELETE CASCADE,

  original_filename TEXT NOT NULL,
  stored_path TEXT NOT NULL,
  mime_type TEXT NULL,
  size_bytes BIGINT NOT NULL,

  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_result_reaction_id ON result(reaction_id);

COMMIT;
