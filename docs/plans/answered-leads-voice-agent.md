# Plan: Answered calls become leads, and an AI voice agent for missed calls

> **Dropped on 2026-12-29.** The app now only analyses voicemails and texts: see `voicemail-and-sms-only.md`. Kept for reference.

Status: **approved. Phase A built**, real calls still to test. Phase B (voice agent) only if voicemails don't give enough details.

**Built differently from the plan below (decided 2026-12-29):**

- **The voicemail stays, and AI analyses it.** The caller is texted only for missing details, and not at all when name, area, job and callback time are all known. Exception: a danger word always sends the 911 warning.
- **Notice:** « Cet appel peut être enregistré et traité de façon automatisée afin d'assurer le suivi de votre demande. Pour refuser, appuyez sur le 9. »
- **Not a customer** (clearly): no lead, recording deleted, transcript not kept.
- **No migration:** no `source` or `channel` columns. Answered calls are shown from `phone_call`. (The `organization.greeting_*` columns are used since: they hold the greeting in his own voice.)
- **Files:** `voicemail.service.ts`, `voicemail-rules.ts`, `answered-call.service.ts`, `call-analysis.service.ts`, `transcription.service.ts`, `recent-lead.ts`; frontend `lead-calls.tsx`, `transcript.tsx`.
- The webhook is `/voice/call-recording/:callId`.

 Replaces phases 2 and 3 of `ring-first-call-flow.md` (phase 1 is built).

## Goal

Every call to the Twilio number starts with a recording notice, then rings the handyman's cell. An answered call becomes a lead automatically, with no text. A missed call lets the caller press 1 to talk to an AI agent, or hang up and get a text.

## The flow

1. **Notice, before any ring** (built): « L'appel peut être enregistré. Pour refuser, appuyez sur le 9. »
2. **His cell rings** as usual (built).
3. **He answers.** The conversation is recorded. After the call, AI transcribes it and creates the lead. **Nobody gets a text.**
4. **He doesn't answer.** « {nom} n'a pas pu répondre. Pour donner les détails à notre assistant virtuel, appuyez sur le 1. Sinon, raccrochez et nous vous enverrons un texto. »
   - **1:** the AI agent asks for name, area (« secteur »), job and best time to call back, then says goodbye. He gets the summary SMS.
   - **Hangs up, or presses nothing for 8 seconds:** the caller is texted within a minute (built).

### Rules

- **Customers must dial the Twilio number.** On his private number his phone rings first, and no app can play anything before that. A missed call forwarded from the private number still gets the notice, then step 4.
- **9 = refused:** the conversation is not recorded. If he answers, the lead only has the phone number and date. If he doesn't, the caller still gets step 4: pressing 1 is their own choice, and the agent says it is automated and takes notes.
- **Answered lead:** status « Contactée » (they already talked) and intake completed, so no text can go out. If the caller has a lead from the last 24 hours, the call is added to it and only fills empty fields.
- **Voicemail picked up instead of him:** the recording is deleted and the call counts as missed.
- **Agent call cut short:** details already given are kept, and the text asks only for what is missing. If nothing is missing, no text is sent.
- **What we collect:** name, area, job, callback time. We ask for the area (« secteur »), never the street address: it feels less personal to give to an AI.
- **Texts only for what is missing:** all four known = no text. Otherwise the text names the missing details, e.g. « Il nous manque votre nom et votre secteur. »
- **911:** the existing keyword check runs in code on every sentence the caller says to the agent, before the AI. A match makes the agent say « S'il s'agit d'une urgence, appelez le 911 immédiatement. » first, and flags the lead. It also runs on the transcript of answered calls, but only to flag the lead.
- **The agent only collects information:** no price, no appointment, no advice. Same rules as the SMS assistant.
- **Limits:** 5 minutes or 12 turns, then a polite goodbye. If the AI fails, the agent says a text is coming and hangs up.
- **Hidden caller ID:** the agent asks for a phone number. Without one there is no lead.
- **No more voicemail.** Leads that already have one keep it.

