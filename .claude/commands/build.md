---
description: Implement an approved plan step by step
---

Implement the plan: $ARGUMENTS (a file in docs/plans/)

- Create a feature branch from `master` if not already on one.
- Do the checklist one step at a time, backend first, then frontend. Tick each box in the plan file when done.
- If the schema changes: edit `backend/src/db/schema.ts`, run `pnpm db:generate`, show me the generated SQL, then ask before running `pnpm db:migrate` (dev branch only).
- After each backend step run `pnpm --filter backend typecheck`; after each frontend step run `pnpm --filter frontend typecheck`. Fix errors before moving on.
- Write the tests listed in the plan.
- At the end run `pnpm typecheck && pnpm lint && pnpm test` from the root. Everything must pass.
- Then summarize what changed in 5 lines max.
