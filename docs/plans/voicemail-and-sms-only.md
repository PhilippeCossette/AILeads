# Current call flow: voicemail and texts only

Status: **built** on `feat/ring-first-call-flow` (decided 2026-12-29). Real calls still to test. Replaces `ring-first-call-flow.md` and `answered-leads-voice-agent.md`.

## Setup

The handyman keeps his own number. Customers call his cell. His carrier forwards the calls he misses to the Twilio number (`**004*<number>#`).

## The flow

1. His cell rings. If he answers, the app sees nothing: no recording, no lead.
2. He doesn't answer: the call is forwarded to the Twilio number. The caller hears the recording notice (9 = refuse), then the greeting, and leaves a voicemail. **The app never rings his cell**: every call it gets is one he already missed.
3. The voicemail is transcribed (Deepgram) and analysed (Claude).
4. The caller is texted only for what is missing. Nothing missing = no text. A danger word always sends the 911 warning. No voicemail = the standard first SMS.
5. Texts are read by the SMS assistant until it has the name, area, job and callback time. Then he gets the summary SMS.

## Checks on the area and the callback time

The model reads what the caller meant; code checks its answer (`backend/src/services/detail-checks.ts`).

- **Area:** the model gives the area and its official city (« Rosemont » → Montréal). The city must be in the government's list (`backend/src/lib/quebec-cities.ts`, 1,256 names). Misheard names are corrected (« Olival » → Laval).
- **Callback time:** the model gives the last moment that suits the caller. It must be a real date, not past, and within a year.
- **Voicemail:** a detail that fails counts as missing, so the text asks for it.
- **Text:** the assistant asks again **once**. If the caller insists (e.g. Ottawa, outside Quebec), their answer is kept.

## Left as is

- Unused columns: `phone_call.recording_*`, `phone_call.transcript`, `organization.greeting_*`. Recordings of answered calls made during testing are still deleted with their lead or account.
- The ring-first and answered-call code is in git, up to commit `2875bf7`.