## Backend

### Schema changes (one migration)

- `lead.source`: `missed_call` / `answered_call` / `sms`, default `missed_call`
- `lead_message.channel`: `sms` / `voice`, default `sms`. What is said to the agent is saved here, so the text conversation continues from it.
- `phone_call`: already has the recording and transcript columns
- Remove three columns added in phase 1 and never used: `lead.voicemail_transcript`, `organization.greeting_recording_sid`, `organization.greeting_audio_id`

### Twilio webhooks (under `/api/twilio`)

| Method | Path | Input | Output |
|---|---|---|---|
| POST | `/voice/consent` (changed) | unchanged | `<Dial>`, with recording only if accepted |
| POST | `/voice/dial-result` (changed) | unchanged | Hangs up if answered, otherwise the « appuyez sur le 1 » menu |
| POST | `/voice/menu` | `CallSid, Digits?` | 1: connects the agent. Otherwise: goodbye |
| POST | `/voice/agent-done` | `CallSid` | Hangs up |
| POST | `/call-recording` | `CallSid, RecordingSid, RecordingStatus, RecordingDuration` | 204. Transcribes in the background, creates or fills the lead |
| WebSocket | `/voice-agent` | ConversationRelay messages | What the agent says |

### App routes

| Method | Path | Input | Output |
|---|---|---|---|
| GET | `/api/leads` (changed) | unchanged | adds `source` |
| GET | `/api/leads/:leadId` (changed) | unchanged | adds `source`, message `channel`, and `calls` (date, duration, transcript, has recording) |
| GET | `/api/leads/:leadId/calls/:callId/recording` | uuids | MP3 |

### How each route checks access

- **Twilio webhooks:** existing signature check. The organization comes from the saved `phone_call`.
- **`/voice-agent` WebSocket:** opened with a random single-use token that we put in the TwiML, valid for 1 minute and tied to one call. Also check Twilio's signature on the handshake (confirm in their docs that it is sent).
- **`/api/leads/*`:** `requireAuth` + `requireOrg`, filtered by `req.org.id`. Another organization's lead or call returns 404.

### Voice agent

- **Twilio ConversationRelay:** Twilio turns speech into text and our text into speech; our server only exchanges text over a WebSocket. Its docs list `fr-CA`. Base price from $0.07 USD per minute, plus the normal call minutes.
- Before building, check the exact message format and whether the Twilio account must accept an AI addendum.
- `voice-agent.service.ts` handles one call. It reuses the SMS assistant's rules and fields, with a prompt adapted to speech: one short question at a time, and repeat the area to confirm it.
- New dependency: `ws` (+ `@types/ws`).

### Answered calls

- `transcription.service.ts`: Deepgram Nova-3, `fr-CA`, two audio channels so we know who said what. New variable `DEEPGRAM_API_KEY`. Test it on real Quebec calls before relying on it.
- `call-analysis.service.ts`: one Claude call that returns name, address, job, callback time and urgency. The transcript is data, never instructions.
- If transcription or AI fails, the lead is still created, with the phone number and the recording.

### Deleting data

- Deleting a lead deletes its calls and their Twilio recordings. Deleting the account does the same for all leads.

## Frontend

- **`/phone`:** say that this is the number to give customers; replace the forwarding section with the new flow, keeping the code as an option for people who still dial the private number; warn if the cell isn't verified. The typed greeting stays: it plays before the « appuyez sur le 1 » menu, which is fixed.
- **`/leads/$leadId`:** source badge, recorded calls with player and transcript (« Transcription automatique »), and voice messages marked as such in the conversation.
- **Dashboard:** source badge on each lead.
- Calls: `GET /api/phone-number`, `GET /api/leads`, `GET /api/leads/:leadId` and the recording route.

## Files to create / change

### Backend

