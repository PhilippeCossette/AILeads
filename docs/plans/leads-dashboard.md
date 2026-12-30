# Plan: Leads dashboard

Status: built on `feat/leads-dashboard` (see Decisions and "Built differently from the plan").

## Goal

The handyman opens the dashboard and sees all his leads on his phone: newest first, urgent ones flagged, filtered by status (new / contacted / won / lost), with this month's lead count. On the lead page he can change the status or delete the lead (PRD feature 3).

Out of scope: the usage banners (80% / 100% / 120%). They need plan limits from Stripe and stay in the billing reminder.

## Backend

### Schema changes (`backend/src/db/schema.ts`)

- New index `lead_organization_status_created_idx` on `lead(organization_id, status, created_at)` for the filtered list.
- No new columns. One small migration (`pnpm db:generate`, then you run `pnpm db:migrate` on the dev branch).

### Contracts (`backend/src/contracts/lead.ts`)

- `leadListQuerySchema`: `{ status?: LeadStatus, q?: string (trimmed, 2–100 chars), cursor?: string, limit?: 1–50 (default 20) }`
  - `cursor` is opaque: base64url of `createdAt|id`. A bad cursor returns 400.
- `leadListItemSchema`: `{ id, callerPhone, callerName, jobDescription, address, urgent, safetyFlag, intakeStatus, status, hasVoicemail, createdAt }`. No messages, to keep the list light.
- `leadListResponseSchema`: `{ leads: LeadListItem[], nextCursor: string | null }`
- `leadSummaryResponseSchema`: `{ monthCount: number, byStatus: Record<LeadStatus, number> }`
- `updateLeadInputSchema`: `{ status: LeadStatus }`

### API routes (all under `/api/leads`)

| Method | Path | Input | Output |
|---|---|---|---|
| GET | `/` | query `leadListQuerySchema` | `LeadListResponse` |
| GET | `/summary` | none | `LeadSummaryResponse` |
| GET | `/:leadId` | already exists | `LeadResponse` |
| PATCH | `/:leadId` | params `leadIdParamsSchema`, body `updateLeadInputSchema` | `LeadResponse` |
| DELETE | `/:leadId` | params `leadIdParamsSchema` | 204 |

