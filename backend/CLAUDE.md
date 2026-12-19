# Backend (Express + Neon + Drizzle)

The API server. Owns the database, auth and Stripe. Read the root `CLAUDE.md` first.

## Commands (from root: `pnpm --filter backend <cmd>`)
- `dev` — http://localhost:3001 (tsx watch)
- `typecheck`, `lint`, `test`, `build`
- `db:generate` — `drizzle-kit generate`
- `db:migrate` — `drizzle-kit migrate`
- `db:studio` — `drizzle-kit studio`

## Folder layout
- `src/index.ts` — starts the server (`app.listen`)
- `src/app.ts` — creates the Express app, middleware, mounts routers under `/api` (exported so tests can use it with supertest)
- `src/routes/` — one router per resource (e.g. `customers.ts`)
- `src/contracts/` — zod schemas + `z.infer` types for every request/response (shared with the frontend as types)
- `src/middleware/` — `requireAuth`, `validate(schema)`, CORS, error handler
- `src/db/schema.ts` — Drizzle schema (single source of truth)
- `src/db/index.ts` — Drizzle client (Neon, from `DATABASE_URL`)
- `src/services/` — business logic used by routes (Stripe, emails...)
- `drizzle/` — generated SQL migrations (never edit by hand)
- `drizzle.config.ts`

## Database workflow
1. Change `src/db/schema.ts`.
2. Run `pnpm db:generate` and read the generated SQL.
3. Run `pnpm db:migrate` against the DEV Neon branch only (ask first).
4. Never run migrations against production. Never use `drizzle-kit push`.

## Rules
1. Every route validates `req.body` / `req.params` / `req.query` with the zod schema from `src/contracts/` via the `validate()` middleware.
2. Responses match the contract's response type (type the handler with it).
3. There is no RLS: every route that touches data uses `requireAuth` and filters by the logged-in user's id / org id (`req.user`). Never trust an id sent by the client for ownership.
4. Use the Drizzle query builder; never build SQL by concatenating user input.
5. Multi-step writes go in a transaction.
6. Add indexes for columns used in where / joins.
7. Errors: throw or `next(err)`; one central error handler returns proper status codes and JSON `{ error: string }`, never stack traces. (Express 5 forwards async errors automatically.)
8. Use `helmet`, and CORS limited to the frontend origin with `credentials: true`.
9. Stripe webhook route uses `express.raw()` (mounted BEFORE `express.json()`) and verifies the signature; compute amounts on the server.
10. Test routes with supertest against `app` (no real server).

## Gotchas
- 
