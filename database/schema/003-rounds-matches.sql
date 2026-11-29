-- DB3 · soham — rounds + matches. Apply after 001 and 002.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'round_status') THEN
    CREATE TYPE round_status AS ENUM ('DRAFT', 'PUBLISHED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'match_status') THEN
    CREATE TYPE match_status AS ENUM ('SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid REFERENCES topics(id),
  name varchar(120) NOT NULL UNIQUE,
  sequence smallint NOT NULL CHECK (sequence > 0),
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  status round_status NOT NULL DEFAULT 'DRAFT',
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sequence)
);

CREATE TABLE IF NOT EXISTS matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  team_a_id uuid REFERENCES teams(id),
  team_b_id uuid REFERENCES teams(id),
  scheduled_at timestamptz,
  status match_status NOT NULL DEFAULT 'SCHEDULED',
  winner_team_id uuid REFERENCES teams(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (team_a_id IS NULL OR team_b_id IS NULL OR team_a_id <> team_b_id)
);

CREATE INDEX IF NOT EXISTS idx_rounds_status_sequence ON rounds (status, sequence);
CREATE INDEX IF NOT EXISTS idx_matches_round ON matches (round_id);
