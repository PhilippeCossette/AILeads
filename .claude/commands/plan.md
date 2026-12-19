---
description: Plan a feature before writing any code
---

Feature to plan: $ARGUMENTS

1. Read CLAUDE.md, frontend/CLAUDE.md, backend/CLAUDE.md, docs/PRD.md, backend/src/db/schema.ts and the files related to this feature.
2. Write a plan in `docs/plans/<short-feature-name>.md` with:
   - Goal (1-2 lines)
   - Backend: schema changes, API routes (method + path + input + output), how each route checks the user's access
   - Frontend: pages/components to create or change, which API routes they call
   - Files to create / change, grouped by frontend / backend
   - Step-by-step checklist, backend first, then frontend
   - Tests to add
   - Open questions
3. DO NOT write any code yet. Show me the plan and wait for my approval.
