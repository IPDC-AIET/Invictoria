-- Competition schema — owner DB2. Apply after 001-core.sql.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'round_status') THEN
    CREATE TYPE round_status AS ENUM ('DRAFT', 'PUBLISHED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'announcement_status') THEN
    CREATE TYPE announcement_status AS ENUM ('DRAFT', 'PUBLISHED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS competitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(150) NOT NULL,
  description text,
  registration_fee_paise integer NOT NULL CHECK (registration_fee_paise >= 0),
  currency varchar(3) NOT NULL DEFAULT 'INR',
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id uuid NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL,
  sequence smallint NOT NULL CHECK (sequence > 0),
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  status round_status NOT NULL DEFAULT 'DRAFT',
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competition_id, sequence),
  UNIQUE (competition_id, name)
);

CREATE TABLE IF NOT EXISTS score_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL,
  max_marks integer NOT NULL CHECK (max_marks > 0),
  UNIQUE (round_id, name)
);

-- Cross-table rule marks <= score_criteria.max_marks is enforced by the backend
-- (apps/scores/serializers.py). A trigger may be added later with a CR.
CREATE TABLE IF NOT EXISTS scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  round_id uuid NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  criterion_id uuid NOT NULL REFERENCES score_criteria(id) ON DELETE CASCADE,
  marks integer NOT NULL CHECK (marks >= 0),
  awarded_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, round_id, criterion_id)
);

CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(180) NOT NULL,
  body text NOT NULL,
  status announcement_status NOT NULL DEFAULT 'DRAFT',
  published_at timestamptz,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
