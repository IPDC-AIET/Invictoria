# Invictoria — file structure

Invictoria — Technical Debate Competition Platform (IPDC, 4–5 December).

This repository contains **only the agreed file/folder structure and ownership metadata**. No feature implementation is included.

## Contributors

**14 contributors · 3 teams**

| Team | Count | Folder | Owner IDs |
|---|---:|---|---|
| Backend | 7 | `backend/` | D1–D7 |
| Frontend | 4 | `frontend/` | F1–F4 |
| Database | 3 | `database/` | DB1–DB3 |

Machine-readable roster: [`contributors.json`](contributors.json) · AI context: [`AGENTS.md`](AGENTS.md) · GitHub ownership: [`.github/CODEOWNERS`](.github/CODEOWNERS)

## Tree

```
Invictoria/
├── .github/CODEOWNERS
├── AGENTS.md
├── contributors.json
├── README.md
├── .gitignore
├── backend/
│   ├── config/settings/{base,dev,prod}.py + urls.py, asgi.py, wsgi.py
│   ├── api/v1/urls.py
│   ├── apps/
│   │   ├── common/        models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── users/         models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── teams/         models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── payments/      models.py serializers.py views.py urls.py apps.py razorpay.py webhooks.py tests/ migrations/
│   │   ├── competition/   models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   │   ├── scores/        models.py serializers.py views.py urls.py apps.py ranking.py tests/ migrations/
│   │   └── announcements/ models.py serializers.py views.py urls.py apps.py tests/ migrations/
│   ├── tests/{integration,e2e}/
│   ├── postman/technical-debate.postman_collection.json
│   ├── manage.py, requirements.txt, pytest.ini, .env.example
├── frontend/
│   ├── src/
│   │   ├── main.jsx, App.jsx
│   │   ├── api/{client,endpoints,auth}.js
│   │   ├── auth/{AuthContext,ProtectedRoute,EligibleRoute}.jsx
│   │   ├── components/{Layout,ErrorBoundary}.jsx + ui/{Button,Field,Alert}.jsx
│   │   ├── pages/{Home,Login,Register,AdminDashboard,NotFound}Page.jsx
│   │   ├── features/
│   │   │   ├── teams/pages/{TeamRegister,TeamProfile}Page.jsx
│   │   │   ├── payments/{components/RazorpayCheckout.jsx,pages/{Payment,PaymentStatus}Page.jsx}
│   │   │   ├── competition/pages/{Competition,Rounds}Page.jsx
│   │   │   ├── scores/pages/{Leaderboard,ScoreEntry}Page.jsx
│   │   │   └── announcements/pages/AnnouncementsPage.jsx
│   │   ├── utils/format.js
│   │   ├── styles/global.css
│   │   └── mocks/.gitkeep
│   ├── tests/.gitkeep
│   └── package.json, vite.config.js, index.html, .env.example
├── database/
│   ├── schema/{001-core,002-competition,003-indexes}.sql
│   ├── seeds/dev_seed.sql
│   ├── queries/leaderboard.sql
│   ├── change-requests/.gitkeep
│   ├── backups/.gitkeep
└── docs/.gitkeep
```

## Branch model

`feature/<ID>-<slug>` → `integration/<team>` → `develop` → `main` (protected).
