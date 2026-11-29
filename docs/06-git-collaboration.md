# Git Collaboration and Conflict Prevention

Repository: `https://github.com/IPDC-AIET/Invictoria.git`  
Protected branch: `main`  
Shared integration branch: `develop`  
Team integration branches: `integration/backend`, `integration/frontend`, `integration/database`

---

## 1. Branch model

```text
feature/<ID>-<slug> → integration/<team> → develop → main
```

Examples:

- `feature/d1-auth`
- `feature/d3-payments`
- `feature/f2-teams-payments`
- `feature/db2-teams-schema`

---

## 2. Ownership rules

- `contributors.json` is the machine-readable owner map.
- `.github/CODEOWNERS` enforces GitHub review ownership.
- Backend owners: D1–D7.
- Frontend owners: F1–F4.
- Database owners: DB1–DB4.
- `backend/api/v1/urls.py` is edited by D1 only; module owners send a PR request to add routes.
- Database schema files are edited only by their assigned DB owner.
- Do not overwrite another developer's files.
- Do not merge untested code directly into `main`.

---

## 3. Commit and PR rules

- Commit and push small working changes frequently.
- Use short commit prefixes:
  - `[auth]`, `[teams]`, `[payments]`, `[competition]`, `[scores]`, `[announcements]`
  - `[frontend]`, `[database]`, `[docs]`, `[qa]`
- Each PR must list:
  - endpoints or files touched
  - request/response examples for API changes
  - permission requirements
  - test results
  - blockers
- D1 reviews architecture and security-sensitive backend changes.
- D7 tracks tests and integration defects.
- Announce any endpoint or JSON field change before changing code.

---

## 4. Conflict prevention

- Work only inside owned paths.
- Do not reformat unrelated files.
- Do not rename endpoints/fields after frontend integration begins.
- Pull latest `develop` before starting a work block.
- Rebase feature branches on the latest integration branch before PR.
- For shared files such as `contributors.json`, `README.md` and `.github/CODEOWNERS`, coordinate with the lead before editing.

---

## 5. Pull with local changes

If local changes exist:

```bash
git pull --ff-only --autostash origin main
```

If autostash conflicts, resolve the conflict, stage the file, then drop the autostash:

```bash
git add <conflicted-file>
git stash drop 'stash@{0}'
```

Do not force push without explicit team approval.
