# Plan: Add and edit leads, by hand or by voice

Status: **built on 2026-12-29. Real-phone tests still to do (step 14).**

## Goal

The handyman adds a lead himself in seconds: with a « + » button in the app, or by texting or calling his Twilio number. He can also edit any lead. This covers what the app misses today: calls he answers and people he meets.

An AI agent that talks to callers is a different feature and is not included.

## What he gets

### 1. The « + » button

*Reworked on 2026-12-31.*

- Phones: a floating « + » at the bottom right. Computers: « Ajouter une demande » in the sidebar. Both open into floating pills: **« Par la voix »** and **« Manuellement »**.
- The choice opens a panel over the current page: a popup on computers, a drawer on phones. It is in the URL (`?add=voice`), so the back button closes it. `/leads/new` (texted by the backend) opens it over the dashboard.
- By voice: one microphone button and a reminder of what to say. When he stops, AI reads it; only then does the filled form show, with what is missing. He can also type instead.
- Manually: the form right away. Only the phone number is required.
- Nothing is saved before « Enregistrer ». Once he has started, a click outside doesn't close the panel.

### 2. Editing a lead

- « Modifier » on the lead's page: name, phone, area, job, callback time, urgent. Works for every lead, including those from calls and texts.

### 3. Create a lead by text

- He texts his Twilio number from his verified cell: « Marie à Laval, fuite sous l'évier, 514 555-1234, rappeler demain matin ».
- AI creates the lead and replies: « Demande créée : Marie, Laval, fuite. Il manque : le moment du rappel. Modifier : {lien} ».
- No phone number in his text: « Quel est le numéro du client? ». He answers, and the lead is created from both texts. After 30 minutes without an answer, the text is dropped.
- The number alone is enough: the lead is created and the confirmation lists what is missing. What he texts in the next 30 minutes completes the same lead, unless it contains another phone number, which starts a new one.
- Today a text from his own cell is wrongly treated as a new customer. This fixes that.

### 4. Create a lead by phone

- He calls his Twilio number from his verified cell. He hears « Après le bip, dictez votre demande. », talks, and hangs up.
- Same transcription as voicemails, then same confirmation text as above.
- Voice messages sent from the Messages app are not supported: they arrive as an audio attachment that our transcription can't read. Calling does the same job.

### 5. The reminder

**A text after each answered call is not possible with his private number.** When he answers, the call goes from the customer straight to his cell: the app never knows it happened.

Proposed instead: **one text at the end of each working day**, at his closing time: « Avez-vous répondu à des appels aujourd'hui? Répondez à ce texto avec les détails (nom, numéro, secteur, travaux) pour créer une demande. » His answer creates the lead (section 3).

- Only on days he works, and can be turned off in « Paramètres ».
- Not sent if he has already added a lead that day.
- A lead for each answered call needs a second line on his phone. Saved for later in `docs/reminders/README.md`.

## Rules

- **Customers never get a text** from a lead he adds: intake `completed`, no first SMS. He doesn't get the summary SMS either, only the confirmation when he used text or phone.
- **Phone number required.** The database requires it, and a lead he can't call back is of little use.
- **Status starts at « Contactée »** because he already talked to the person.
- **Doubtful details are kept, not erased:** same city and time checks as voicemails, shown as « À vérifier » in the form, or listed in the confirmation text.
- **If AI fails:** the form opens empty and his text is kept. By text or phone: « Je n'ai pas pu lire votre demande. Ajoutez-la ici : {lien} ».
- **Only his verified cell** can create leads by text or phone. A caller ID can be faked, so the worst case is a fake lead: replies only ever go to his real cell.
- **ARRÊT** keeps working as today, before anything else.

### Dictation in the app: the browser's built-in recognition

`SpeechRecognition` with `fr-CA`: no account, no key, no cost for us, no Deepgram. The app never receives audio.

