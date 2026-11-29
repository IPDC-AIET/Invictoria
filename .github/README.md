# `.github/` — repository control files

This folder contains GitHub-level configuration only.

| File | Purpose |
|---|---|
| `CODEOWNERS` | Maps repository paths to reviewer teams/IDs from `contributors.json`. |

## Rules

- `main` is protected; merge through `develop` and the team integration branches.
- `@invictoria/*` entries are placeholder teams. Replace them with real GitHub handles before the first PR.
- Do not add secrets or deployment credentials here.

See [`../docs/06-git-collaboration.md`](../docs/06-git-collaboration.md) for the full branch, PR and conflict-prevention rules.
