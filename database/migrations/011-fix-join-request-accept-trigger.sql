-- ============================================================================
-- 011-fix-join-request-accept-trigger.sql — fix join request acceptance 500.
--
-- Root cause:
--   `invictoria_accept_join_request()` (AFTER UPDATE OF status) populates
--   `teams.member_2_id`, then rejects competing pending requests and updates
--   timestamps on `team_join_requests`. Those subsequent `UPDATE`s fire
--   `trg_join_requests_not_full` (`invictoria_enforce_join_request_invariants()`),
--   which unconditionally rejected any `UPDATE` once `teams.member_2_id IS NOT NULL`
--   or the requester belonged to a team ("Team already has 2 members").
--
-- Fix:
--   1. Only check team capacity, requester role, and single-team membership in
--      `invictoria_enforce_join_request_invariants()` on INSERT or when
--      transitioning a request to ACCEPTED (`PENDING -> ACCEPTED`).
--   2. Reject competing pending requests for both the requester and the team
--      in `invictoria_accept_join_request()`, and skip the redundant timestamp
--      self-update when `reviewed_at` and `accepted_at` are already set.
--
-- Safe to run repeatedly on any database that already applied 006.
-- ============================================================================
BEGIN;

CREATE OR REPLACE FUNCTION invictoria_enforce_join_request_invariants()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_member_2 uuid;
  v_team_event uuid;
  v_role varchar(20);
  v_check_eligibility boolean;
BEGIN
  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  SELECT member_2_id, event_id
  INTO v_member_2, v_team_event
  FROM teams
  WHERE id = NEW.team_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown team %', NEW.team_id;
  END IF;
  IF NEW.event_id IS DISTINCT FROM v_team_event THEN
    RAISE EXCEPTION 'Join request event does not match the team event';
  END IF;

  v_check_eligibility := (TG_OP = 'INSERT')
    OR (NEW.status = 'ACCEPTED' AND OLD.status IS DISTINCT FROM NEW.status);

  IF v_check_eligibility THEN
    IF v_member_2 IS NOT NULL THEN
      RAISE EXCEPTION 'Team already has 2 members';
    END IF;

    SELECT role INTO v_role FROM users WHERE id = NEW.requester_id;
    IF v_role IS DISTINCT FROM 'PARTICIPANT' AND v_role IS DISTINCT FROM 'USER' THEN
      RAISE EXCEPTION 'Only participants may submit join requests';
    END IF;

    IF EXISTS (
      SELECT 1 FROM teams t
      WHERE t.event_id = v_team_event
        AND (t.leader_id = NEW.requester_id OR t.member_2_id = NEW.requester_id)
    ) THEN
      RAISE EXCEPTION 'Requester is already a member of a team for this event';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    PERFORM invictoria_assert_registration_open(v_team_event);
    IF EXISTS (
      SELECT 1 FROM team_join_requests
      WHERE team_id = NEW.team_id
        AND requester_id = NEW.requester_id
        AND status = 'REJECTED'
        AND now() < updated_at + interval '24 hours'
    ) THEN
      RAISE EXCEPTION 'Rejected join requests have a 24 hour cooldown';
    END IF;
    NEW.status := 'PENDING';
    NEW.reviewed_by_user_id := NULL;
    NEW.reviewed_at := NULL;
    NEW.accepted_at := NULL;
  ELSE
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status <> 'PENDING' OR NEW.status NOT IN ('ACCEPTED', 'REJECTED') THEN
        RAISE EXCEPTION 'Illegal join request transition: % -> %', OLD.status, NEW.status;
      END IF;
      IF NEW.status = 'ACCEPTED' THEN
        PERFORM invictoria_assert_registration_open(v_team_event);
      END IF;
      NEW.reviewed_by_user_id := invictoria_actor_user_id();
      NEW.reviewed_at := now();
      NEW.accepted_at := CASE WHEN NEW.status = 'ACCEPTED' THEN now() ELSE NULL END;
    ELSE
      NEW.reviewed_at := OLD.reviewed_at;
      NEW.accepted_at := OLD.accepted_at;
      NEW.reviewed_by_user_id := OLD.reviewed_by_user_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION invictoria_accept_join_request()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_member_2 uuid;
  v_event_id uuid;
BEGIN
  IF NEW.status <> 'ACCEPTED' OR OLD.status = 'ACCEPTED' THEN
    RETURN NEW;
  END IF;

  IF invictoria_is_maintenance_write() THEN
    RETURN NEW;
  END IF;

  SELECT member_2_id, event_id
  INTO v_member_2, v_event_id
  FROM teams
  WHERE id = NEW.team_id
  FOR UPDATE;

  PERFORM 1 FROM users WHERE id = NEW.requester_id FOR UPDATE;

  IF v_member_2 IS NOT NULL THEN
    RAISE EXCEPTION 'Team already has 2 members';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM teams t
    WHERE t.id <> NEW.team_id
      AND t.event_id = v_event_id
      AND (t.leader_id = NEW.requester_id OR t.member_2_id = NEW.requester_id)
  ) THEN
    RAISE EXCEPTION 'Requester is already a member of another team for this event';
  END IF;

  UPDATE teams
  SET member_2_id = NEW.requester_id,
      team_size = 2
  WHERE id = NEW.team_id;

  UPDATE team_join_requests
  SET status = 'REJECTED',
      reviewed_at = now(),
      reviewed_by_user_id = coalesce(invictoria_actor_user_id(), reviewed_by_user_id),
      rejection_reason = 'Another request was accepted',
      updated_at = now()
  WHERE event_id = v_event_id
    AND id <> NEW.id
    AND status = 'PENDING'
    AND (requester_id = NEW.requester_id OR team_id = NEW.team_id);

  IF NEW.reviewed_at IS NULL OR NEW.accepted_at IS NULL THEN
    UPDATE team_join_requests
    SET reviewed_at = coalesce(reviewed_at, now()),
        accepted_at = coalesce(accepted_at, now()),
        updated_at = now()
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

COMMIT;
