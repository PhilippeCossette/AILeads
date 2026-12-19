# Frontend (TanStack Start)

UI only. All data comes from the backend API. Read the root `CLAUDE.md` first.

## Commands (from root: `pnpm --filter frontend <cmd>`)
- `dev` — http://localhost:3000
- `typecheck`, `lint`, `test`, `build`

## Folder layout
- `src/routes/` — pages (TanStack file-based routing)
- `src/components/` — app components
- `src/components/ui/` — shadcn components (add with the shadcn CLI, don't edit by hand)
- `src/lib/api.ts` — typed API functions (one per endpoint), the ONLY way to call the backend
- `src/lib/` — other helpers
- `src/hooks/` — React hooks

## Rules
1. `src/lib/api.ts` uses `fetch` with `credentials: "include"` and `VITE_API_URL`, and types every function with the contract types (`import type { ... } from "backend/src/contracts/..."`).
2. Fetch data with TanStack Query (or route loaders) through `src/lib/api.ts`.
3. Handle loading, error and empty states on every screen that loads data.
4. No secrets here. Only `VITE_` env vars, and they are public.
5. Never import runtime code from `backend/`. Only `import type`.
6. Don't use TanStack Start server functions for app data; the backend owns data.
7. Use Tailwind + shadcn/ui. Mobile-first. Keep components small.
8. Forms: validate on the client for UX, but the backend is the real validation.

## Gotchas
- 
