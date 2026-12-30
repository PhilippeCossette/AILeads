# Plan: Ring-first call flow with recording choice and AI voicemail

> **Dropped on 2026-12-29.** The app now only analyses voicemails and texts: see `voicemail-and-sms-only.md`. Kept for reference.

Status: **phase 1 built** on `feat/ring-first-call-flow`, real calls still to test. **Phases 2 and 3 are replaced** by `answered-leads-voice-agent.md`: don't build them from here.

## Goal

Customers call the Twilio number. They hear a French recording notice (9 = refuse), then the handyman's own cell rings. If he doesn't answer, the caller leaves a voicemail, AI turns it into a lead, and a text asks only for what is missing.

## The flow

1. **Notice**, as soon as the call connects. « L'appel peut être enregistré. Pour refuser, appuyez sur le 9. » Short on purpose: his cell only rings after it.
   - Pressing 9 = refused. Any other key, or nothing for 2 seconds = accepted.
2. **His cell rings** for 20 seconds, showing the customer's number. This happens in both cases.
3. **He picks up** and they are connected right away. He has no key to press.
   - Accepted: the conversation is recorded.
   - Refused: nothing is recorded.
4. **He doesn't answer** (no answer, busy, declined, phone off, or his carrier's voicemail picks up):

| Caller's choice | What the caller hears | Then |
|---|---|---|
| Accepted | « Nous n'avons pas pu répondre. Après le bip, dites votre nom, votre adresse et décrivez les travaux dont vous avez besoin. Nous vous enverrons ensuite un texto. » | Voicemail → transcription → AI fills the lead → text |
| Refused | « Nous n'avons pas pu répondre. Nous vous enverrons un texto pour prendre les détails. » | No voicemail (it is a recording too). Normal text conversation. |

5. **The text** depends on the voicemail:
   - Something missing: the assistant introduces itself and asks for the missing details.
   - Everything given: a fixed confirmation, and the lead is completed.
   - No voicemail, or transcription failed: today's first SMS.
6. The handyman gets the usual summary SMS.

### Two facts that shape this design

- **Customers must call the Twilio number.** Someone who dials his private cell directly reaches it before we can play a notice. Forwarding every call from the cell to Twilio doesn't work either: Twilio would ring the cell, which would forward back to Twilio.
- **His carrier's voicemail must not steal the call.** It can pick up when he declines or his phone is off, and Twilio counts that as answered. **Decision: no "press 1 to answer".** Instead, Twilio's answering machine detection runs on the call to his cell (`machineDetection="Enable"` + `amdStatusCallback` on `<Number>`).
  - `machine_start`: we hang up that leg and the caller goes to step 4.
  - `human`, `unknown` or no result: they stay connected, so a doubt never cuts off a real conversation.
  - Limits: detection takes about 4 seconds, so the caller may hear the start of his personal voicemail. It can also be wrong: a missed voicemail means no lead, and a person taken for a machine gets cut off. Phase 1 tests measure this.
  - Price: Twilio lists detection at $0.0075 USD per answered call.

### Rules

- **911:** the existing keyword check runs on the transcript. A match flags the lead urgent and puts the 911 warning first in the text.
- **Texts:** ARRÊT/STOP still blocks every text, including the first one.
- **No verified cell:** skip the ringing and go to step 4.
- **He calls his own number:** no ringing, straight to step 4, so he can hear his greeting.
- **Old forwarding still on:** if his cell forwards the missed call back to us, reject that second call so it can't loop. If a customer dialed his cell and was forwarded, play the notice and go to step 4 without ringing him again.
- **Hidden caller ID:** ring as usual. If missed, ask the caller to call back with their number visible, because we can't text them or create a lead.
- **Repeat calls:** keep today's rule. A caller with a conversation in progress updates the same lead.

## Backend

### Schema changes (one migration)

- **New table `phone_call`**
  - `id`, `organization_id` (FK, cascade), `lead_id` (nullable FK, set null), `call_sid` (unique), `caller_phone` (nullable)
  - `recording_consent`: `accepted` / `declined`, null until chosen. Also our record of the caller's choice.
  - `outcome`: `ringing` / `answered` / `missed`, null at first
  - `recording_sid`, `recording_duration_seconds`, `transcript`: answered calls only (phase 3)
  - `created_at`
  - Indexes: `(organization_id, caller_phone, created_at)` and `lead_id`
