---
description: Review the current changes with a fresh reviewer
---

Use the `code-reviewer` subagent to review the current diff (`git diff master...HEAD` plus uncommitted changes), covering both frontend/ and backend/.

Then show me its findings grouped as: Must fix / Should fix / Nice to have.
Don't fix anything until I say which ones to fix.
