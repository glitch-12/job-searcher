# Architecture — Job Matcher

Full-stack app: users store their skills/experience, the backend queries a licensed
job-data API (JSearch, via RapidAPI — not LinkedIn scraping, which violates their ToS),
scores/ranks results against the user's profile, and the frontend shows matched jobs.

## System overview

```mermaid
flowchart LR
    subgraph Clients
        Web[Web app<br/>React + TS]
        Mobile[Mobile app<br/>React Native<br/>(Phase 6, stretch)]
    end

    subgraph Backend[Backend API — Node.js + TypeScript]
        API[REST API<br/>Express/Fastify]
        Auth[Auth service<br/>JWT]
        Match[Matching/ranking logic]
        Cache[(Redis cache<br/>job search results)]
    end

    DB[(PostgreSQL<br/>via Prisma)]
    JSearch[[JSearch API<br/>RapidAPI]]

    Web -->|HTTPS/JSON| API
    Mobile -.->|HTTPS/JSON| API
    API --> Auth
    API --> Match
    Match --> Cache
    Match --> JSearch
    API --> DB
```

## Monorepo layout

```
/backend            Node.js + TypeScript API
/frontend-web        React + TypeScript (Vite)
/frontend-mobile      React Native (added in Phase 6)
/shared              Shared TypeScript types/DTOs used by backend + both frontends
```

Managed as npm/pnpm workspaces so `shared` types are imported directly by backend
and frontend instead of duplicated or hand-synced.

## Backend

- **Runtime**: Node.js + TypeScript
- **Framework**: Express (or Fastify — decide in Phase 0)
- **Database**: PostgreSQL, accessed via Prisma ORM
- **Cache**: Redis — caches JSearch results per (skills, location, filters) key with a
  short TTL, both for latency and to stay under the API's rate limit
- **Auth**: JWT access token + refresh token, bcrypt for password hashing
- **Validation**: zod schemas shared between request validation and DTO types
- **External integration**: JSearch API client (isolated in its own module so it can be
  swapped for Adzuna/another provider without touching matching logic)
- **Testing**: Jest + Supertest for integration tests against a test database
- **Docs**: OpenAPI/Swagger, generated from route definitions

### Data model (initial)

```mermaid
erDiagram
    User ||--o{ Skill : has
    User ||--o{ SavedSearch : saves
    User ||--o{ SavedJob : bookmarks

    User {
        uuid id PK
        string email
        string passwordHash
        string experienceLevel
        int yearsExperience
        datetime createdAt
    }
    Skill {
        uuid id PK
        uuid userId FK
        string name
    }
    SavedSearch {
        uuid id PK
        uuid userId FK
        json filters
        datetime createdAt
    }
    SavedJob {
        uuid id PK
        uuid userId FK
        string externalJobId
        json jobSnapshot
        datetime savedAt
    }
```

### API surface (initial)

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Get access + refresh token |
| POST | `/auth/refresh` | Rotate access token |
| GET | `/me` | Current user profile |
| PUT | `/me/skills` | Set/update skills + experience |
| GET | `/jobs/search` | Search + rank jobs against stored profile |
| POST | `/jobs/:id/save` | Bookmark a job |
| GET | `/jobs/saved` | List bookmarked jobs |
| GET | `/searches` | Search history |

## Frontend (web)

- **Framework**: React + TypeScript, Vite
- **State**: Zustand (already used in your Undercover project — reused deliberately for
  consistency)
- **Styling**: Tailwind CSS
- **Routing**: React Router
- **Data fetching**: a thin typed API client built on the `shared` DTOs, TanStack Query
  for caching/loading/error states
- **Deployment**: Vercel (or Netlify)

## Frontend (mobile — Phase 6, stretch)

- React Native, reusing `shared` types and the same API client shape as web.
- Not built until the web client + API are stable, so it isn't blocked on API churn.

## Cross-cutting

- **CI**: GitHub Actions — lint, typecheck, test on every push; separate jobs for
  backend and frontend-web
- **Containerization**: Dockerfile for backend, `docker-compose.yml` for local dev
  (Postgres + Redis + backend)
- **Secrets**: RapidAPI key, JWT secret, DB URL — via `.env`, never committed;
  documented in `.env.example`