- `/summary` is registered before `/:leadId` (otherwise "summary" would fail the uuid check).
- **List:** ordered by `(created_at DESC, id DESC)`, keyset pagination (`WHERE (created_at, id) < cursor`). It fetches `limit + 1` rows to know if there is a next page.
- **Search (`q`):** matches if any of these is true:
  - `caller_name ILIKE %q%` (with `%`, `_` and `\` escaped)
  - if `q` has 3+ digits: `caller_phone LIKE %digits%` (so "514 555", "(514) 555-1234" and "5551234" all match)
  - Combined with the status filter. No search index: it is always within one org (a few hundred leads a month), so the org index is enough for now.
- **Summary:**
  - `monthCount` = leads created since the 1st of the current month in the org's `timezone` column (calendar month until billing exists, then the billing period).
  - `byStatus` = counts for all time.
  - One query with `count(*) filter (where …)`.
- **PATCH:** `UPDATE … WHERE id = :leadId AND organization_id = :orgId RETURNING`. 404 if no row. It also sets `updatedAt`.
- **DELETE:**
  - Loads the lead within the org (404 otherwise) and deletes its Twilio recording, if any.
  - If the Twilio delete fails, logs it and still deletes the row (the recording would be orphaned; same choice as account deletion).
  - Deleting the row also removes its messages (cascade).

### How each route checks access

- Every route: `requireAuth` + `requireOrg` (already on the router). Every query filters by `organization_id = req.org.id`; the org never comes from the client.
- A lead id from another org returns 404, never 403, so the response doesn't reveal that the id exists.
- DELETE adds `requireOrgRole('owner')`, same as the other destructive actions. Today there's one user per account, so this changes nothing in practice.
- The cursor only holds `createdAt` and `id`. The org filter is still applied, so a forged cursor can't reach other orgs.

### Services / controllers

- `lead.service.ts`: add `listLeadsForOrg`, `getLeadSummary`, `updateLeadStatus` and `deleteLead`.
  - `deleteLead` uses the existing `getVoicemailSid` and `twilioService.deleteRecording`.
- `lead.controller.ts`: add `listLeads`, `getSummary`, `updateLead` and `deleteLead`.
- Small helper to build the list item (`hasVoicemail = voicemailRecordingSid != null`), next to the existing lead mapping.

## Frontend

### Dashboard (`routes/_authed/index.tsx`)

- Keep the greeting and `SetupCard`. Remove the "comingSoon" text.
- **Month stat:** "N demandes ce mois-ci" (calls `GET /api/leads/summary`).
- **Status filter:** shadcn `Tabs` (Toutes / Nouvelles / Contactées / Gagnées / Perdues), with the count from the summary.
  - The selected tab lives in the URL search (`?status=new`) through `validateSearch`, so going back from a lead keeps the filter.
- **Search box:** shadcn `Input` above the tabs (« Rechercher un nom ou un numéro »). It is debounced 300 ms and stored in the URL search (`?q=`) next to `status`. With a search active, the empty state says « Aucun résultat pour « … ». ». The tab counts stay all-time (they don't follow the search).
- **List:** `useInfiniteQuery` on `GET /api/leads?status=&q=&cursor=`.
  - Each item is a `LeadCard` linking to `/leads/$leadId`, showing:
    - name, or the formatted phone if there's no name
    - job description (2 lines max)
    - area
    - relative date ("il y a 2 h"), using `Intl.RelativeTimeFormat('fr-CA')`
    - badges: Urgent, 911, En cours, Message vocal, and the status
  - A « Charger plus » button when `nextCursor` exists.
- **States:**
  - loading: skeleton or text
  - error: `FormAlert` with a retry button
  - empty: different text with no leads at all ("Aucune demande pour l'instant. Quand un appel est manqué, elle apparaîtra ici.") vs. an empty filter ("Aucune demande dans cette catégorie.")
- **Refresh:** `refetchInterval: 30_000` while the tab is visible (Query's default `refetchIntervalInBackground: false`), plus refetch on window focus. Simple; no websockets.

### Lead page (`routes/_authed/leads.$leadId.tsx`)

- **Status selector:** shadcn `Select` with the 4 statuses. It calls `PATCH /api/leads/:id`, then updates `leadQuery` and invalidates the list and summary. Toast « Statut mis à jour ».
- **Delete button:** a confirm `Dialog` (same pattern as `delete-account-dialog.tsx`). It calls `DELETE /api/leads/:id`, removes the lead from the cache, invalidates the list and summary, navigates to `/` and shows the toast « Demande supprimée ».
- The « Retour » link keeps the dashboard's `status` search if it came from there.

### API / queries

- `lib/api.ts`: `listLeads({ status, cursor })`, `getLeadSummary()`, `updateLeadStatus(id, status)`, `deleteLead(id)`.
- `lib/queries.ts`:
  - `leadsInfiniteQuery(status)` (key `['leads', 'list', status]`)
  - `leadSummaryQuery` (key `['leads', 'summary']`)
  - `leadQuery` key moved under `['leads', id]` so one `invalidateQueries({ queryKey: ['leads'] })` refreshes everything.
- `lib/i18n/fr.ts`: new `leads` section with the dashboard texts, status labels (`Nouvelle`, `Contactée`, `Gagnée`, `Perdue`), empty states, « Charger plus », and the delete dialog texts.
- `lib/date.ts`: `formatRelativeTime(date, now)`. A pure function, so it can be tested.

## Files to create / change

### Backend
- Change:
  - `src/db/schema.ts` (index)
  - `src/contracts/lead.ts`
  - `src/services/lead.service.ts`
  - `src/controllers/lead.controller.ts`
  - `src/routes/lead.routes.ts`
  - `src/routes/lead.test.ts`
- Create:
  - `drizzle/0003_*.sql` (generated)
  - `src/services/lead-cursor.ts` (encode/decode, pure) + `lead-cursor.test.ts`
  - `src/services/lead-search.ts` (turns `q` into a name pattern and digits, pure) + `lead-search.test.ts`

### Frontend
- Change:
  - `src/routes/_authed/index.tsx`
  - `src/routes/_authed/leads.$leadId.tsx`
  - `src/lib/api.ts`, `src/lib/api.test.ts`
  - `src/lib/queries.ts`
  - `src/lib/i18n/fr.ts`
- Create:
  - `src/components/leads/lead-card.tsx`
  - `src/components/leads/lead-list.tsx` (infinite list + states)
  - `src/components/leads/status-filter.tsx`
  - `src/components/leads/lead-status-select.tsx`
  - `src/components/leads/delete-lead-dialog.tsx`
  - `src/components/leads/lead-badges.tsx` (shared by the card and the lead page; the lead page's inline badges move here)
  - `src/lib/date.ts` + `date.test.ts`
  - `src/components/leads/lead-search.tsx`
  - `src/hooks/use-debounced-value.ts`
  - shadcn `skeleton` (`pnpm dlx shadcn@latest add skeleton`, no new npm dependency)

## Checklist

### Backend
1. [ ] Branch `feat/leads-dashboard`.
2. [ ] Add the index to the schema, run `pnpm db:generate` and review the SQL. You run `pnpm db:migrate` (dev).
3. [ ] Contracts: list query/item/response, summary, update input.
4. [ ] `lead-cursor.ts` and `lead-search.ts` + tests.
5. [ ] Service: `listLeadsForOrg`, `getLeadSummary`, `updateLeadStatus`, `deleteLead`.
6. [ ] Controllers + routes (`/summary` before `/:leadId`, DELETE owner only).
7. [ ] Route tests. Typecheck, lint and test the backend. Commit.

### Frontend
8. [ ] `api.ts` functions + tests; `queries.ts` keys.
9. [ ] i18n texts; `date.ts` + tests.
10. [ ] `lead-badges`, `lead-card`, `status-filter`, `lead-search`, `lead-list`.
11. [ ] Dashboard page: summary, filter and search in the URL, list, states, polling.
12. [ ] Lead page: status select, delete dialog, back link keeps the filter.
13. [ ] Full `pnpm typecheck && pnpm lint && pnpm test`, then build the frontend. Commit.
14. [ ] Manual test with your real leads (filter, load more, change status, delete), then code review.

## Tests to add

### Backend
- `lead-cursor.test.ts`: round trip; garbage, wrong shape and a bad date are rejected.
- `lead-search.test.ts`: escapes `%` / `_` / `\`; keeps only digits; under 3 digits means no phone match.
- `routes/lead.test.ts`, the parts that don't need the DB (same limit as the existing tests):
  - every new route returns 401 without a session
  - GET `/` returns 400 for a bad `status`, `limit` 0 or 51, a bad cursor, or a `q` of 1 or 101 chars
  - PATCH returns 400 for a bad status, a non-uuid id or an empty body
  - DELETE returns 400 for a non-uuid id
  - `/summary` is not caught by `/:leadId` (it doesn't return 400 "invalid uuid")
- Not unit-tested (needs a DB; same as before): org isolation, pagination order, month counts in the timezone. I check these by hand against the dev DB and list them in the "Built differently" section if anything changes.

### Frontend
- `api.test.ts`: `listLeads` builds the query string (omits empty params, encodes the cursor); PATCH sends the JSON body; DELETE handles 204.
- `date.test.ts`: just now / minutes / hours / days / an older date shows the full date.

## Decisions (from review)

1. Monthly count: calendar month in the org's timezone for now; switch to the billing period with Stripe.
2. Delete is permanent (row, messages and Twilio recording).
3. In-progress conversations show in the list with an « En cours » badge.
4. « Contactée » stays manual (no auto-change when tapping « Appeler »).
5. Search by name and phone. No email search for now: leads have no email (reminder: "Let the user decide which channels to track").
6. The list refreshes every 30 s while the page is visible.

## Built differently from the plan

- **Twilio failure on delete:** the plan said "log and still delete the row". Built the other way: the recording is deleted at Twilio first, and a failure stops the delete (500, the user can retry), so no recording is left behind. A recording already gone at Twilio (404) does not block it. Account deletion works the same way.
- **Cursor checks:** the route validates the cursor's length, then the controller decodes it (400 if invalid). `lead-cursor.ts` and `lead-search.ts` are in `backend/src/lib/` (pure helpers), not `services/`.
- **Cursor precision:** the cursor holds Postgres' `created_at` as text with microseconds. A JS `Date` would cut it to milliseconds and repeat the last row of a page on the next one.
- **No skeleton component:** loading shows « Chargement… » like the other pages; the list keeps the previous cards while a new filter or search loads. `pnpm dlx shadcn add skeleton` was not needed.
- **Back link:** uses the browser's back when the lead was opened from the app (keeps filter, search and scroll), and a plain link to `/` when opened from the SMS.
- **Status counts and polling:** only the dashboard polls (list + counts every 30 s while visible); the lead page doesn't.
- Added `frontend/src/lib/leads.ts` (status list, URL search parsing) + tests.
- Checked by hand on the dev DB (counts only printed): paging 2 at a time returns every lead once, in order; search finds a lead by the last 4 digits, by "(xxx) xxx-xxxx" and by an upper-case name prefix; the monthly count works.
