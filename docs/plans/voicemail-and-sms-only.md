# Current call flow: voicemail and texts only

Status: **built** on `feat/ring-first-call-flow` (decided 2026-12-29). Real calls still to test. Replaces `ring-first-call-flow.md` and `answered-leads-voice-agent.md`.

## Setup

The handyman keeps his own number. Customers call his cell. His carrier forwards the calls he misses to the Twilio number (`**004*<number>#`).

## The flow

1. His cell rings. If he answers, the app sees nothing: no recording, no lead.
2. He doesn't answer: the call is forwarded to the Twilio number. The caller hears the greeting (his own recording, or the built-in voice), and leaves a voicemail. **The app never rings his cell**: every call it gets is one he already missed.
3. Twilio transcribes the voicemail live while the caller speaks (Google engine, `fr-CA`). Claude analyses it when the call ends.
4. The caller is texted only for what is missing. Nothing missing = no text. A danger word always sends the 911 warning. No voicemail = the standard first SMS.
5. Texts are read by the SMS assistant until it has the name, area, job and callback time. Then he gets the summary SMS.

## Fixed after review (2026-12-30)

- **911 warning after a voicemail.** A danger word in a voicemail now always sends « S'il s'agit d'une urgence, appelez le 911 immédiatement. », even when the caller was already texted (standard first SMS, or a conversation in progress when they call back). The missing details are then left to the conversation. Tests: `backend/src/services/call-flow.test.ts`.
- **"Call status changes" webhook on existing numbers.** In dev, every start points all numbers' webhooks (voice, call status, SMS) at `PUBLIC_API_URL` (`syncNumberWebhooks`). Numbers bought before the call-status webhook existed got the first SMS only after the 5-minute safety net.
- **Unused columns removed** (migration 0006): `phone_call.recording_consent`, `outcome`, `recording_sid`, `recording_duration_seconds`, and their two enums, left from the dropped ring-first flow.

## No recording notice

Removed on 2026-12-29 at the owner's request: only voicemails are recorded, after a greeting that asks for one and a beep. Whether callers must also be told that AI analyses the voicemail is a question for the lawyer (`docs/reminders/README.md`).

## Transcription without Deepgram

Removed on 2026-12-29. `<Start><Transcription>` in the voicemail TwiML sends each sentence to `/api/twilio/transcription`; they are added to `phone_call.transcript`. No extra account or key. `transcriptionEngine` is set to `google` because Twilio's `auto` may choose Deepgram. The standard `<Record>` transcription is English only.

Twilio's docs don't say how it behaves alongside `<Record>`: **confirm with a real call.** If it fails, callers get the standard first SMS.

## Greeting in his own voice

« Mon numéro » → « M'appeler pour enregistrer »: we call his verified cell, he presses 1, speaks, presses #. The key press stops his carrier's voicemail from being recorded. Callers hear the recording instead of the typed text. Deleting it brings the built-in voice back.

## Checks on the area and the callback time

The model reads what the caller meant; code checks its answer (`backend/src/services/detail-checks.ts`).

- **Area:** the model gives the area and its official city (« Rosemont » → Montréal). The city must be in the government's list (`backend/src/lib/quebec-cities.ts`, 1,256 names). Misheard names are corrected (« Olival » → Laval).
- **Callback time:** the model gives the last moment that suits the caller. It must be a real date, not past, and within a year.
- **Voicemail:** a detail that fails counts as missing, so the text asks for it.
- **Text:** the assistant asks again **once**. If the caller insists (e.g. Ottawa, outside Quebec), their answer is kept.

## Left as is

- Unused columns: `phone_call.recording_*`, `phone_call.recording_consent`. Recordings of answered calls made during testing are still deleted with their lead or account.
- The ring-first and answered-call code is in git, up to commit `2875bf7`.
