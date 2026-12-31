# Plan: a smarter, safer assistant that knows the business

## Goal

The assistant knows the business it answers for, through a structured profile the owner fills or pre-fills with AI and then checks. It reads dates, urgency and the job much better, refuses what it shouldn't answer, and sounds like a person. Voicemail transcripts become more reliable.

## Decisions so far

- **Never turn a caller away.** Every lead is collected and sent to the owner. A lead that doesn't fit is only flagged. Filters come later.
- **Prices:** the assistant may give only a price the owner entered. When he isn't sure, he enters a range (« entre 150 $ et 250 $ »), and the assistant gives that range, always as an estimate. Nothing is ever invented.
- **The AI suggests and the owner checks.** Anything the AI fills in (website pre-fill, suggestions) is a draft, marked « Suggestion IA ». The assistant only uses what the owner saved.
- **Business info gets its own page**, « Mon entreprise », in the sidebar.
- **Dates are always absolute.** The assistant works in the owner's time zone and never stores « demain » or « hier ». It stores a real date, and code writes the label (« jeudi 1 janvier, après 17 h »).

## Phases (one PR each)

1. **Profile and dates:** time zone setting, the « Mon entreprise » page (services and prices, cities, FAQ, hours), structured callback dates, urgency levels. The assistant uses all of it.
2. **Smarter and safer conversation:** question handling (answer, or say it can't), code checks on every reply, a more human style, a « Tester mon assistant » chat, and an evaluation set.
3. **Better voicemail transcripts:** hints built from the profile, then a cleanup pass by Claude. The raw transcript is kept.
4. **AI pre-fill from the website.**

---

## Phase 1: profile and dates

> **As built (differs from the design below):**
> - Single fields (trade, website, description, time zone, service cities, emergencies) go through `PATCH /api/organization`.
> - Lists have their own routes: `GET/PUT /api/business/services` (rows keep their id, so leads stay linked; a row left out is deleted) and `GET/PUT /api/business/faqs` (replaced as a whole). PUT needs owner/admin. There is no `/api/business-profile`.
> - Contracts: `contracts/business.ts`, `contracts/place.ts`; the time-zone list is in `contracts/organization.ts` (no `lib/timezones.ts`), with French labels in `fr.ts`.
> - Frontend files: `lib/forms/business.ts`, `components/business/*`, `routes/_authed/business.tsx`. The lead form asks a date plus a time of day (or a note when there is no date) instead of free text.

### Schema (`backend/src/db/schema.ts`)

`organization`, new columns (`timezone` already exists):

| Column               | Type                      | Notes                                                                               |
| -------------------- | ------------------------- | ----------------------------------------------------------------------------------- |
| `website`            | `text` null               | https URL                                                                           |
| `trade`              | `text` null               | « Plombier », « Homme à tout faire »…, max 60                                       |
| `description`        | `text` null               | One or two sentences about the business, max 300                                    |
| `serviceCities`      | `text[]` default `{}`     | Official municipalities, checked with `isQuebecCity`, max 40. Empty = all of Quebec |
| `acceptsEmergencies` | `boolean` default `false` | Lets the assistant say « il traite les urgences » or not                            |

New table `business_service` (one row per service, offered or not):

| Column                                            | Type                                            | Notes                                                |
| ------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------- |
| `id`, `organizationId` (FK, cascade), `sortOrder` |                                                 | index on (`organizationId`, `sortOrder`)             |
| `name`                                            | `text`                                          | max 80, e.g. « Remplacement de chauffe-eau »         |
| `offered`                                         | `boolean`                                       | `false` = « ne fait pas »                            |
| `priceMin`, `priceMax`                            | `integer` null (dollars)                        | both or neither, `min <= max`. Equal = a fixed price |
| `priceUnit`                                       | enum `price_unit` (`job`, `hour`, `visit`) null |                                                      |
| `note`                                            | `text` null                                     | max 200, e.g. « matériel en plus »                   |

New table `business_faq`: `id`, `organizationId` (FK, cascade), `sortOrder`, `question` (max 150), `answer` (max 400). Index on (`organizationId`, `sortOrder`).

`lead`, new columns:

| Column                          | Type                                                                      | Notes                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `urgency`                       | enum `lead_urgency` (`emergency`, `today`, `this_week`, `flexible`), null | `urgent` stays and is set from it (`emergency` or `today`), so the alerts don't change |
| `serviceId`                     | FK `business_service`, `set null` on delete                               | The service the job matches                                                            |
| `fitIssue`                      | enum `lead_fit_issue` (`outside_area`, `service_not_offered`), null       |                                                                                        |
| `callbackFrom`, `callbackUntil` | `timestamptz` null                                                        | The time window the caller gave, converted from the owner's time zone                  |

`callbackTime` (text) stays. Code now writes it from the dates, or from a short note like « n'importe quand » when there's no date. Old leads keep their text.

Migration `0008`: generate, read the SQL, then migrate **dev** after you approve.

### Contracts

- New `contracts/business-profile.ts`:
  - `BusinessProfile` contains: `website`, `trade`, `description`, `timezone`, `serviceCities`, `acceptsEmergencies`, `services[]`, `faqs[]`.
  - `PutBusinessProfileInput` has the same fields, with these checks: `timezone` must be in `CANADIAN_TIMEZONES`, cities must pass `isQuebecCity`, prices must be a valid pair, plus the length limits. Empty strings become null.
- New `contracts/place.ts`: `CitySearchQuery { q }` → `{ cities: string[] }` (at most 10).
- `contracts/lead.ts` adds `urgency`, `serviceId` + `serviceName`, `fitIssue`, `callbackFrom`, `callbackUntil` to lead responses. The lead update input accepts them too.
- Business name and hours stay in `contracts/organization.ts`, unchanged.

### Routes

| Method + path                   | Input                                                                 | Output            | Access                                                                                                                                                                       |
| ------------------------------- | --------------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/business-profile`     | –                                                                     | `BusinessProfile` | `requireAuth`, `requireOrg`: own org only                                                                                                                                    |
| `PUT /api/business-profile`     | `PutBusinessProfileInput`                                             | `BusinessProfile` | `requireAuth`, `requireOrg`, `requireOrgRole('owner','admin')`. Services and FAQs are replaced in **one transaction**, and every row gets the user's org id from the session |
| `GET /api/places/cities?q=`     | `CitySearchQuery`                                                     | `{ cities }`      | `requireAuth`. Reads the static city list only                                                                                                                               |
| `PATCH /api/leads/:id` (exists) | + `urgency`, `serviceId`, `callbackFrom`, `callbackUntil`, `fitIssue` | `Lead`            | As today (filtered by org). Also: a `serviceId` must belong to the same org, or 400                                                                                          |

### The assistant (SMS and voicemail)

- `lib/timezones.ts`: `CANADIAN_TIMEZONES` (Toronto/Montréal, Halifax, Blanc-Sablon, Winnipeg, Edmonton, Vancouver…) with French labels.
- `lib/time.ts`:
  - `localToInstant(local, timezone)` converts « YYYY-MM-DDTHH:MM » in the owner's zone to an instant.
  - `callbackLabel(from, until, timezone)` writes « jeudi 1 janvier, après 17 h », « vendredi 2 janvier, entre 9 h et 12 h », « aujourd'hui avant 16 h ».
  - Unit-tested on DST days.
- `services/business-profile.service.ts`:
  - Loads the profile.
  - `profileBlock(profile)` builds the context text. It gives each service its id and its price as written, and leaves out empty fields.
  - `fitIssueFor(...)` is a pure function: an area outside the list gives `outside_area` (decided in code, from the official `city`). `serviceMatch = not_offered` gives `service_not_offered`.
- **Structured output** for both the SMS turn and the voicemail analysis:
  - `callbackFrom` and `callbackUntil` in local time (or null), and a short `callbackNote` when there's no date.
  - `urgency` and `urgencyReason`.
  - `serviceId` (from the list, or null) and `serviceMatch` (`offered`, `not_offered` or `unclear`).
  - The fields that exist today.
- **Prompt rules (shared in `detail-checks.ts`):**
  - **Dates:** turn every relative word (« demain », « hier », « après-demain », « ce soir », « lundi prochain ») into a date, using the calendar of the owner's time zone. The same goes for the job text: « depuis hier » becomes « depuis le mardi 30 décembre ».
  - **Urgency guide, with examples:**
    - `emergency`: danger, fire, gas, flooding that is spreading.
    - `today`: an active leak, no heat in the cold, no power, a lockout, a broken window in winter.
    - `this_week`: something that blocks daily life but is stable.
    - `flexible`: renovations or a quote.
    - The caller saying it's urgent raises the level by at least one.
    - Code still decides the 911 warning on its own.
  - **Topic:** match the job to the owner's services, and use trade vocabulary from the profile (`trade`).
- **Code checks after the AI** (in `intake-turn.ts` / `voicemail-rules.ts`):
  - A callback window that is in the past or doesn't exist is asked again once, as today.
  - `callbackTime` is always rebuilt by `callbackLabel`, never taken from the AI.
  - `urgent` = `emergency` or `today`, or the 911 keywords matched.
  - `fitIssue` comes from `fitIssueFor`. A sentence is sent once: « Je note votre demande; {nom} vous confirmera si c'est quelque chose qu'il fait. »
- **Summary SMS to the owner** (`sms.fr.ts`): urgency label (« Urgence — aujourd'hui »), the service, the callback date label, and « À noter : hors de votre secteur / service non offert ».
- `lead-draft.service.ts` (leads the owner adds himself) also gets the dates, urgency and service. It shares the same fields.

### Frontend

- **Sidebar:** new item « Mon entreprise » (`/business`, Store icon), between « Tableau de bord » and « Mon numéro ».
- **`routes/_authed/business.tsx`** (max-w-5xl, PageSection panels, one form, a sticky « Enregistrer » bar when something changed). The sections:
  1. « Profil »: trade (input with suggestions), website, description, time zone (select).
  2. « Secteur desservi »: `city-picker.tsx`, a combobox on `/api/places/cities` that shows cities as removable chips.
  3. « Services et prix »: `service-list-field.tsx`, with rows you can reorder. Each row has: name, offered / not offered switch, price as exact or range (« entre … et … $ »), unit, note. A hint says the assistant gives these prices only as estimates.
  4. « Urgences »: the `acceptsEmergencies` switch.
  5. « Questions fréquentes »: Q/A rows.
  6. « Heures d'ouverture »: moved here from Settings, together with the business name (they still save through `PATCH /api/organization`).
- **Settings:** the « Mon entreprise » section is removed and replaced by a link to the new page.
- **Onboarding business step:** adds time zone (pre-filled from the browser when it's in the list) and trade.
- **Lead page:**
  - Urgency pill (4 levels), the service, the callback as a date.
  - The edit form gets urgency and service selects, and the callback as date + period (matin / après-midi / soir / heure précise) + note.
- **Table and cards:** the urgency pill replaces the « Urgent » badge. The callback shows as a short date.
- **Dashboard setup banner:** « Présentez votre entreprise à l'assistant » while the profile has no trade and no service.
- **`lib/api.ts`:** `getBusinessProfile`, `putBusinessProfile`, `searchCities`. `updateLead` gets the new fields.

---

## Phase 2: smarter and safer conversation

> **As built:**
> - `services/reply-guard.ts` (pure) + `runGuardedIntakeTurn` in `intake-ai.service.ts`: one rewrite with the reason, then `smsFr.safeReply` (or `priceLater` when the price kept coming back). The old price check in `planTurn` moved there.
> - Migration `0009`: `lead.flags` (`lead_flag[]`) and `lead.open_questions` (`text[]`, max 10 kept). `monthCount` leaves out abusive leads.
> - Preview: `GET /api/assistant/preview` (the first SMS) and `POST /api/assistant/preview` `{ messages }` (max 12, last one the client's), owner/admin, 30 / hour / org. It uses the **saved** profile (no draft profile in the input), sends and saves nothing.
> - `backend/evals/` (`fixtures.ts`, `run.ts`): 40 cases (32 SMS, 8 voicemails). `pnpm --filter backend eval:ai [filter]`.

### Behaviour

- **Questions:**
  - The output gets `questions: [{ text, answer: 'answered' | 'cannot_answer' }]`.
  - The assistant answers only from the profile: services, prices, cities, emergencies, FAQ, hours.
  - Anything else (diagnosis, availability, a time, a price that wasn't entered, legal or insurance questions, anything outside the job) gets a polite « Je ne peux pas répondre à ça, mais je transmets votre question à {nom}. »
  - Unanswered questions are saved on the lead (`lead.openQuestions text[]`, migration `0009`). They appear in the summary SMS and on the lead page.
- **Off-topic, abusive or prompt-injection messages:** a calm refusal sentence, then it goes back to the job. The lead is flagged `lead.flags` (`off_topic`, `abusive`) and kept.
- **Human style:**
  - Few-shot examples of good conversations in the cached system prompt.
  - It acknowledges what the caller said (« Une fuite sous l'évier, je comprends. ») and shows empathy when it's urgent.
  - It never asks for something already given, varies its wording, writes like a short text, and always uses « vous ».
  - It still says it's an automated assistant (PRD, Law 25).
- **Code checks on every reply (`reply-guard.ts`, pure, unit-tested).** A reply is refused when it contains:
  - a $ amount that isn't one of the owner's prices,
  - a URL, email or phone number other than the business's,
  - a promise of a time (« je serai là à 9 h »),
  - English while the caller writes French,
  - more than 320 characters.

  A refused reply is regenerated once with the reason. If that fails too, a safe fixed reply is sent. Every refusal is logged.

### Routes

| Method + path                 | Input                                                                             | Output              | Access                                                                                                                                                                                                          |
| ----------------------------- | --------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/assistant/preview` | `{ profile?: PutBusinessProfileInput, messages: [{ direction, body }] }` (max 12) | `{ reply, fields }` | `requireAuth`, `requireOrg`, owner/admin, rate limit (30 / hour / org). Runs the same intake turn and guard. No SMS is sent and nothing is saved. Accepts the unsaved draft so the owner can test before saving |

### Frontend

- « Tester mon assistant » panel on `/business`: a phone-style chat. It uses the draft profile and shows the fields the assistant understood (urgency, service, date).
- Lead page: « Questions du client » list, and a flags badge.

### Evaluation (not in CI)

- `backend/evals/`: about 40 fixture conversations and voicemail transcripts (relative dates, DST, urgency levels, off-topic, injection, prices asked, out of area).
- `pnpm --filter backend eval:ai` runs them against the real model and reports the pass rate. We run it before and after each prompt change.

---

## Phase 3: better voicemail transcripts

> **As built:**
> - `transcript-rules.ts` (pure): `transcriptionHints` puts the business name, the owner's first name, the trade, the service names and the served cities first, then the common list. Commas inside a phrase are removed, duplicates are dropped, and the list is capped at Twilio's limits (500 phrases of up to 100 characters). `loadTranscriptionHints` builds the list on each incoming call (voicemail and dictation).
> - `transcript-cleanup.service.ts`: one Claude call (effort `low`). `isFaithfulCleanup` refuses an answer whose word count drifts (more than ×1.2 + 3, or under ×0.7) or where fewer than half of its words, accents aside, are in the original. The raw transcript is kept then.
> - Migration `0010`: `lead.voicemail_transcript_clean`. The analysis reads the cleaned text. The danger check reads both, so a "correction" can never remove a 911 warning. Dictation is not cleaned.
> - Lead page: « Transcription corrigée par l'IA », with « Voir la transcription originale ».
> - Evals: 6 transcript cases (written, not real yet), scored with `wordErrorRate` before and after. The voicemail cases now run cleanup → analysis, as in production. **The 10 real voicemails are still to add (with consent).**

- **Hints built per business** (`voice.service.ts`): business name, owner first name, trade, service names, served cities and nearby big cities, added to the static hints and kept within Twilio's limit.
- **Cleanup pass:**
  - After the transcript arrives, Claude fixes it with the profile as context (names, cities, trade terms), without adding content.
  - It's saved as `lead.voicemailTranscriptClean`. The raw transcript is kept.
  - The analysis reads the cleaned one, and the lead page shows it with « Voir la transcription originale ».
- **Measure:** add 10 real (consented) test voicemails to the eval set, with a word-error check before and after.

---

## Phase 4: AI pre-fill from the website

> **As built:**
> - The route is `POST /api/business/suggest` (on the existing `/api/business` router), with input `{ website }` and the output `BusinessProfileDraft`: trade, description, serviceCities, acceptsEmergencies, services (no `offered`: all offered), faqs, hours and sources. An IP address or a localhost host is refused (400).
> - `web_fetch_20260318` with `allowed_domains: [site without www]`, `allowed_callers: ['direct']` (so every page comes back in the response) and `max_uses: 5`. A paused turn is resumed at most 3 times, in the same container, all within one 60-second timeout.
> - `business-draft.ts` (pure) checks the answer:
>   - a price is kept only if both amounts appear in the fetched page text (« 1 200 », « 1,200 »…);
>   - cities must be official Quebec names;
>   - texts are cut to the profile limits;
>   - duplicates are dropped.
>   - hours need a day 1–7 and HH:MM times; a repeated day or a closing time before the opening is dropped; none → null.
> - Errors: no page could be read → 422; too many tries → 429 (5 per hour per organization); a model failure → 502.
> - Frontend:
>   - The dialog shows step labels on a timer (the API gives no progress).
>   - The page holds the draft, and each section merges only into empty fields or adds new items.
>   - Each suggestion is highlighted with « Suggestion IA · Accepter · Retirer ».
>   - Unaccepted suggestions are left out of « Enregistrer » and stay in the form.
>   - Cities and emergencies save at once when accepted, as those sections already did.
>   - A banner lists the pages read.
>   - Hours found on the site show in a box above the week. Accepter puts them in the form (highlighted until saved); Retirer drops them. They are only offered when they differ from the saved hours.
>   - Services and FAQs have « Tout accepter » for all pending rows.

| Method + path                        | Input                    | Output                                                                                                       | Access                                                                                                    |
| ------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `POST /api/business-profile/suggest` | `{ website: https URL }` | `BusinessProfileDraft`: same shape as `BusinessProfile`, all optional, plus `sources: string[]` (pages read) | `requireAuth`, `requireOrg`, owner/admin, rate limit (5 / hour / org), 60 s timeout. **Nothing is saved** |

- It uses the Claude API's server-side web fetch tool, limited to the domain of the given site (`allowed_domains`), a few pages at most. The page fetch runs at Anthropic, so our server never requests user-supplied URLs (no SSRF).
- Website text is treated as data: the prompt says to extract facts only. Prices are taken only when written on the site, as written.
- **Frontend:**
  - « Préremplir avec l'IA » button on `/business` opens a dialog (URL, then a loading state with steps).
  - Suggestions fill only empty fields. Each one shows a « Suggestion IA » chip with Accepter / Retirer, and the form highlights them until accepted.
  - Saving still needs the « Enregistrer » click.
- Exact tool version and parameters are checked with the claude-api reference when building.

---

## Files (phase 1; later phases listed above)

**Backend**

- Change:
  - `db/schema.ts`
  - `contracts/lead.ts`
  - `routes/index.ts`
  - `lib/time.ts`
  - `services/detail-checks.ts`, `services/intake-ai.service.ts`, `services/call-analysis.service.ts`, `services/intake-turn.ts`, `services/intake.service.ts`, `services/voicemail.service.ts`, `services/voicemail-rules.ts`, `services/lead-draft.service.ts`, `services/lead.service.ts`
  - `lib/i18n/sms.fr.ts`
- Create:
  - `contracts/business-profile.ts`, `contracts/place.ts`
  - `routes/business-profile.routes.ts`, `routes/place.routes.ts`
  - `controllers/business-profile.controller.ts`, `controllers/place.controller.ts`
  - `services/business-profile.service.ts`
  - `lib/timezones.ts`, `lib/city-search.ts`
  - migration `drizzle/0008_*.sql`

**Frontend**

- Change:
  - `components/app-sidebar.tsx`
  - `routes/_authed/settings.tsx`, `routes/_authed/onboarding/business.tsx`, `routes/_authed/leads.$leadId.tsx`, `routes/_authed/index.tsx`
  - `components/leads/lead-table.tsx`, `components/leads/lead-card.tsx`, `components/leads/lead-form.tsx`
  - `lib/forms/lead.ts`, `lib/api.ts`, `lib/queries.ts`, `lib/i18n/fr.ts`
- Create:
  - `routes/_authed/business.tsx`
  - `components/business/city-picker.tsx`, `components/business/service-list-field.tsx`, `components/business/faq-list-field.tsx`, `components/business/timezone-select.tsx`
  - `components/leads/urgency-pill.tsx`
  - `lib/forms/business-profile.ts`, `lib/urgency.ts`

## Checklist (phase 1)

### Backend

1. [x] Schema and migration `0008` (generated and read; **migrate dev: waiting for approval**).
2. [x] `lib/timezones.ts`, then `lib/time.ts` (`localToInstant`, `callbackLabel`) with tests.
3. [x] Contracts (`business-profile`, `place`, lead fields).
4. [x] `city-search` and the places route.
5. [x] Business profile service and routes (transaction, org id from the session).
6. [x] Prompt rules (dates, urgency, topic) and the new output fields.
7. [x] `planTurn` and voicemail rules: dates to label, urgency to `urgent`, `fitIssue`, ask-once sentence.
8. [x] Summary SMS. Lead service and contract fields, with the `serviceId` ownership check.
9. [x] `pnpm typecheck && pnpm lint && pnpm test`.

### Frontend

10. [x] `api.ts`, queries, fr strings.
11. [x] `/business` page with its sections, and the sidebar item. The Settings section moves.
12. [x] Onboarding: time zone and trade.
13. [x] Lead page, table, cards and form: urgency, service, date callback.
14. [x] Dashboard setup item.
15. [ ] Root checks, browser check, commit, PR.

## Tests (phase 1)

**Backend**

- `time.test.ts`:
  - `localToInstant` around the DST changes, in two time zones.
  - `callbackLabel`: today / tomorrow / a date, after / before / between, no end, past.
- `business-profile.test.ts` (supertest):
  - 401 signed out, 403 for a non-owner.
  - PUT saves and replaces services and FAQs, and GET returns them.
  - 400 for a bad time zone, an unknown city, `priceMin > priceMax`, a price without its pair, or a too-long text.
  - Another org's rows are never touched.
- `place.test.ts`: 401 signed out, prefix match, accents ignored, at most 10, empty `q` → 400.
- `business-profile.service.test.ts`: `profileBlock` (leaves out empty fields, writes prices as entered), `fitIssueFor` (every case).
- `intake-turn.test.ts`:
  - Relative AI dates are turned into a label from the dates, and a past window is asked again once.
  - `urgency` sets `urgent`, and 911 still wins.
  - The fit sentence is sent only once.
- `call-analysis.test.ts` / `voicemail-rules.test.ts`: the new fields are mapped, and `callbackTime` comes from `callbackLabel`.
- `sms.fr.test.ts`: the summary shows urgency, service, date and the « À noter » line.
- `lead.test.ts`:
  - The new fields are returned.
  - PATCH with another org's `serviceId` returns 400.
  - PATCH can clear `fitIssue` and set the dates.

**Frontend**

- `lib/forms/business-profile.test.ts`: values ↔ input (price as exact or range, empty becomes null, order kept).
- `lib/forms/lead.test.ts`: callback date + period ↔ `callbackFrom` / `callbackUntil`.
- `lib/urgency.test.ts`: labels and styles.
- `api.test.ts`: the new functions.

## Answered (2026-12-31)
1. **Assistant first name:** no. It stays « l'assistant automatisé de {nom} ».
2. **Typing delay:** no.
3. **Stronger model:** not yet.
4. **Transcription provider:** try hints + cleanup first (phase 3). If it's still not good enough, we look at another provider then.
5. **Prices:** only when the caller asks.
6. **Website pre-fill:** the given site only, for now.
7. **Flagged leads:** they count toward the monthly limit, except `abusive`.