- The browser may send the audio to its maker (Google for Chrome, Apple for Safari). Goes on the privacy list.
- Not every browser has it, and it needs HTTPS (or `localhost`). Where it is missing, the microphone is hidden and the text box still works.
- To be tried on his own phone before relying on it.

## Backend

### Schema changes (one migration)

- New enum `lead_source` (`phone`, `manual`) and `lead.source`, not null, default `phone`.
  - `findRecentLead` must ignore manual leads. Otherwise, adding a lead for someone who is texting with the assistant would cut that conversation off.
  - Billing counts missed-call leads only (PRD).
- New table `owner_draft`: `organization_id` (primary key, FK, cascade), `text`, `updated_at`. Also `lead_id` (the lead his next text completes, null while the number is missing) and `last_twilio_sid` (ignores webhook retries). Holds what he said so far.
- `organization.daily_reminder` (boolean, default true) and `organization.reminder_sent_on` (date, nullable), so the reminder goes out once a day even after a restart.

### API routes

All use `requireAuth` + `requireOrg`. The organization always comes from the session, and a lead of another organization is a 404.

| Method | Path | Input | Output |
|---|---|---|---|
| POST | `/api/leads/draft` | `{ text }` (1 to 2,000 characters) | `LeadDraft`. Saves nothing. |
| POST | `/api/leads` | `CreateLeadInput` | 201 `LeadResponse` |
| PATCH | `/api/leads/:leadId` (changed) | any of the lead's fields or `status`, at least one | `LeadResponse` |
| PATCH | `/api/organization` (changed) | adds `dailyReminder` | `OrganizationResponse` |

- **`LeadDraft`:** `callerName`, `callerPhone`, `address`, `jobDescription`, `callbackTime` (all nullable), `urgent`, `toCheck: ('address' | 'callbackTime')[]`.
- **`CreateLeadInput`:** `callerPhone` (required, any common Canadian format), the other fields nullable with length limits, `urgent`. The status is always « Contactée » at first.
- **`LeadResponse` and `LeadListItem`:** add `source`.
- **Errors:** draft: 429 after 20 per 10 minutes per organization, 502 if AI fails. Create and edit: 400 for a non-Canadian phone number. Edit: 409 for a new phone number while the assistant is texting that customer.

### Twilio webhooks (existing, signature required)

- **`/api/twilio/sms`:** a text from the organization's verified cell goes to the owner flow, not the customer flow.
- **`/api/twilio/voice`:** a call from the verified cell gets the dictation TwiML. No customer lead, no greeting.
- **`/api/twilio/transcription`:** when that call ends, its transcript goes to the owner flow.

### Services

- **`lead-draft.service.ts`:** one Claude call, reusing `DETAIL_RULES`, `dateContext`, `isAreaKnown` and `isCallbackPossible`. Its own prompt, because the handyman talks *about* a customer.
- **`owner-lead.service.ts`:** text or transcript → draft → lead, or the question about the missing number.
- **`daily-reminder.service.ts`:** checked every minute, like the other timers.
- **`lead.service.ts`:** `createLeadForOrg`, `updateLeadForOrg`.
- **`recent-lead.ts`:** only looks at `source = 'phone'`.

## Frontend

- **`components/add-lead-button.tsx`:** the round button and its menu (shadcn `dropdown-menu`, added with the CLI). Placed in `routes/_authed.tsx`.
- **`routes/_authed/leads.new.tsx`:** the page; `?mode=voice` shows the dictation box.
- **`routes/_authed/leads.$leadId.tsx`:** « Modifier », and « Ajoutée le » instead of « Reçue le » for manual leads.
- **`components/leads/lead-form.tsx`:** one form for adding and editing (TanStack Form).
- **`components/leads/dictation-box.tsx`** and **`hooks/use-dictation.ts`**.
- **`routes/_authed/settings.tsx`:** reminder on/off.
- The list gets space at the bottom so the button never hides the last lead.

## Files

