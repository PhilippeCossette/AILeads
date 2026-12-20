# Plan: Sign-up + onboarding (organization), email verification, account settings

Status: **built on `feat/onboarding-account`**; the migration and the manual run-through are still to do.
Replaces the earlier `auth-profile` draft, based on your answers of 2026-12-20.

## Goal
1. A new user signs up (name, email, password) and verifies their email. In the same flow they then create their business (organization: name + business hours).
2. Logged-in users can change their name, email and password, reset a forgotten password and delete their account.
3. Every data route checks the session (`requireAuth`) and the user's membership in the organization (`requireOrg`).

## Decisions from your answers
- Data model: **users** (Better Auth) → **memberships** (`userId` + `organizationId` + `role`) → **organizations** (name, Stripe customer id, plan). Business hours live in their own table linked to the organization.
- Emails are **printed to the backend console** for now; Resend later (see `docs/reminders/`).
- Email verification **now**, changing email **now**, delete account **now**.
- URL paths stay in **English**; only the content is French.
- Phone + SMS verification **later** (with Twilio).
- **Our own tables** (not Better Auth's organization plugin).
- Business hours: **one opening range per day**.
- Delete account: **re-enter the password only** (no email step).
- Unverified email: **log-in is blocked** until the email is verified.
- Forms: **TanStack Form (`@tanstack/react-form`) + shadcn/ui** everywhere (see "Forms" below).

## The flow
```
/auth (Inscription tab: name, email, password)
   → POST /api/auth/sign-up/email      (Better Auth; verification email → console)
   → /verify-email  « Vérifiez vos courriels »  [Renvoyer le courriel]
   → user clicks the link → GET /api/auth/verify-email?token=…&callbackURL=/onboarding
        (email marked verified, user signed in automatically)
   → /onboarding  « Votre entreprise »: business name + hours per day
   → POST /api/organization            (creates org + owner membership + hours, one transaction)
   → /  (dashboard)
```
- Log-in with an unverified email → Better Auth refuses (`EMAIL_NOT_VERIFIED`) → we show a French message + « Renvoyer le courriel ».
- Logged in but no organization yet (e.g. closed the tab after verifying) → every protected page redirects to `/onboarding`.

---

## Backend

### Schema changes (`backend/src/db/schema.ts`)
Better Auth's `user`, `session`, `account`, `verification` tables stay as generated.

**`organization`**
| Column | Type | Notes |
|---|---|---|
| `id` | text PK (`crypto.randomUUID()`) | |
| `name` | text not null | Business name |
| `timezone` | text not null, default `'America/Toronto'` | Used to interpret business hours |
| `stripe_customer_id` | text, unique, nullable | Set by the billing feature later |
| `plan` | enum `plan` (`base`, `pro`), nullable | Null until billing exists |
| `created_at` / `updated_at` | timestamptz | |

**`membership`**
| Column | Type | Notes |
|---|---|---|
| `id` | text PK | |
| `user_id` | text not null, FK → `user.id` `ON DELETE CASCADE` | |
| `organization_id` | text not null, FK → `organization.id` `ON DELETE CASCADE` | |
| `role` | enum `membership_role` (`owner`, `admin`, `member`) not null | v1 only creates `owner` |
| `created_at` | timestamptz | |
- Unique `(user_id, organization_id)`. This also serves as the index for lookups by user.
- Index on `organization_id`.

**`business_hours`**
| Column | Type | Notes |
|---|---|---|
| `organization_id` | text, FK → `organization.id` `ON DELETE CASCADE` | |
| `day_of_week` | smallint (1 = Monday … 7 = Sunday, ISO) | |
| `opens_at` | time not null | |
| `closes_at` | time not null | |
- PK `(organization_id, day_of_week)`: one opening range per day. A closed day simply has no row.
- `closes_at > opens_at` is checked in the zod contract, and in the DB with a CHECK constraint.

v1 rule: **one organization per user**, enforced in the service (409 if they already have a membership). No DB constraint, so teams can come later.

Then: `pnpm db:generate` → read the SQL → **ask** → `pnpm db:migrate` (dev).

### Better Auth config (`backend/src/lib/auth.ts`)
- `emailVerification: { sendVerificationEmail, sendOnSignUp: true, autoSignInAfterVerification: true }`
- `emailAndPassword: { requireEmailVerification: true, sendResetPassword, revokeSessionsOnPasswordReset: true }`
- `user.changeEmail: { enabled: true, sendChangeEmailConfirmation }`: the confirmation goes to the **old** address first; after that, the new address gets a verification email.
- `user.deleteUser: { enabled: true, beforeDelete }`: confirmed by **re-entering the password** (no email step). `beforeDelete` deletes the organizations this user owns; memberships and hours go by cascade.
- `rateLimit: { enabled: true, customRules }` on sign-in, sign-up, password reset and verification-email resend.
- Email senders are **not awaited** (`void`), so response timing doesn't reveal whether an account exists.

### Email (console for now)
- `services/email.service.ts`: `sendEmail({ to, subject, html, text })`. For now the **console transport** prints the recipient, subject and links. Resend is in `docs/reminders/`.
- `services/auth-emails.service.ts`: the **French** templates: verify email (« Confirmez votre adresse courriel »), reset password (« Réinitialiser votre mot de passe »), confirm email change (« Confirmez le changement d'adresse courriel »).

### API routes (ours)
All are under `/api` and validated with contracts in `backend/src/contracts/`. `organization` here always means **the logged-in user's organization**, found through `membership`. An organization id never comes from the URL or the body.

| Method + path | Input | Output | Access check |
|---|---|---|---|
| `GET /api/me` (change) | none | `MeResponse` = `{ id, name, email, emailVerified, organization: { id, name, role } \| null }` | `requireAuth`; membership looked up by `currentUser(req).id` |
| `POST /api/organization` | body `CreateOrganizationInput` = `{ name (1–120), hours: { dayOfWeek 1–7, opensAt 'HH:MM', closesAt 'HH:MM' }[] (unique days, closes > opens) }` | `OrganizationResponse` = `{ id, name, timezone, plan, role, hours[] }` | `requireAuth`; **409** if the user already has a membership; creates org + `owner` membership + hours in **one transaction** |
| `GET /api/organization` | none | `OrganizationResponse` | `requireAuth` + `requireOrg` (404 `{ error }` if no membership) |
| `PATCH /api/organization` | body `UpdateOrganizationInput` = `{ name?, hours? }` (hours = full replacement) | `OrganizationResponse` | `requireAuth` + `requireOrg` + **role `owner` or `admin`** (403 otherwise); update + replace hours in one transaction |

New middleware **`requireOrg`** (`middleware/require-org.ts`): runs after `requireAuth` and loads the membership for `req.user.id`, setting `req.organization` and `req.membership`. If there isn't one it returns 404 `{ error: 'No organization' }`. Helper `currentOrg(req)`. Every future data route (leads, settings…) filters by `currentOrg(req).id`.

### Better Auth routes used (no code of ours, only config)
| Route | Used by |
|---|---|
| `POST /api/auth/sign-up/email`, `/sign-in/email`, `/sign-out` | `/auth`, header |
| `GET /api/auth/verify-email`, `POST /api/auth/send-verification-email` | email link, « Renvoyer le courriel » |
| `POST /api/auth/request-password-reset`, `GET /api/auth/reset-password/:token`, `POST /api/auth/reset-password` | forgot / reset password |
| `POST /api/auth/update-user` | change name |
| `POST /api/auth/change-email` | change email |
| `POST /api/auth/change-password` | change password (with `revokeOtherSessions: true`) |
| `POST /api/auth/delete-user` | delete account (`{ password }`) |

---

## Frontend

### Routes
| Route | New / change | What it does | Calls |
|---|---|---|---|
| `routes/auth.tsx` | change | After sign-up → `/verify-email?email=…`. Log-in with `EMAIL_NOT_VERIFIED` → message + resend. « Mot de passe oublié ? » link. Already logged in → `/` | `authClient.signUp/signIn`, `authClient.sendVerificationEmail` |
| `routes/verify-email.tsx` | **new** | « Vérifiez vos courriels » + resend button (with cooldown) | `authClient.sendVerificationEmail` |
| `routes/forgot-password.tsx` | **new** | Email → same success message either way | `authClient.requestPasswordReset` |
| `routes/reset-password.tsx` | **new** | `?token=` → new password + confirm; `?error=INVALID_TOKEN` → message + link to retry | `authClient.resetPassword` |
| `routes/_authed.tsx` | **new** layout | `beforeLoad`: `ensureQueryData(['me'])`. 401 → `/auth`. No organization → `/onboarding` (except on `/onboarding` itself) | `getMe` |
| `routes/_authed/onboarding.tsx` | **new** | Step 2 of sign-up: business name + hours. Already has an org → `/` | `createOrganization` |
| `routes/_authed/index.tsx` | move of `routes/index.tsx` | Dashboard placeholder: « Bonjour {name} », org name, links | `getMe` |
| `routes/_authed/settings.tsx` | **new** | Sections: **Mon compte** (name, email, password) · **Mon entreprise** (name, hours) · **Zone dangereuse** (delete account) | `getOrganization`, `updateOrganization`, `authClient.updateUser/changeEmail/changePassword/deleteUser` |

### Components (small, one form each)
- `components/auth/`: `verify-email-notice.tsx`, `forgot-password-form.tsx`, `reset-password-form.tsx`
- `components/organization/`: `organization-form.tsx` (shared by onboarding and settings), `business-hours-input.tsx` (7 rows: day, « Fermé » toggle, opens/closes)
- `components/account/`: `name-form.tsx`, `change-email-form.tsx`, `change-password-form.tsx`, `delete-account-dialog.tsx` (shadcn `dialog`, password re-entry, warning text)
- shadcn via CLI: `dialog`, `switch` (Fermé toggle), `sonner` (« Enregistré » toasts)

### Forms (TanStack Form + shadcn/ui)
- Install `@tanstack/react-form` and `zod` in the frontend. TanStack Form accepts zod schemas directly as validators (Standard Schema), so no resolver package is needed. Add shadcn's `field` components with the CLI (the ones shadcn documents for TanStack Form), plus `dialog`, `switch`, `sonner`.
- **Every** form uses `useForm` from `@tanstack/react-form` with `validators: { onSubmit: schema }` (and `onBlur` per field where it helps), and renders with `form.Field` + shadcn `Field` / `FieldLabel` / `FieldError` / `FieldDescription` (labels and errors wired up for accessibility). Submit buttons use `form.Subscribe` for the pending state. No more hand-rolled `useState` forms.
- **The existing `/auth` form (`components/auth/auth-form.tsx`) is converted too**, so all forms are consistent.
- Client schemas live in `frontend/src/lib/forms/` (`auth.ts`, `organization.ts`, `account.ts`). The frontend can't import zod schemas from `backend/` (types only), so each client schema is type-checked against the contract type, e.g. `satisfies z.ZodType<CreateOrganizationInput>`. If the contract changes, typecheck fails instead of the two drifting apart. Client validation is only for UX; the backend stays the real validation.
- Field error messages are French and come from `lib/i18n/fr.ts`. Server errors (`ApiError` / Better Auth codes) show as a form-level error, or on the matching field when the code identifies one (e.g. `USER_ALREADY_EXISTS` → email field), set from `onSubmit`.

### `lib/` changes
- `lib/api.ts`: `request<T>(path, { method, body })` (JSON + `Content-Type` only with a body); `getMe` (new shape), `createOrganization`, `getOrganization`, `updateOrganization`, typed with `import type` from `backend/src/contracts/{me,organization}`.
- `lib/i18n/fr.ts`: all new text, plus the French day names.
- `lib/auth-errors.ts`: + `EMAIL_NOT_VERIFIED`, `INVALID_TOKEN`, `INVALID_PASSWORD`, `TOKEN_EXPIRED`, …

---

## Files to create / change

### Backend
- **Change:** `src/db/schema.ts`, `src/lib/auth.ts`, `src/lib/env.ts` (+ `EMAIL_FROM`), `.env.example`, `src/contracts/me.ts`, `src/controllers/me.controller.ts`, `src/routes/index.ts`, `src/routes/auth.test.ts`
- **Create:** `src/contracts/organization.ts`, `src/middleware/require-org.ts`, `src/routes/organization.routes.ts`, `src/controllers/organization.controller.ts`, `src/services/organization.service.ts`, `src/services/me.service.ts`, `src/services/email.service.ts`, `src/services/auth-emails.service.ts`, `src/lib/time.ts` (`HH:MM` helpers)
- **Generated:** `drizzle/0001_*.sql`
- **Tests:** `src/routes/organization.test.ts`, `src/middleware/require-org.test.ts`, `src/services/auth-emails.test.ts`, `src/lib/time.test.ts`

### Frontend
- **Change:** `src/routes/auth.tsx`, `src/components/auth/auth-form.tsx`, `src/lib/api.ts` (+ test), `src/lib/i18n/fr.ts`, `src/lib/auth-errors.ts` (+ test)
- **Move:** `src/routes/index.tsx` → `src/routes/_authed/index.tsx`
- **Create:** the routes and components listed above, `src/lib/business-hours.ts` (form ↔ contract conversion) + test

---

## Checklist
Branch `feat/onboarding-account`, small commits.

**Backend**
1. [ ] Schema: `organization`, `membership`, `business_hours` → `db:generate` → read SQL → **ask** → `db:migrate`.
2. [ ] `contracts/organization.ts` + `lib/time.ts` (+ tests).
3. [ ] `services/organization.service.ts` (create in a transaction, get by user, update + replace hours in a transaction).
4. [ ] `middleware/require-org.ts` (+ tests).
5. [ ] Organization controller + routes + mount; `GET /api/me` returns `emailVerified` + organization.
6. [ ] Email: `email.service.ts` (console) + `auth-emails.service.ts` (French templates) (+ tests).
7. [ ] `lib/auth.ts`: verification, reset, change email, delete user (`beforeDelete` removes owned orgs), rate limits.
8. [ ] `pnpm typecheck && pnpm lint && pnpm test` → commit.

**Frontend**
9. [ ] `api.ts` (method/body, new functions) + tests; i18n strings; auth error codes.
9b. [ ] Install TanStack Form + zod; add the shadcn field, dialog, switch and sonner components; client schemas in `lib/forms/` (+ tests); convert the existing `auth-form.tsx` to TanStack Form.
10. [ ] `/auth` changes, `/verify-email`, `/forgot-password`, `/reset-password`.
11. [ ] `_authed` layout guard (auth + onboarding redirect); move the home page.
12. [ ] `/onboarding` with `organization-form` + `business-hours-input`.
13. [ ] `/settings`: account forms, business form, delete-account dialog.
14. [ ] `pnpm typecheck && pnpm lint && pnpm test` → commit.
15. [ ] Manual run with `pnpm dev`: sign up → console link → verify → onboarding → dashboard → change name / email (two console links) / password → sign out → forgot password → reset → delete account → org data gone.
16. [ ] Update `docs/reminders/README.md` with anything skipped.

## Tests
**Backend** (supertest against `app`; Better Auth session mocked; services mocked where they hit the DB)
- `POST /api/organization`: 401 without a session; 400 on empty name, duplicate day or `closesAt <= opensAt`; 409 if a membership already exists; creates with role `owner` for the **session user's id**; `userId` / `organizationId` sent in the body are ignored.
- `GET /api/organization`: 401; 404 with no membership; returns only the session user's org.
- `PATCH /api/organization`: 403 for role `member`; hours replaced.
- `requireOrg`: sets `req.organization`/`req.membership` from the session user only.
- `GET /api/me`: `organization: null` before onboarding, filled after.
- Auth emails: French subject/body containing the link, sent to the right address; the change-email confirmation goes to the **old** address.
- `beforeDelete`: deletes owned organizations (service called with the deleted user's id).

**Frontend**
- `api.ts`: new functions (method, URL, JSON body, credentials, `ApiError`).
- `business-hours.ts`: form state ↔ contract (closed days dropped, times kept as `HH:MM`).
- `auth-errors.ts`: new codes in French.
- `lib/forms/*`: client schemas accept valid input and give French messages for invalid input (empty name, bad email, short password, password confirmation mismatch, `closesAt <= opensAt`).

## Open questions
**All answered on 2026-12-20:** own tables · one range per day · password-only delete · block log-in until verified · TanStack Form + shadcn. The original questions are kept below for the record.


1. **Our own tables, or Better Auth's organization plugin?** The plugin already provides `organization` + `member` (roles owner/admin/member) + `invitation`, with active-organization tracking in the session. You'd add `stripeCustomerId`/`plan` as extra fields, and you'd get team invitations "for free" later. Downsides: its table is named `member` (not `membership`), it adds a `slug` and an invitations table you don't need in v1, and more of the logic lives inside Better Auth. **My recommendation:** our own three tables for v1. They're simpler, match your structure exactly, and the teams feature can switch to the plugin later.
2. **Business hours:** is one opening range per day enough, or do you need split hours (e.g. 8–12 and 13–17)?
3. **Delete account confirmation:** re-enter the password (as planned), or also confirm by email?
4. **Unverified email:** block log-in until verified (as planned, `requireEmailVerification: true`), or let them in with a banner?
