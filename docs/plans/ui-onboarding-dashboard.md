# Plan: App shell, onboarding wizard, phone setup choice, dashboard

Status: in progress on `feat/ui-onboarding-dashboard` (started 2026-12-30).

## Decisions (owner, 2026-12-30)

- **Phone setup choice** is saved on the business (`forward` = keep my cell, `business_number` = the Twilio number becomes the business number). **UI only for now:** call handling doesn't change. In `business_number` mode, calls go straight to the AI greeting and voicemail (his cell doesn't ring) until a ring-through mode is built. The cons list says so.
- **Wizard covers the full setup:** Welcome → Business (name + hours) → Phone choice → Connect (number, alert cell, forwarding code or "put it on your truck") → Done. Connect can be finished later (number buying is off in some environments).
- **"Calls saved"** = phone leads (source `phone`) created this month.

## Backend

- `organization.phone_setup` (enum `forward` / `business_number`, nullable) and `organization.onboarding_completed_at` (timestamptz). The column has `DEFAULT now()` so businesses that exist today count as onboarded; `createOrganization` inserts `null`.
- Contracts: `OrganizationResponse` + `phoneSetup`, `onboardingCompletedAt`; `UpdateOrganizationInput` + `phoneSetup`; `MeResponse.organization` + `onboardingCompleted`; `LeadSummaryResponse` + `missedCallsMonth`.
- `POST /api/organization/onboarding/complete` (owner/admin) → `OrganizationResponse`. Idempotent.
- Current step is worked out from data (no stored step): no business → business; no choice → phone; otherwise connect.

## Frontend

- Theme: brand primary, clean neutral background, remove the starter template CSS.
- Shell: shadcn `sidebar` (desktop), sheet menu on mobile.
- Onboarding: `routes/_authed/onboarding/*`, `components/onboarding/*` (layout, stepper, illustrations from `public/illustration`), Motion step transitions, reduced motion respected.
- `PhoneSetupChoice`: two cards with pros/cons, used in onboarding and Settings. `/phone` shows forwarding codes only in `forward` mode.
- Dashboard: KPI row (calls saved, to call back, won, month usage), filter bar (status pills with counts, search, reset), table/cards toggle (saved in localStorage, cards only on phones), inline status menu on every row/card. Lead page: one-tap status buttons.

## Checklist

1. [x] Schema + `db:generate`, `db:migrate` on dev (approved 2026-12-30)
2. [x] Contracts, service, routes, tests
3. [x] shadcn components + motion, theme, shell
4. [x] Onboarding routes and guard
5. [x] Phone choice in Settings, `/phone` by mode
6. [x] Dashboard + lead status
7. [x] `pnpm typecheck && pnpm lint && pnpm test`, frontend build
8. [ ] Check in the browser at 375px and desktop (not done: Chrome extension wasn't connected)