**Backend**
- Create: `src/services/lead-draft.service.ts`, `src/services/owner-lead.service.ts`, `src/services/daily-reminder.service.ts`, `src/lib/rate-limit.ts` (each with tests), one migration in `drizzle/`
- Change: `src/db/schema.ts`, `src/contracts/lead.ts`, `src/contracts/organization.ts`, `src/routes/lead.routes.ts`, `src/controllers/lead.controller.ts`, `src/services/lead.service.ts`, `src/services/organization.service.ts`, `src/services/recent-lead.ts`, `src/services/intake.service.ts`, `src/services/call-flow.service.ts`, `src/services/voicemail.service.ts`, `src/services/voice.service.ts`, `src/lib/i18n/sms.fr.ts`, `src/index.ts`, and their tests

**Frontend**
- Create: `src/components/add-lead-button.tsx`, `src/components/ui/dropdown-menu.tsx`, `src/routes/_authed/leads.new.tsx`, `src/components/leads/lead-form.tsx`, `src/components/leads/dictation-box.tsx`, `src/hooks/use-dictation.ts`, `src/lib/forms/lead.ts` + test
- Change: `src/routes/_authed.tsx`, `src/routes/_authed/leads.$leadId.tsx`, `src/routes/_authed/settings.tsx`, `src/lib/api.ts` + test, `src/lib/i18n/fr.ts`

**Docs:** `docs/PRD.md`, `docs/reminders/README.md`

## Checklist

Each part can be used on its own and gets its own commit.

**Backend**
1. [x] Schema; generate the migration, show the SQL, ask before running it on the dev branch.
2. [x] `findRecentLead` ignores manual leads.
3. [x] Contracts, `POST /api/leads`, `PATCH /api/leads/:leadId` + tests.
4. [x] Draft service, rate limit, `POST /api/leads/draft` + tests. About 10 French examples through the real AI (a few cents).
5. [x] Leads by text + tests.
6. [x] Leads by phone + tests.
7. [x] Daily reminder and its setting + tests.

**Frontend**
8. [x] `api.ts` functions, French texts, lead form.
9. [x] « + » button, menu, « Manuellement » page.
10. [x] « Modifier » on the lead's page.
11. [x] Dictation, « Par la voix ».
12. [x] Reminder setting.
13. [x] Docs, then `pnpm typecheck && pnpm lint && pnpm test`.
14. [ ] Real tests: add, edit, text, call, reminder, dictation on his phone.

## Tests to add

- **Routes:** 401 without a session; the session's organization is used even if the body contains another id; editing another organization's lead is a 404; 400 for bad input; 429 after the limit.
- **Create:** the lead is `manual`, `completed`, with no first SMS due. No timer ever touches it.
- **Edit:** only the sent fields change. If the assistant is texting with that customer, the conversation continues with the corrected values.
- **Recent lead:** adding a manual lead for someone who is texting with the assistant doesn't cut the conversation.
- **By text:** verified cell → owner flow; unverified cell or any other number → customer flow; missing number asked, then one lead from both texts; expired draft dropped; Twilio retry creates one lead; ARRÊT still works.
- **By phone:** no customer lead, no greeting; silence creates nothing.
- **Draft:** spoken phone numbers become `+1…`; an unknown city or a past time is listed in `toCheck`.
- **Reminder:** once a day, at closing time in his timezone, not on days off, not if he already added a lead, not when turned off.
- **Frontend:** form validation, API functions, microphone hidden when not supported.

## Open questions

1. **Reminder (approved):** one text at the end of the day instead of one per answered call.
2. **Do manual leads count toward the 100 / 300 monthly leads?** No (approved). The dashboard's monthly count would still include them.
3. **Hearing his own greeting:** today he can call his Twilio number from his cell to hear it. After section 4 that call becomes dictation. He can still hear it by calling from another phone, or listen to his recording in « Mon numéro ».
4. **Testing dictation on a phone needs HTTPS.** The ngrok tunnel only covers the backend. Test on the computer first.
