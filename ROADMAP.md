# Roadmap — Job Matcher

Step-by-step build order. Each phase has an exit criterion — don't move on until it's
demoable, not just "code written." See [ARCHITECTURE.md](./ARCHITECTURE.md) for the
full system design.

## Phase 0 — Foundation
- Monorepo scaffold: npm/pnpm workspaces (`backend`, `frontend-web`, `shared`)
- Backend: Express/Fastify app, TypeScript config, Prisma connected to local Postgres,
  `/health` endpoint
- Frontend: Vite + React + TS scaffold, one placeholder route
- `docker-compose.yml` for local Postgres (+ Redis)
- CI (`ci.yml`): lint → typecheck → test, required on PRs, green on empty/near-empty repo

**Exit criteria:** `docker compose up`, backend `/health` returns 200, frontend renders,
CI is green.

## Phase 1 — Auth (first vertical slice)
- Backend: `User` model, `/auth/signup`, `/auth/login`, `/auth/refresh`, JWT middleware,
  bcrypt password hashing, zod request validation
- Frontend: signup/login pages, auth state (Zustand), protected route wrapper, token
  storage
- Tests: Supertest integration tests for all three auth routes

**Exit criteria:** Can sign up and log in from the actual UI, hit a protected `/me` route,
and see a real response — full loop working end to end. This proves the whole pipeline
(DB → API → auth → frontend) before scaling to more features.

## Phase 2 — Profile & skills
- Backend: `Skill` model, `PUT /me/skills`, `GET /me`
- Frontend: profile page — add/edit skills, set experience level + years

**Exit criteria:** User can save skills/experience and it persists across logins.

## Phase 3 — Job search integration
- Backend: JSearch API client module (isolated, swappable), `GET /jobs/search`,
  matching/ranking logic (score returned jobs against stored skills), Redis cache layer
  keyed on (skills, location, filters) with TTL
- Frontend: search page, ranked results list, basic filters (location, remote,
  experience level)

**Exit criteria:** Searching from the UI returns real jobs from JSearch, ranked by
relevance to the user's stored skills.

## Phase 4 — Saved jobs & search history
- Backend: `SavedJob` + `SavedSearch` models, save/unsave endpoints, `/searches`
- Frontend: bookmark button on results, "Saved jobs" page, search history view

**Exit criteria:** Full loop — search, save, revisit later — works end to end.

## Phase 5 — Polish & deploy
- Backend: rate-limiting middleware, centralized error handling, OpenAPI/Swagger docs,
  Dockerfile, deploy to Render/Railway
- Frontend: loading/error states, responsive pass, deploy to Vercel
- `README.md`: architecture diagram, setup instructions, live demo link — written so it
  can be linked directly from your resume

**Exit criteria:** Publicly reachable live demo (web + API), README good enough that a
recruiter clicking through it understands the project in under a minute.

## Phase 6 — Mobile client (stretch)
- `frontend-mobile`: React Native app reusing `shared` types and the same API client
  shape as the web app
- No new backend work — proves the API is genuinely client-agnostic

**Exit criteria:** Mobile app supports the same core loop (search → view → save) as web.

## Explicit non-goals (for this pass)
- No LinkedIn scraping — JSearch (RapidAPI) only, see [ARCHITECTURE.md](./ARCHITECTURE.md)
- No multi-provider job aggregation beyond JSearch in the first pass
- No admin dashboard / employer-side features — this is a job-seeker tool only
- No native mobile modules — RN app (Phase 6) is pure JS/TS, no custom native code
