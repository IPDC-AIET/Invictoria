# Invictoria — file structure

Invictoria — Technical Debate Competition Platform (IPDC, 4–5 December).

This repository contains **the agreed file/folder structure, ownership metadata and planning documentation**. No feature implementation is included.

Frontend stack: **Next.js 16 App Router + React 19**. Database team: **DB1–DB4** (akash, avin, soham, manju).

## Contributors

**15 contributors · 3 teams**

| Team | Count | Folder | Owner IDs |
|---|---:|---|---|
| Backend | 7 | `backend/` | D1–D7 |
| Frontend | 4 | `frontend/` | F1–F4 |
| Database | 4 | `database/` | DB1–DB4 |

Machine-readable roster: [`contributors.json`](contributors.json) · AI context: [`AGENTS.md`](AGENTS.md) · GitHub ownership: [`.github/CODEOWNERS`](.github/CODEOWNERS)

## Tree

```
Invictoria/
├── .github/{CODEOWNERS,README.md}
├── AGENTS.md
├── contributors.json
├── README.md
├── .gitignore
├── backend/
│   ├── README.md
│   ├── config/settings/{base,dev,prod}.py + urls.py, asgi.py, wsgi.py
│   ├── api/v1/urls.py
│   ├── apps/
│   │   ├── common/        models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── users/         models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── teams/         models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── payments/      models.py serializers.py views.py urls.py apps.py tests/ migrations/   (no payment gateway; target: QR + payment-proof upload + admin approval + confirmed ticket — currently `razorpay.py webhooks.py` TODO placeholders on disk; renames are doc-only follow-ups)
│   │   ├── competition/   models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── scores/        models.py serializers.py views.py urls.py apps.py ranking.py tests/ migrations/
│   │   └── announcements/ models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   ├── tests/{integration,e2e}/
│   ├── postman/technical-debate.postman_collection.json
│   ├── manage.py, requirements.txt, pytest.ini, .env.example
├── frontend/
│   ├── README.md
│   ├── app/
│   │   ├── layout.jsx, page.jsx, not-found.jsx, globals.css
│   │   ├── login/, register/, admin/
│   │   ├── teams/{register,me}/
│   │   ├── payments/{page,status}/
│   │   ├── competition/{page,rounds}/
│   │   ├── scores/, leaderboard/, announcements/
│   ├── src/
│   │   ├── api/{client,endpoints,auth}.js
│   │   ├── auth/{AuthContext,ProtectedRoute,EligibleRoute}.jsx
│   │   ├── components/{Layout,ErrorBoundary}.jsx + ui/{Button,Field,Alert}.jsx
│   │   ├── features/
│   │   │   ├── teams/pages/{TeamRegister,TeamProfile}Page.jsx
│   │   │   ├── payments/{components/{PaymentQr,PaymentProofUpload}.jsx,pages/{Payment,PaymentStatus}Page.jsx}   (doc-only target naming; currently `components/RazorpayCheckout.jsx` TODO on disk; no payment-gateway SDK)
│   │   │   ├── competition/pages/{Competition,Rounds}Page.jsx
│   │   │   ├── scores/pages/{Leaderboard,ScoreEntry}Page.jsx
│   │   │   └── announcements/pages/AnnouncementsPage.jsx
│   │   ├── utils/format.js
│   │   ├── styles/global.css
│   │   └── mocks/.gitkeep
│   ├── tests/scaffold.test.js
│   └── package.json, next.config.mjs, .env.example
├── database/
│   ├── README.md
│   ├── schema/
│   │   ├── 001-topics-admin.sql       DB1 akash
│   │   ├── 002-teams.sql              DB2 avin
│   │   ├── 003-rounds-matches.sql     DB3 soham
│   │   └── 004-scores-leaderboard.sql DB4 manju
│   ├── queries/leaderboard.sql
│   ├── seeds/.gitkeep
│   ├── change-requests/README.md
│   └── backups/README.md
├── docs/
│   ├── README.md
│   ├── 01-backend-work-allocation.md
│   ├── 02-platform-specification-alignment.md
│   ├── 03-api-contract-v1.md
│   ├── 04-database-contract.md
│   ├── 05-frontend-architecture.md
│   ├── 06-git-collaboration.md
│   ├── 07-testing-and-release-checklist.md
│   ├── 08-decision-log.md
│   └── 09-project-structure-audit.md
└── event_competition_management_platform_specification.md + Technical_Debate_Backend_Team_Work_Allocation.pdf
```

## Branch model

`feature/<ID>-<slug>` → `integration/<team>` → `develop` → `main` (protected).