- **`lead`**
  - `voicemail_transcript` (text, nullable)
  - `first_sms_due_at` (timestamp, nullable, indexed): when to send the standard first SMS if no voicemail was processed
- **`organization`**
  - `greeting_recording_sid` (text, nullable): his own recorded greeting
  - `greeting_audio_id` (random UUID, unique, nullable): public address of that audio
- The existing `voicemail_greeting` stays. Greeting order: his recording, then his typed text, then the default.

### When the text goes out

- A missed call creates the lead with `first_sms_due_at` = 5 minutes from now, as a safety net.
- When the call ends, it moves to 30 seconds from now.
- When the voicemail is processed, the AI text goes out and the field is cleared.
- A sweep every 10 seconds sends the standard text to overdue leads. Clearing the field in the same `UPDATE` ensures only one of the two is sent.
- Being in the database, this survives a restart. Target: texted within 1 minute of hanging up.

### Twilio webhooks (under `/api/twilio`)

All `POST`, except the audio. TwiML = Twilio's XML answer.

| Path | Input | Output |
|---|---|---|
| `/voice` (changed) | `CallSid, From, To, ForwardedFrom?` | Notice + `<Gather>` for one digit |
| `/voice/consent` | `CallSid, Digits?` | Saves the choice, then `<Dial>` to his cell |
| `/voice/answered-by` | `CallSid, AnsweredBy`, our call id in the signed URL | 204. On `machine_start`: marks the call missed, then hangs up his leg |
| `/voice/dial-result` | `CallSid, DialCallStatus` | Hangs up if a person answered, otherwise step 4 |
| `/voice/status` | `CallSid, CallStatus` | 204. Call ended: sets the 30-second timer |
| `/voicemail-done` | unchanged | Hangs up |
| `/recording` (changed) | unchanged | 204. Saves the voicemail, then transcribes in the background |
| `/call-recording` (phase 3) | same as `/recording` | 204 |
| `/greeting/record` | `CallSid` | Asks him to record his greeting after the beep |
| `/greeting/recording` | `CallSid, RecordingSid, RecordingStatus, RecordingDuration` | 204. Saves the greeting, deletes the previous one |
| `GET /greeting-audio/:audioId` | uuid | MP3 for Twilio to play |

### App routes

| Method | Path | Input | Output |
|---|---|---|---|
| POST | `/api/phone-number/greeting-recording` | none | 202. Twilio calls his verified cell to record |
| GET | `/api/phone-number/greeting-recording` | none | MP3, to listen to it |
| DELETE | `/api/phone-number/greeting-recording` | none | `PhoneNumberResponse` |
| GET | `/api/phone-number` (changed) | none | adds `hasGreetingRecording` |
| GET | `/api/leads/:leadId` (changed) | unchanged | adds `voicemailTranscript`; phase 3 adds `calls` |
| GET | `/api/leads/:leadId/calls/:callId/recording` (phase 3) | uuids | MP3 |

### How each route checks access

- **Twilio webhooks:** existing signature check, which also covers the URL. The organization comes from the number called or from the saved `phone_call`. The call id in the `answered-by` URL is one we generated.
- **`/greeting/*`:** find the organization from our Twilio number, and require the call to be to its verified cell.
- **`/greeting-audio/:audioId`:** public, with an unguessable id. It only serves a greeting any caller can hear. Every new recording gets a new id.
- **`/api/phone-number/*`:** `requireAuth` + `requireOrg`; POST and DELETE are owner only. POST returns 409 without a verified cell and is limited to 3 calls per 15 minutes.
- **`/api/leads/*`:** `requireAuth` + `requireOrg`, filtered by `req.org.id`. Another organization's lead or call returns 404.

### Transcription and AI

- **`transcription.service.ts`:** one function, `transcribe(audio) → text | null`, so the provider can be swapped. Proposed: **Deepgram Nova-3**, which lists Canadian French. Confirm its price and data options, then test it on real Quebec voicemails before settling. New variable: `DEEPGRAM_API_KEY`.
- **`voicemail-ai.service.ts`:** one Claude call with the current model. It returns name, address, job, callback time, urgency, whether anything is missing, and the next question. The transcript is treated as data, never as instructions.
- Fields the voicemail doesn't mention keep their current value.
- The automated-assistant and ARRÊT wording is added by code, not by the AI.

