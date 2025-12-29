BEGIN;

ALTER TABLE sample
  ADD COLUMN IF NOT EXISTS user_id TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_sample_user_id ON sample(user_id);

COMMIT;
