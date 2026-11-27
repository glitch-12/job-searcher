# Job Matcher

A full-stack app that matches your skills and experience against live job listings and
ranks them by relevance. Built as a portfolio project to demonstrate backend API design,
auth, database modeling, third-party API integration, and deployment — not just frontend
work.

**Live demo:** _coming soon_
**API docs:** `/docs` (Swagger UI) once the backend is running

## Features

- Email/password auth with JWT access + refresh tokens
- Profile with saved skills, experience level, and years of experience
- Job search against [JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
  (RapidAPI), ranked by how well each listing matches your saved skills — falls back to a
  mock provider automatically if no API key is configured, so the app is fully runnable
  without one
- Save/unsave jobs, with search history you can re-run
- Rate limiting, centralized error handling, and OpenAPI docs on the API
- Job search results are cached in Redis, keyed by skills + filters, to cut latency and
  stay under the job API's rate limit — optional: the app falls back to querying the
  provider directly if `REDIS_URL` isn't set

## Tech stack

| | |
|---|---|
| **Backend** | Node.js, TypeScript, Express, PostgreSQL + Prisma, Redis cache, JWT auth, Jest + Supertest |
| **Frontend** | React, TypeScript, Vite, Zustand, React Router |
| **Shared** | A `shared` workspace package for types/DTOs used by both sides |
| **Infra** | Docker (backend), GitHub Actions CI (lint/typecheck/test) |

## Architecture

```mermaid
flowchart LR
    subgraph Client
        Web[Web app<br/>React + TS]
    end

    subgraph Backend[Backend API — Node.js + TypeScript]
        API[REST API<br/>Express]
        Auth[Auth<br/>JWT]
        Match[Matching / ranking]
    end

    DB[(PostgreSQL<br/>via Prisma)]
    JSearch[[JSearch API<br/>RapidAPI]]

    Web -->|HTTPS/JSON| API
    API --> Auth
    API --> Match
    Match --> JSearch
    API --> DB
```

Monorepo layout:

```
/backend         Node.js + TypeScript API
/frontend-web    React + TypeScript (Vite)
/shared          Shared TypeScript types used by both
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [ROADMAP.md](./ROADMAP.md) for the full
design and build history.

## Running locally

**Prerequisites:** Node.js 22+, PostgreSQL (a local install or `docker compose up` using
the included `docker-compose.yml`, which also starts Redis)

```bash
npm install
```

Set up the backend environment (copy and fill in `backend/.env`):

```bash
cp backend/.env.example backend/.env
```

`RAPIDAPI_KEY` is optional — leave it blank to use the built-in mock job provider, or add
a free key from [RapidAPI's JSearch page](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
to search real listings. `REDIS_URL` is also optional — leave it blank to run without a
cache, or point it at the Redis started by `docker-compose.yml` to cache search results.

Run database migrations:

```bash
npm exec --workspace backend -- prisma migrate deploy --schema prisma/schema.prisma
```

Start both apps:

```bash
npm run dev:backend   # http://localhost:4000  (API docs at /docs)
npm run dev:web       # http://localhost:5173
```

## Testing

```bash
npm run test        # all workspaces
npm run lint
npm run typecheck
```

The backend test suite runs against a real PostgreSQL database (`job_matcher_test`),
configured via `backend/.env.test`, and always uses the mock job provider regardless of
`RAPIDAPI_KEY` so it never depends on the network.

## Deployment

Stack: **Neon** (free serverless Postgres, no expiration) + **Render** (free Docker web
service, using `backend/Dockerfile`) + **Vercel** (free static hosting for the Vite build).
$0/month; the only tradeoff is a ~30-60s cold start on the backend if it's been idle.

### 1. Database — Neon

1. Sign up at [neon.com](https://neon.com) (no card required) and create a project.
2. Copy the connection string it gives you (starts with `postgresql://`) — you'll paste
   this into Render in the next step, as `DATABASE_URL`.

### 2. Backend — Render

1. Sign up at [render.com](https://render.com) and connect your GitHub account.
2. New → Blueprint, point it at this repo. Render will read `render.yaml` at the repo
   root and set up the `job-matcher-api` service automatically (Docker, free plan,
   health check at `/health`).
3. It will prompt for the env vars marked `sync: false` in `render.yaml`:
   - `DATABASE_URL` — the Neon connection string from step 1
   - `JWT_SECRET` / `JWT_REFRESH_SECRET` — generate strong random values (never reuse
     the `dev-only-*` placeholders from local `.env`)
   - `RAPIDAPI_KEY` — your JSearch key (leave blank to run on the mock provider instead)
   - `CORS_ORIGIN` — leave blank for now; come back and set it to your Vercel URL once
     step 3 is done, then redeploy
4. Deploy. The container runs `prisma migrate deploy` automatically on every start, so
   the Neon database gets its schema applied on first boot.
5. Note the resulting URL (`https://<something>.onrender.com`) — needed for step 3.

### 3. Frontend — Vercel

1. Sign up at [vercel.com](https://vercel.com), import this repo. It reads `vercel.json`
   at the repo root, so build/output settings are already correct.
2. Add an environment variable: `VITE_API_URL` = your Render URL from step 2.
3. Deploy. Then go back to Render and set `CORS_ORIGIN` to this Vercel URL, and redeploy
   the backend so it only accepts requests from your actual frontend.

## Non-goals (for this pass)

- No LinkedIn scraping — job data comes from a licensed API (JSearch) to respect their
  Terms of Service
- No multi-provider job aggregation beyond JSearch
- No employer/admin-side features — job-seeker tool only
