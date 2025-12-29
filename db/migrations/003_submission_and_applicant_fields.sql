BEGIN;

ALTER TABLE sample
  ADD COLUMN IF NOT EXISTS applicant_name TEXT NULL,
  ADD COLUMN IF NOT EXISTS received_at TIMESTAMPTZ NULL;

ALTER TABLE reaction
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_reaction_submitted_at ON reaction(submitted_at);
CREATE INDEX IF NOT EXISTS idx_reaction_completed_at ON reaction(completed_at);

COMMIT;
