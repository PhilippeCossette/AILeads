# Reminders: things we skipped on purpose and must come back to

Add an item **every time** something is skipped, stubbed or postponed. Tick it and note the commit/PR when done. Newest at the top of each section.

Format: **What was skipped** · where it lives in the code · what "done" means · when to do it.

## Must do before launch

- [ ] **Emails go to the console, not to real inboxes.**
  - Where: `backend/src/services/email.service.ts` (console transport), once the onboarding/account plan is built.
  - Done when: Resend is wired in (`RESEND_API_KEY`, `EMAIL_FROM`), the sending domain is verified (SPF/DKIM DNS records), and the French emails are tested in real inboxes (Gmail, Outlook, Videotron/Bell webmail).
  - Also: Resend is US-hosted, so list it in the privacy policy (Law 25 transfer outside Quebec).
  - When: before the first real user.

- [ ] **Handyman's cell phone is not collected or verified yet.**
  - Lead alerts (SMS + calls) need it. Phone + SMS-code verification was postponed to the Twilio work.
  - Done when: onboarding/settings ask for the cell phone, it's verified by an SMS code through Twilio, and alerts go only to verified numbers.
  - When: with the missed-call / Twilio feature.

- [ ] **Deleting an account doesn't cancel Stripe yet.**
  - Where: `beforeDelete` in `backend/src/lib/auth.ts` (deletes owned organizations).
  - Done when: deleting an account cancels the Stripe subscription (and deletes or archives the Stripe customer), and releases the Twilio number.
  - When: with the billing feature.

- [ ] **`organization.plan` and `organization.stripe_customer_id` are empty.**
  - Done when: Stripe Checkout + webhooks set them, with a 7-day trial and the 80 / 100 / 120% usage limits (see `docs/PRD.md`).
  - When: billing feature.

- [ ] **Rate limits are kept in memory.**
  - Where: Better Auth `rateLimit` in `backend/src/lib/auth.ts`.
  - Done when: in production, rate limits use the database or Redis, so they work with more than one server instance and survive restarts.
  - Also: Better Auth limits per client IP. Behind a proxy/load balancer, configure `advanced.ipAddress` (trusted `x-forwarded-for`) or every user shares one limit.
  - When: before deploying.

- [ ] **Production cookies and domains.**
  - Dev uses `localhost:3000` → `localhost:3001`, which counts as the same site.
  - Done when: production frontend and API run on the same parent domain (e.g. `app.` + `api.`), `BETTER_AUTH_URL`, `FRONTEND_URL` and `trustedOrigins` are set for production, and cookies are `Secure`.
  - When: before deploying.

- [ ] **Legal review (Quebec).** Privacy policy and terms in French (Law 25, Bill 96), CASL opt-out (ARRÊT/STOP), the 911 warning text. See the open questions in `docs/PRD.md`.

## Later (after launch is fine)

- [ ] **Account deletion is not one transaction.** `beforeDelete` (in `backend/src/lib/auth.ts`) deletes the owned organizations, then Better Auth deletes the user separately. If the second step fails, the business is gone but the user remains. Done when: both happen atomically (e.g. delete through our own service in one transaction), or a retry/cleanup job exists.
- [ ] **Teams:** `membership.role` has `admin`/`member`, but v1 only creates `owner` and allows one organization per user. Done when: invitations, a role management UI, and choosing the active organization if a user belongs to several. Consider Better Auth's organization plugin.
- [ ] **English version:** all text is in `frontend/src/lib/i18n/fr.ts` (French only). Done when: `en.ts` exists, users have a stored language preference, and emails and SMS are also translated.
- [ ] **Cleanup:** `frontend/src/lib/utils.ts` (old `cn` helper) has been unused since the shadcn components switched to the `cn` package. Delete it and the `clsx` / `tailwind-merge` dependencies if nothing uses them.
