# 10 — Deployment (Render + Neon + Vercel + Cloudflare R2)

This is the zero-budget production stack used by the active application:

| Component | Host | Purpose |
|---|---|---|
| Frontend (`frontend-1`) | Vercel | Static Vite/React build |
| Backend (`backend`) | Render free web service | Django REST API via Gunicorn |
| Database | Neon free PostgreSQL | Canonical schema and live data |
| Payment files | Cloudflare R2 | Private payment proofs and QR images |

Do **not** use the SQLite dev database in production. SQLite cannot handle
concurrent production traffic and the dev database is not part of the
repository.

## 1. Database (Neon)

1. Create a Neon project and database.
2. Copy the **pooled** connection string. It must include `sslmode=require`.
3. Apply the canonical SQL in this exact order. `009` is a historical
   SUPER_ADMIN-only migration and must be **skipped on a fresh database**;
   `010` restores `ADMIN` alongside `SUPER_ADMIN`.

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require"

psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/000-core.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/001-topics-admin.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/002-teams.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/002-announcements.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/003-rounds-matches.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/004-scores-leaderboard.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/migrations/006-canonical-platform.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/schema/007-indexes.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/migrations/008-medium-priority-fixes.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/migrations/010-admin-role-restored.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/migrations/011-fix-join-request-accept-trigger.sql
```

Do not apply `database/seeds/001-canonical-demo.sql` to production. It contains
fictional accounts with a public demo password.

> Neon may reject `CREATE ROLE` calls in `006`; those blocks are guarded and
> continue safely. If `CREATE EXTENSION pgcrypto` is blocked, enable `pgcrypto`
> for the database in the Neon dashboard and rerun `000-core.sql`.

## 2. Payment file storage (Cloudflare R2)

1. Create a private R2 bucket, e.g. `invictoria-payments`.
2. Create an R2 API token with **Object Read & Write** permission.
3. Record the account ID, access key ID, secret access key, and bucket name.
4. Keep the bucket private. The backend streams files through permission-checked
   endpoints, so no public bucket or CORS rule is needed.

The backend selects R2 when `PAYMENT_MEDIA_BACKEND=s3`. Without it, files are
written to the local filesystem, which is ephemeral on Render.

## 3. Backend (Render)

1. Push this repository to GitHub.
2. In Render, choose **New > Blueprint** and select the repository.
   `render.yaml` creates the `invictoria-api` web service.
3. Fill these `sync: false` values in the Render dashboard:

```text
DATABASE_URL=<Neon pooled connection string>
CORS_ALLOWED_ORIGINS=https://<your-frontend>.vercel.app
CSRF_TRUSTED_ORIGINS=https://<your-api>.onrender.com,https://<your-frontend>.vercel.app
R2_ACCOUNT_ID=<cloudflare account id>
R2_ACCESS_KEY_ID=<r2 access key>
R2_SECRET_ACCESS_KEY=<r2 secret>
R2_BUCKET_NAME=<bucket name>
```

Everything else (`DJANGO_SETTINGS_MODULE`, `DJANGO_DEBUG`, secret key, allowed
hosts, S3 media backend) is already set by `render.yaml`.

The Render build runs:

```text
pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py collectstatic --noinput
```

`migrate` creates Django's own managed tables (`django_session`, `auth_*`,
`django_admin_log`, `token_blacklist`, migration state). It does **not** create
or alter the canonical tables because every canonical model is `managed=False`.

The service starts with Gunicorn and exposes `GET /health`.

Free Render web services sleep after inactivity. The first request after a sleep
can take 30–60 seconds; that is expected.

## 4. Frontend (Vercel)

1. Import the same GitHub repository in Vercel.
2. Set **Root Directory** to `frontend-1`.
3. Framework preset: **Vite**. Build command `npm run build`, output `dist`
   (already configured in `frontend-1/vercel.json`).
4. Add the environment variable:

```text
VITE_API_URL=https://<your-api>.onrender.com
```

5. Deploy. After the Vercel domain is known, set `CORS_ALLOWED_ORIGINS` and
   `CSRF_TRUSTED_ORIGINS` on Render to that exact origin and redeploy the
   backend.

`VITE_API_URL` is baked in at build time. Changing it requires a new Vercel
deployment.

## 5. First production accounts and data

The backend runs `python manage.py ensure_admin` on every start. Set these
variables on the `invictoria-api` Render service (**Environment**):

| Variable | Required | Purpose |
|---|---|---|
| `DJANGO_SUPERUSER_EMAIL` | Yes | Email for the bootstrap administrator. |
| `DJANGO_SUPERUSER_PASSWORD` | Yes | Password for the bootstrap administrator (8+ characters). |
| `DJANGO_SUPERUSER_FULL_NAME` | No | Display name. Defaults to `Administrator`. |
| `DJANGO_SUPERUSER_ROLE` | No | `ADMIN` or `SUPER_ADMIN`. Defaults to `SUPER_ADMIN`. |

The command only creates the account when it is missing; an existing account
is left untouched, so restarts and redeploys are safe. When both variables are
unset the command is a no-op.

`ADMIN` accounts require `database/migrations/010-admin-role-restored.sql` to
have been applied. Use `SUPER_ADMIN` (the default) if you are unsure.

Alternatively, create the first administrator from a Render shell:

```bash
python manage.py shell -c "from apps.users.admin_models import Admin; Admin.objects.create_admin(email='admin@yourdomain.com', password='<strong-password>', full_name='Administrator', role='SUPER_ADMIN')"
```

Then sign in at `https://<your-frontend>.vercel.app/signin` and use the admin
panel to:

1. Create the event (title, venue, start/end, registration close, currency).
2. Create the payment configurations for that event:
   - `SOLO` — solo participant fee
   - `PAIR_TOTAL` — total fee for a two-member team
   - `JOINER` — fee owed by the second member
3. Upload the payment QR image for each configuration.

Team registration fails with a clear payment-configuration error if the
required active configs for the event do not exist.

## 6. Production smoke test

Run these in order against the deployed URLs:

1. `GET https://<api>.onrender.com/health` returns 200.
2. Register a new participant; the team is created and payment rows appear.
3. Open the QR payment step; the QR image loads from the backend.
4. Upload a payment screenshot; it is accepted.
5. Approve the payment as admin; the participant sees `VERIFIED` and the ticket.
6. Reload the app and re-open the proof after a backend restart to confirm R2
   persistence.
7. Sign in as admin and volunteer; verify both dashboards load.
8. Check that a non-admin user cannot open admin endpoints or `/admin`.

## 7. Common failures

| Symptom | Cause / fix |
|---|---|
| `DisallowedHost` | Add the backend hostname to `DJANGO_ALLOWED_HOSTS`. |
| CORS error in browser | `CORS_ALLOWED_ORIGINS` must exactly match the Vercel origin, including `https://`. |
| `PAYMENT_MEDIA_BACKEND=s3 requires...` | One or more R2 variables are missing on Render. |
| QR/proof uploads disappear after redeploy | R2 is not enabled or Render is still using the filesystem backend. |
| `relation "users" does not exist` | Apply the canonical Neon SQL before the first Render deploy. |
| Admin login returns CSRF failure | Add both backend and frontend origins to `CSRF_TRUSTED_ORIGINS`. |
| Team registration says no active payment config | Create `SOLO`, `PAIR_TOTAL`, and `JOINER` configs for the event. |
| First request is very slow | Render free service woke from sleep. |

## 8. Local development remains unchanged

Local development still uses the filesystem storage backend by default, so no
R2 credentials are needed:

```powershell
cd backend
python manage.py runserver --settings=config.settings.dev
```

To exercise the S3 path locally, set `PAYMENT_MEDIA_BACKEND=s3` and the `R2_*`
variables in `backend/.env`.