### Voice

- Proposed: Google **Chirp3-HD** for `fr-CA` through Twilio (e.g. `Google.fr-CA-Chirp3-HD-Kore`). It is the more realistic tier, but Twilio still calls it a public beta with no service guarantee.
- The voice is one constant. Today's `Polly.Gabrielle-Neural` is the fallback if the new one sounds wrong or fails.
- The recording notice always uses the AI voice and can't be edited, so the legal wording stays intact. Only the "we couldn't answer" message is customizable.
- He records his own voice **by phone**: no file upload, no storage to add, and Twilio already has the audio in a playable format.

### Deleting data

- Deleting a lead also deletes its `phone_call` rows and their Twilio recordings.
- Deleting an account also deletes call recordings and the recorded greeting.

## Frontend

- **`/phone` (« Mon numéro »)**
  - New intro: this is the number to give customers, put on the truck and post online.
  - Replace the forwarding codes with a short explanation of the flow, plus `##004#` for anyone who turned forwarding on.
  - Warn when his cell isn't verified: it won't ring until it is.
  - Greeting: two choices, « Voix IA » (typed text, as today) and « Ma voix » (button « M'appeler pour enregistrer », player, « Réenregistrer », « Supprimer »).
  - Calls: `GET /api/phone-number` and the three greeting-recording routes. While he records, refetch every 5 seconds, for up to 3 minutes.
- **`/leads/$leadId`**
  - Show the transcript under the voicemail player, labelled as automatic and possibly wrong.
  - Phase 3: recorded conversations with player and transcript.
- **Dashboard setup card:** new steps without call forwarding.
- All new text goes in `fr.ts`.

## Files to create / change

### Backend

- **Create**
  - `src/services/call-flow.service.ts` (database and webhooks) and `src/services/call-rules.ts` + test (pure rules)
  - `src/services/transcription.service.ts` + test
  - `src/services/voicemail-ai.service.ts` + test
  - `src/services/voicemail-turn.ts` + test (pure rules: which text, which fields)
  - `src/services/first-sms.service.ts` (timer and sweep)
  - `src/services/greeting-recording.service.ts`
  - `drizzle/0004_*.sql` (generated)
- **Change**
  - `src/db/schema.ts`, `src/index.ts`, `src/lib/env.ts`, `src/lib/i18n/sms.fr.ts`
  - `src/contracts/`: `twilio-webhook.ts`, `phone-number.ts`, `lead.ts`
  - `src/routes/` and `src/controllers/`: twilio, phone-number, lead
  - `src/services/`: `voice`, `twilio`, `intake`, `lead`, `phone-number`, `organization`
  - `.env.example`, `vitest.config.ts`

### Frontend

- **Create:** `components/phone/call-flow-info.tsx`, `components/phone/greeting-recording.tsx`
- **Change:** `routes/_authed/phone.tsx`, `routes/_authed/leads.$leadId.tsx`, `routes/_authed/index.tsx`, `components/phone/voicemail-greeting-form.tsx`, `lib/api.ts`, `lib/queries.ts`, `lib/phone.ts`, `lib/i18n/fr.ts`, and their tests
- **Delete:** `components/phone/forwarding-instructions.tsx`

### Docs

- `docs/PRD.md` (how it works), `docs/reminders/README.md`, new `docs/decisions/transcription.md`

## Checklist

Each phase works and can be tested with a real call before the next one starts.

### Phase 1: ring first, then voicemail (backend)

1. [x] Create branch `feat/ring-first-call-flow`.
2. [x] Change the schema, run `db:generate`, review the SQL, **ask**, then `db:migrate` (dev).
3. [x] Contracts for the new webhooks; French phone messages; new voice.
4. [x] TwiML for each step in `voice.service.ts` + tests.
5. [x] `call-flow.service.ts`: choice, ringing, voicemail detection, result, loop protection + tests.
6. [x] Mount the webhook routes + tests.
7. [x] `first-sms.service.ts`: timer and sweep, started from `index.ts` + tests.
8. [x] Set the call-status webhook when buying a number. For the existing number, set it once by hand in the Twilio console.
9. [x] Typecheck, lint, test. Commit.
10. [ ] **Real calls:** answer (about 10 times, in different ways: « Allô », business name, noisy place, silence), don't answer, decline, phone off, press 9, hang up early. Check that nobody real is cut off.

### Phase 2: AI voicemail and own voice

11. [ ] Compare transcription on a few real Quebec French voicemails. Record the choice in `docs/decisions/`.
12. [ ] Transcription, extraction and voicemail rules + tests; connect them to `/recording`.
13. [ ] Lead contract and route: add the transcript + tests.
14. [ ] Greeting recording: service, webhooks, routes, deletion + tests. Commit.
15. [ ] Frontend: `api.ts`, queries, strings.
16. [ ] Frontend: `/phone` page, lead transcript, setup card. Commit.
17. [ ] **Real calls:** full voicemail, partial voicemail, « odeur de gaz », silence, own-voice greeting.

### Phase 3: recorded conversations

18. [ ] Record accepted, answered calls (delete the recording if a machine answered); transcribe them; AI decides whether it is a job request, then creates or fills the lead + tests.
19. [ ] Recording route, deletion and lead page section + tests.
20. [ ] **Real calls:** accepted, refused, and a personal call that must not become a lead.

### Wrap up

21. [ ] Update the PRD and reminders (new provider, retention, legal review).
22. [ ] `pnpm typecheck && pnpm lint && pnpm test`, build the frontend, code review.

## Tests to add

- **Choice:** 9 is saved as refused; no key and other keys as accepted; a Twilio retry doesn't create a second call.
- **Refused means never recorded:** the TwiML has no `record` on `<Dial>` and no `<Record>`, whether answered or missed.
- **Ringing:** shows the caller's number; skipped without a verified cell; a looped call is rejected.
- **Result:** `busy`, `no-answer` and `failed` count as missed; `completed` counts as answered unless a machine was detected.
- **Voicemail detection:** `machine_start` hangs up his leg and leads to step 4; `human` and `unknown` change nothing; a late result after the call ended is ignored.
- **First text:** exactly one is sent when the voicemail and the timer race; none after ARRÊT.
- **Voicemail:** missing details give a question; complete details close the lead; a failed transcription gives the standard text; danger words add the 911 warning; known fields aren't erased.
- **Greeting:** recording, then typed, then default; 409 without a verified cell; rate limit; an old audio id returns 404.
- **Access:** 401 logged out, 404 for another organization, 403 for a non-owner, 403 for a bad Twilio signature.
- **Deletion:** a lead or account delete also removes its recordings.
- **Frontend:** new `api.ts` functions.

## Open questions

1. ~~Customers call the Twilio number?~~ **Decided: yes.**
2. ~~Press 1 to answer?~~ **Decided: no.** Voicemail detection replaces it.
3. **Should answered conversations be recorded and analysed too, or only voicemails?** *Recommended: decide after phase 2.* Until phase 3 is built, answered calls are not recorded for anyone, and pressing 9 only skips the voicemail.
4. ~~Deepgram for transcription?~~ **Decided: yes**, once tested on real voicemails. It is a new service receiving callers' voices, so it needs an account and goes in the privacy policy and Law 25 transfer assessment.
5. **Legal wording.** The federal privacy office says to announce the recording, give its purpose and get consent, and that staying on the line can count as consent. I found no Quebec guidance on this exact case, so have the lawyer confirm that "no key pressed" is enough under Law 25, and that the short notice is too: it doesn't say why the call is recorded or that AI analyses it.

## Sources

- [Twilio: voices for Say](https://www.twilio.com/docs/voice/twiml/say/text-speech)
- [Twilio: Number (machine detection)](https://www.twilio.com/docs/voice/twiml/number) and [Answering Machine Detection](https://www.twilio.com/docs/voice/answering-machine-detection)
- [Deepgram Nova-3 languages (Cloudflare listing)](https://developers.cloudflare.com/workers-ai/models/nova-3)
- [Federal privacy office: recording customer calls](https://www.priv.gc.ca/fr/sujets-lies-a-la-protection-de-la-vie-privee/surveillance/02_05_d_14/)
