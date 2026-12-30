# Reminders: things we skipped on purpose and must come back to

Add an item **every time** something is skipped, stubbed or postponed. Tick it and note the commit/PR when done. Newest at the top of each section.

Format: **What was skipped** · where it lives in the code · what "done" means · when to do it.

## Must do before launch

- [ ] **Twilio and AI work runs in-process, not in a job queue.**
  - Where: `backend/src/lib/background.ts` (first SMS, AI turns) the quiet-lead sweep `startQuietLeadSweep()` in `backend/src/services/lead-summary.service.ts` the first SMS sweep `startFirstSmsSweep()` in `backend/src/services/first-sms.service.ts` and the end-of-day reminder `startDailyReminderSweep()` in `backend/src/services/daily-reminder.service.ts` (`setInterval`).
  - Risk: a server restart mid-turn loses that reply. With several server instances, every instance runs the sweep (the summary is still sent once thanks to `summary_sent_at`, but work is duplicated).
  - Done when: a durable queue (e.g. pg-boss on Neon, or the host's queue) runs these jobs with retries, and the sweep runs once per cluster.
  - When: before the first real user.

- [ ] **Buying a Twilio number is dev only.**
  - Where: `provisionPhoneNumber` in `backend/src/services/phone-number.service.ts` returns 403 when `NODE_ENV=production`.
  - Done when: only accounts with an active trial or subscription can buy a number (billing feature), and the number is released when the subscription ends.
  - When: billing feature.

- [ ] **No 12-month retention job for leads, SMS and voicemails.**
  - Where: tables `lead`, `lead_message`, and Twilio recordings (`lead.voicemail_recording_sid`).
  - Done when: a daily job deletes leads older than 12 months (PRD), their messages (cascade) and their Twilio recordings, and the handyman can delete a lead sooner (dashboard).
  - Also: Twilio keeps its own message logs; set Twilio's message/recording retention to match.
  - When: before launch.

- [ ] **No usage counting or 120% pause.**
  - Every missed call / text-in creates a lead with no limit.
  - Done when: leads are counted per billing period (only `lead.source = 'phone'`, not the ones he adds himself), the 80 / 100 / 120% emails and banners exist, and at 120% the caller gets the single fixed SMS with no AI (see `docs/PRD.md` → Usage limits).
  - When: billing feature.

- [ ] **Law 25: Anthropic and Twilio process caller data outside Quebec.**
  - Callers' SMS go to Anthropic (Claude, US) and Twilio (US) stores SMS and voicemail recordings.
  - Done when: both are listed in the privacy policy with a transfer assessment, and Anthropic's data retention / zero-retention options are reviewed.
  - When: with the legal review.

- [ ] **Twilio opt-out replies are in English.**
  - We handle ARRÊT/STOP ourselves (`backend/src/lib/opt-out.ts`) and send a French confirmation, but Twilio's built-in STOP handling also replies in English for English keywords.
  - Done when: Twilio Advanced Opt-Out is set up on the account (or a Messaging Service) with French keywords and replies, and START/RECOMMENCER opt-back-in is decided.
  - When: before launch.

- [ ] **Call-forwarding codes not checked with each carrier.**
  - Where: `forwardingCodes()` in `frontend/src/lib/phone.ts` shows the standard GSM codes (`**004*` all-in-one, `**61*`, `**67*`, `**62*`, `##004#`).
  - Known issue (seen in testing, 2026-12-20): a **declined** call goes straight to the carrier's own voicemail, even with busy forwarding set ("successful"). Letting it ring, or silencing it with a volume button, works. The page now tells the user to silence instead of decline.
  - Done when: tested on Bell, Vidéotron, Rogers, Telus, Fizz (and their sub-brands), including what a declined call does, with per-carrier instructions where they differ. The "separate business number" option (see Later) avoids the problem completely.
  - When: before launch.

- [ ] **Emails go to the console, not to real inboxes.**
  - Where: `backend/src/services/email.service.ts` (console transport), once the onboarding/account plan is built.
  - Done when: Resend is wired in (`RESEND_API_KEY`, `EMAIL_FROM`), the sending domain is verified (SPF/DKIM DNS records), and the French emails are tested in real inboxes (Gmail, Outlook, Videotron/Bell webmail).
  - Also: Resend is US-hosted, so list it in the privacy policy (Law 25 transfer outside Quebec).
  - When: before the first real user.

- [x] **Handyman's cell phone is not collected or verified yet.** Done on `feat/twilio-sms-intake`: « Mon numéro » page, 6-digit SMS code, summaries only to a verified cell.

- [ ] **Deleting an account doesn't cancel Stripe yet.**
  - Where: `beforeDelete` in `backend/src/lib/auth.ts` (deletes owned organizations).
  - Done when: deleting an account cancels the Stripe subscription (and deletes or archives the Stripe customer).
  - Already done (`feat/twilio-sms-intake`): the Twilio number is released and voicemail recordings are deleted.
  - When: with the billing feature.

- [ ] **`organization.plan` and `organization.stripe_customer_id` are empty.**
  - Done when: Stripe Checkout + webhooks set them, with a 7-day trial and the 80 / 100 / 120% usage limits (see `docs/PRD.md`).
  - When: billing feature.

- [ ] **Rate limits are kept in memory.**
  - Where: Better Auth `rateLimit` in `backend/src/lib/auth.ts`, and `createRateLimit` in `backend/src/lib/rate-limit.ts` (AI lead drafts).
  - Done when: in production, rate limits use the database or Redis, so they work with more than one server instance and survive restarts.
  - Also: Better Auth limits per client IP. Behind a proxy/load balancer, configure `advanced.ipAddress` (trusted `x-forwarded-for`) or every user shares one limit.
  - When: before deploying.

- [ ] **Production cookies and domains.**
  - Dev uses `localhost:3000` → `localhost:3001`, which counts as the same site.
  - Done when: production frontend and API run on the same parent domain (e.g. `app.` + `api.`), `BETTER_AUTH_URL`, `FRONTEND_URL` and `trustedOrigins` are set for production, and cookies are `Secure`.
  - When: before deploying.

- [ ] **Legal review (Quebec).** Privacy policy and terms in French (Law 25, Bill 96), CASL opt-out (ARRÊT/STOP), the 911 warning text. See the open questions in `docs/PRD.md`.

- [ ] **Voicemail transcription (Twilio with Google's engine) processes callers' voices outside Quebec.**
  - Where: `voicemailTwiml` in `backend/src/services/voice.service.ts`.
  - Done when: it is in the privacy policy and the Law 25 transfer assessment, Twilio's AI terms are reviewed, its quality is checked on real Quebec calls, and its price is confirmed (Twilio lists real-time transcription at $0.027 per minute).
  - When: before launch.

- [ ] **Dictation in the app may send his voice to Google or Apple.**
  - Where: `frontend/src/hooks/use-dictation.ts` uses the browser's own speech recognition. The app never receives the audio, but the browser may send it to its maker. What he says about a customer is then read by Claude.
  - Done when: it is in the privacy policy, and it was tried on a real iPhone and Android (needs HTTPS).
  - When: before launch.

- [ ] **Callers are not told that AI analyses their voicemail.**
  - Where: `defaultVoicemailGreeting` in `backend/src/lib/i18n/sms.fr.ts`, and any greeting the user types or records. The recording notice was removed on 2026-12-29.
  - Done when: a Quebec lawyer says whether Law 25 requires telling callers (in the greeting, the first text or the privacy policy), and it is done.
  - When: before the first real customer.

- [x] **No automated tests for the call flow's database steps.** Done on `feat/ring-first-call-flow`: `backend/src/services/call-flow.test.ts` (in-memory Postgres) covers who texts the caller and when, one first SMS per lead, the 911 warning after a voicemail, and the 5-minute safety net.

- [ ] **Twilio webhook URLs are only updated automatically in dev.**
  - Where: `syncNumberWebhooks()` in `backend/src/services/phone-number.service.ts`, called from `backend/src/index.ts` when `NODE_ENV` is not `production` (the ngrok URL changes at each start).
  - Done when: production runs it once per deploy when `PUBLIC_API_URL` or a webhook changes (a script or a deploy step), not at every start of every instance.
  - When: before deploying.

## Later (after launch is fine)

- [ ] **Automatic lead for each call he answers (second line).** Today the app never sees a call answered on his private number. Idea: his private number forwards *all* calls to Twilio, and Twilio rings a second line (eSIM) on the same phone, so customers keep calling the same number.
  - First: test it on the owner's phone and carrier (unconditional forwarding, caller ID shown, no voicemail on the second line).
  - Done when: an answered call creates a lead with the customer's number, date and time, and a text asks him for the details. No recording.
  - Risks: personal calls go through Twilio too, and calls are missed if the app is down. The code that rang his cell was removed: see commit `2875bf7`.

- [ ] **Let the user decide which channels to track.** Today leads only come from missed calls (phone + SMS). Done when, in his settings, he turns on the channels he wants, each creating leads in the same dashboard:
  - **Phone with SMS** (today's flow).
  - **Custom chatbot on his website**: a small script he pastes on his site; the same AI intake collects the job details in the chat.
  - **Email**: a forwarding address (or inbox connection) whose messages become leads.
  - Each lead records its channel (e.g. `lead.source: 'phone' | 'chat' | 'email'`). Search by email then makes sense (the plan `docs/plans/leads-dashboard.md` left it out because leads have no email).

- [ ] **Let the user choose how his business number works.** Today there is one setup: he keeps his current cell number, and his carrier forwards missed calls to the Twilio number (`frontend/src/routes/_authed/phone.tsx`, forwarding codes). Done when, during setup, he picks one of:
  - **Keep my current number** (today's flow): customers keep calling his cell; unanswered calls are forwarded to Twilio.
  - **Separate business number**: customers call the Twilio number directly, which keeps work apart from his personal cell. Needs: Twilio forwards incoming calls to his cell first (`<Dial>` with a timeout), and only unanswered calls go to the voicemail + SMS flow. This was built then removed: see commit `2875bf7`. Show the number as « votre numéro d'affaires » so he can put it on his truck, cards and website. Optionally use it as caller ID when he calls customers back.
  - Later option: port his existing business number to Twilio.
  - Store the choice on the organization (e.g. `call_mode: 'forwarding' | 'business_number'`). The voice webhook branches on it.

- [x] **Voicemail greeting in the handyman's own voice.** Done on `feat/ring-first-call-flow`: the app calls his cell to record it.
- [x] **No voicemail transcription.** Done on `feat/ring-first-call-flow` with Twilio's real-time transcription. Was: The summary SMS links to the recording but doesn't include what the caller said. Done when: voicemails are transcribed in Quebec French (Twilio's built-in transcription is English-focused) and the text is shown on the lead page and in the summary.
- [ ] **Urgent alerts (rest of PRD feature 2).** Urgent leads only get "URGENT" in the summary SMS. Done when: urgent leads trigger repeated SMS + automated voice calls to the handyman until he replies "OK".

- [ ] **Account deletion is not one transaction.** `beforeDelete` (in `backend/src/lib/auth.ts`) deletes the owned organizations, then Better Auth deletes the user separately. If the second step fails, the business is gone but the user remains. Done when: both happen atomically (e.g. delete through our own service in one transaction), or a retry/cleanup job exists.
- [ ] **Teams:** `membership.role` has `admin`/`member`, but v1 only creates `owner` and allows one organization per user. Done when: invitations, a role management UI, and choosing the active organization if a user belongs to several. Consider Better Auth's organization plugin.
- [ ] **English version:** all text is in `frontend/src/lib/i18n/fr.ts` (French only). Done when: `en.ts` exists, users have a stored language preference, and emails and SMS are also translated.
- [ ] **Cleanup:** `frontend/src/lib/utils.ts` (old `cn` helper) has been unused since the shadcn components switched to the `cn` package. Delete it and the `clsx` / `tailwind-merge` dependencies if nothing uses them.
