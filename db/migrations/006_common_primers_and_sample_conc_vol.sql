BEGIN;

-- Sample concentration/volume (user-side fields)
ALTER TABLE sample
  ADD COLUMN IF NOT EXISTS concentration_ng_ul DOUBLE PRECISION NULL,
  ADD COLUMN IF NOT EXISTS volume_ul DOUBLE PRECISION NULL;

-- Common primers reference table
CREATE TABLE IF NOT EXISTS common_primer (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  sequence TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
