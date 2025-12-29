-- Remove explicit reaction status; infer progress from timestamps.

-- 1) Drop index depending on reaction.status (if present)
DROP INDEX IF EXISTS idx_reaction_status;

-- 2) Drop the column
ALTER TABLE reaction
  DROP COLUMN IF EXISTS status;

-- 3) Drop the enum type if it exists and is no longer referenced
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reaction_status') THEN
    DROP TYPE reaction_status;
  END IF;
END $$;
