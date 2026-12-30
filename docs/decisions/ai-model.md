# Decision: AI model for the SMS intake

Date: 2026-12-20 · Status: decided, cost to be measured

## Decision

The SMS intake conversation uses **Claude Haiku 5.5** (`claude-haiku-5-5`), set through `ANTHROPIC_MODEL` in `backend/.env` so it can change without a code change.

- Code: `backend/src/services/intake-ai.service.ts`.
- One `messages.parse()` call per caller reply, with structured output (zod schema → typed `reply` + lead fields).
- `effort: "low"`: short chat turns don't need deep reasoning.
- The system prompt is stable and marked for prompt caching. Per-lead details (business name, time, hours, known fields) go in a second system block.
- The 911 keyword check, opt-out handling, closing rules and fallback SMS are in code (`intake-turn.ts`, `lib/safety.ts`, `lib/opt-out.ts`). The model only writes the next question and extracts fields.

## Why

- The PRD asks for a fast, low-cost model. Each turn is a short text message, and Haiku replies quickly, which helps the "reply within 1 minute" goal.
- Price: $0.10 / $0.50 per million input / output tokens (prompts up to 100K tokens).
- Considered: Claude Opus 5.5 ($4 / $20). It gives better judgment and French, but costs roughly 40× more per lead. Switch `ANTHROPIC_MODEL` if real conversations show Haiku isn't good enough.
- Haiku has no server-side refusal fallback. A refusal, an API error or an unparsable answer sends the fixed fallback SMS and keeps the lead open.

## Cost per lead

| | Estimate | Measured |
|---|---|---|
| AI turns per lead | 3–6 | _to measure_ |
| Tokens per turn | ~1.5K in, ~0.3K out | _to measure_ |
| **AI cost per lead** | **≈ $0.002 USD** | _to measure_ |

Fill in "Measured" after the first real end-to-end tests: log `response.usage` for a few leads.

Twilio costs per lead are separate and much larger than the AI cost: SMS segments, call minutes and recording storage.
