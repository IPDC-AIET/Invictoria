-- DB3 · soham -- rounds, round criteria + matches. Apply after 001 and 002.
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
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  -- ON DELETE SET NULL: deleting a topic gracefully nullifies the round reference
  -- instead of blocking deletion. Aligns with Django on_delete=SET_NULL (audit 2.1 / 1.2).
  topic_id uuid REFERENCES topics(id) ON DELETE SET NULL,
  name varchar(120) NOT NULL,
  sequence smallint NOT NULL CHECK (sequence > 0),
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  status round_status NOT NULL DEFAULT 'DRAFT',
  published_at timestamptz,
  is_scoring_open boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rounds_date_order_check
    CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
  CONSTRAINT rounds_published_at_check
    CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_rounds_event_name
  ON rounds (event_id, lower(btrim(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_rounds_event_sequence
  ON rounds (event_id, sequence);
CREATE INDEX IF NOT EXISTS idx_rounds_status_sequence
  ON rounds (status, sequence);

DROP TRIGGER IF EXISTS trg_rounds_updated_at ON rounds;
CREATE TRIGGER trg_rounds_updated_at
BEFORE UPDATE ON rounds
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

CREATE TABLE IF NOT EXISTS round_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  criterion_key varchar(80) NOT NULL,
  label varchar(120) NOT NULL,
  max_score numeric(8,2) NOT NULL CHECK (max_score > 0),
  weight numeric(8,2) NOT NULL DEFAULT 1 CHECK (weight > 0),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_round_criteria_id_round
  ON round_criteria (id, round_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_round_criteria_key
  ON round_criteria (round_id, lower(btrim(criterion_key)));
CREATE INDEX IF NOT EXISTS idx_round_criteria_round
  ON round_criteria (round_id, sort_order);

DROP TRIGGER IF EXISTS trg_round_criteria_updated_at ON round_criteria;
CREATE TRIGGER trg_round_criteria_updated_at
BEFORE UPDATE ON round_criteria
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();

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
  CHECK (team_a_id IS NULL OR team_b_id IS NULL OR team_a_id <> team_b_id),
  CONSTRAINT matches_winner_is_participant_check
    CHECK (
      winner_team_id IS NULL
      OR winner_team_id = team_a_id
      OR winner_team_id = team_b_id
    )
);

-- Single-column index retained for backward compatibility.
CREATE INDEX IF NOT EXISTS idx_matches_round ON matches (round_id);

DROP TRIGGER IF EXISTS trg_matches_updated_at ON matches;
CREATE TRIGGER trg_matches_updated_at
BEFORE UPDATE ON matches
FOR EACH ROW EXECUTE FUNCTION invictoria_set_updated_at();
