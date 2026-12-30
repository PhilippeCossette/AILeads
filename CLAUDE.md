# Project: AiLeads (working name)

Missed-call text-back for handymen and small trades. When the handyman can't answer, his calls forward to a Twilio number. An AI texts the caller to collect the job details, then sends him a lead summary by SMS. Urgent jobs also trigger repeated SMS and calls, and safety keywords make the AI tell the caller to call 911.
Users: solo small-business owners (one user per account) on a web dashboard. Plans are $49 or $89 CAD per month (100 or 300 leads), with a 7-day trial.
**Market: Quebec, Canada. ALL user-facing text (web UI, emails, AI SMS to callers, alerts) is in Quebec French.** Keep strings in translation files so English can be added later. Code, identifiers and docs stay in English.

Full product spec: `docs/PRD.md`

## Structure (pnpm monorepo)
- `frontend/` — TanStack Start app (UI only). See `frontend/CLAUDE.md`.
- `backend/` — Express API server (all data, auth, Stripe). See `backend/CLAUDE.md`.
- `docs/` — PRD, plans, decisions.
- Always run Claude from this root folder.

## Stack
- Frontend: TanStack Start (React, TypeScript strict), Tailwind v4, shadcn/ui, TanStack Query
- Backend: Express 5 (Node, TypeScript), Neon (Postgres), Drizzle ORM + drizzle-kit, zod
- Auth: BetterAuth
- Billing: Stripe
- Tests: Vitest (both packages), supertest (backend routes)
- Package manager: pnpm workspaces

## Root commands (run from this folder)
- `pnpm dev` — runs frontend (port 3000) and backend (port 3001) together
- `pnpm typecheck` — typecheck both packages
- `pnpm lint` — lint both
- `pnpm test` — test both
- `pnpm build` — build both
- `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:studio` — Drizzle, runs in backend

## How frontend and backend talk (the API contract)
- Every endpoint has its request and response shapes defined ONCE as zod schemas in `backend/src/contracts/<resource>.ts`, with types exported via `z.infer` (e.g. `CreateCustomerInput`, `Customer`).
- The backend validates requests with those schemas.
- The frontend calls the API ONLY through typed functions in `frontend/src/lib/api.ts`, which use those types (`import type` from `backend/src/contracts`). No `fetch` calls scattered in components.
- The frontend may import TYPES from `backend` (`import type`), never runtime code.
- API base URL comes from `VITE_API_URL` (dev: `http://localhost:3001`). All routes are under `/api`.
- Auth uses cookies; backend CORS allows the frontend origin with credentials.
- When an endpoint changes: update its contract first, then the route, then `frontend/src/lib/api.ts` and its callers, in the same task. Run typecheck on both.

## Rules (always follow)
1. Before saying a task is done: run `pnpm typecheck && pnpm lint && pnpm test` from the root and fix failures.
2. Default git branch is `master`. Work on a feature branch, small commits.
3. The frontend never talks to the database or Stripe secret APIs. All of that is in `backend/`.
4. Never put secrets in code. Each package has its own `.env` (never read or print them).
5. No `any` in TypeScript. No unused code left behind.
6. Keep changes small and focused on the task. Don't refactor unrelated code.
7. If something is unclear, ask before guessing.

## Gotchas (add a line every time the agent makes a mistake)
- Forms use **TanStack Form** (`@tanstack/react-form`) + shadcn/ui, NOT React Hook Form. When a library name is ambiguous, ask instead of guessing.
