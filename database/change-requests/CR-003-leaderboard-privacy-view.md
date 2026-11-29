# CR-003: Replace leaderboard output with public rank-only view

- **Requested by:** Project owner
- **Affected table(s):** leaderboard view, scores, teams, rounds
- **Change:** ALTER view / replace query
- **Reason:** Rankings are public, but exact scores must never be exposed by a public database view or unfiltered API.
- **Backward compatible:** No
- **Backend impact:** Public leaderboard endpoints must read `leaderboard_public`. Exact-score endpoints must read `scores`/`authorized_scores` only after backend role filtering.
- **Frontend impact:** Public leaderboard receives `rank`, `team_name`, and `status` only. Exact score cards must come from separate backend-filtered endpoints.
- **Status:** APPROVED

## Proposed view

`leaderboard_public` must expose only:

```text
event_id
round_id
rank_position
team_id
team_name
status
```

It must not expose:

```text
points
total_score
marks
criterion
judge remarks
payment data
volunteer contact details
```

## Query update

`database/queries/leaderboard.sql` must select from `leaderboard_public` and exclude exact score columns.
