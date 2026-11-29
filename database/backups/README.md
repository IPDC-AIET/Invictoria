# `database/backups/` — backup conventions

Owner: **DB4 (manju)**.

- Store backup metadata or scripts here, **not** real dumps.
- Never commit database contents containing personal data, passwords or payment information.
- Use environment variables for host, port, database name and credentials.
- Record restore-test results with date, operator and outcome before a release.

Suggested naming for local, untracked artifacts:

```text
invictoria_YYYYMMDD_HHMM.sql.gz
```

Add generated dumps to `.gitignore` so they cannot be committed by accident.