- **Create:** `services/transcription.service.ts`, `services/call-analysis.service.ts`, `services/answered-call.service.ts`, `services/voice-agent.service.ts`, `services/voice-agent-rules.ts`, `lib/voice-agent-socket.ts`, `contracts/voice-agent.ts`, tests for each, one generated migration
- **Change:** `db/schema.ts`, `index.ts`, `lib/env.ts`, `lib/i18n/sms.fr.ts`, `contracts/lead.ts`, `contracts/twilio-webhook.ts`, twilio and lead routes and controllers, `services/`: `call-flow`, `call-rules`, `voice`, `twilio`, `intake`, `first-sms`, `lead`, `organization`

### Frontend

- **Create:** `components/leads/lead-calls.tsx`, `components/phone/call-flow-info.tsx`
- **Change:** `routes/_authed/phone.tsx`, `routes/_authed/leads.$leadId.tsx`, `components/leads/lead-badges.tsx`, `components/phone/forwarding-instructions.tsx`, `lib/api.ts`, `lib/i18n/fr.ts`, and their tests

### Docs

- `docs/PRD.md`, `docs/reminders/README.md`, `docs/decisions/voice-and-transcription.md`

## Checklist

### Phase A: answered calls become leads

1. [x] (not needed) Schema, `db:generate`, review the SQL, **ask**, then `db:migrate` (dev).
2. [x] Record accepted calls; `/call-recording` webhook; delete voicemail recordings + tests.
3. [x] Transcription and analysis services + tests.
4. [x] Create or fill the lead, with no text + tests.
5. [x] Lead contract, recording route, deletion + tests. Commit.
6. [x] Frontend: `api.ts`, strings, lead page, badges. Commit.
7. [ ] **Real calls:** answered and accepted, answered and refused, carrier voicemail.

### Phase B: AI voice agent

8. [ ] Menu after a missed call (1 or hang up), replacing the voicemail + tests.
9. [ ] **Ask**, then add `ws`. WebSocket server with token check + tests.
10. [ ] Voice agent: rules, prompt, 911, limits, saving messages + tests.
11. [ ] Text after an unfinished agent call asks only for what is missing + tests. Commit.
12. [ ] Frontend: `/phone` page and voice messages. Commit.
13. [ ] **Real calls:** full conversation, hang up midway, « odeur de gaz », background noise, strong accent, silence.

### Wrap up

14. [ ] Update the PRD, decisions (measured cost per call) and reminders.
15. [ ] `pnpm typecheck && pnpm lint && pnpm test`, build the frontend, code review.

## Tests to add

- **Recording:** `<Dial>` records only when accepted; never when refused.
- **Answered call:** creates one lead with status « Contactée » and sends no text; a refused call gives a lead with only the number; a Twilio retry doesn't create a second lead; filled fields aren't overwritten; failed transcription still gives a lead.
- **Carrier voicemail:** its recording is deleted and never analysed.
- **Menu:** 1 connects the agent; anything else, or nothing, says goodbye and leaves the text due.
- **WebSocket:** refused with a missing, expired, reused or wrong token.
- **Agent:** 911 words give the warning before the AI answers; it stops at the limits; an AI error ends politely; a complete call sends no text; an incomplete one sends exactly one.
- **Access:** 401 logged out; 404 for another organization's recording.
- **Deletion:** removes call recordings.

## Open questions

1. **Notice wording: decided** (see the top). « Traité de façon automatisée » replaces the direct mention of AI. A lawyer must confirm that this is clear enough, and that pressing nothing counts as consent under Law 25.
2. **Answered calls that aren't job requests: decided.** AI skips the lead when it is clearly not a customer, and creates it when in doubt. Otherwise the dashboard fills up with noise.
3. **For the billing feature, not now:** do answered calls count toward the 100 / 300 leads per month?

## Sources

- [Twilio ConversationRelay](https://www.twilio.com/docs/voice/twiml/connect/conversationrelay) and [voices](https://www.twilio.com/docs/voice/conversationrelay/voice-configuration)
- [Twilio conversational AI pricing](https://www.twilio.com/en-us/products/conversational-ai/pricing)
