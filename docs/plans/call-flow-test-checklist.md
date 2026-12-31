# Real-call test checklist: `feat/ring-first-call-flow`

What to try with real phones before merging. It covers the current call flow (`voicemail-and-sms-only.md`) and the leads you add yourself (`voice-lead-creation.md`, step 14).

Tick each line, and note what went wrong next to it.

## Before you start

- [ ] Run the new migration on the **dev** database: `pnpm db:migrate`. 0004 and 0005 are already applied; 0006 removes the unused `phone_call` columns.
- [ ] `pnpm dev` and ngrok are running. `PUBLIC_API_URL` in `backend/.env` is the current ngrok URL.
- [ ] Start the backend **after** ngrok. The log shows `Twilio webhooks → <ngrok URL> (1 numbers)`: in dev, every start points your number's three webhooks at the current ngrok URL. Check once in the Twilio console → Phone Numbers → your number:
  - [ ] "A call comes in" = `<ngrok>/api/twilio/voice` (POST)
  - [ ] "A message comes in" = `<ngrok>/api/twilio/sms` (POST)
  - [ ] "Call status changes" = `<ngrok>/api/twilio/voice/status` (POST). Without it, a caller who hangs up without leaving a message gets the first text after 5 minutes instead of 30 seconds.
  - If ngrok restarts with a new URL, update `PUBLIC_API_URL` and restart the backend.
- [ ] Twilio trial account: the "customer" phone must be a verified caller ID in Twilio, or it can't receive texts. The trial message plays before your greeting; that's normal.
- [ ] Phones:
  - **Your cell**: verified on « Mon numéro », with forwarding on (`**004*<Twilio number>#`).
  - **A customer phone**: any other cell, e.g. your girlfriend's.
- [ ] Keep open: the dashboard, the backend logs, and the ngrok inspector (http://127.0.0.1:4040) to see each Twilio request and its status code.

When something fails: in the ngrok inspector, look for a request that isn't 200/204 (403 = signature or URL problem). In the backend logs, look for `Voicemail transcription failed`, `Call analysis failed` or `First SMS failed`.

## 1. Missed calls from a customer

Call your cell from the customer phone and **let it ring** (or silence it). Don't decline: a declined call goes to your carrier's voicemail.

- [ ] **1.1 Caller ID.** In the ngrok inspector, the `/voice` request has `From` = the **customer's** number, not your cell. If it shows your cell, every forwarded call would be treated as you dictating a lead. Stop here and tell me.
- [ ] **1.2 Greeting.** You hear your greeting (your own recording if you made one, otherwise the built-in voice), then a beep. The ElevenLabs voice sounds right in French. If not, note it: the code says what to switch back to.
- [ ] **1.3 Full voicemail.** Leave all the details: « Bonjour, c'est Marie Tremblay, je suis à Laval, j'ai une fuite sous l'évier, rappelez-moi demain matin. » Hang up.
  - [ ] Within about a minute, the lead in the dashboard has the name, area, job and callback time.
  - [ ] The lead page shows the transcript, in the right order and close to what you said.
  - [ ] The customer gets **no text** (nothing was missing).
  - [ ] You get the summary text.
- [ ] **1.4 Partial voicemail.** New call, only « Bonjour, j'ai une fuite. » Hang up.
  - [ ] The customer gets one text asking only for what's missing (name, area, callback time).
  - [ ] They answer by text. The AI fills the rest, then you get the summary.
- [ ] **1.5 Hang up during the greeting** (no voicemail).
  - [ ] The customer gets the standard first text about **30 seconds** after hanging up. If it takes 5 minutes, see "Call status changes" above.
  - [ ] There is no recording on the lead.
- [ ] **1.6 A few seconds of silence after the beep, then hang up.**
  - [ ] Recordings under 2 seconds are deleted. The customer gets the standard first text.
- [ ] **1.7 Danger word.** Voicemail: « Ça sent le gaz dans ma cuisine, je suis à Longueuil. »
  - [ ] The customer's text starts with « S'il s'agit d'une urgence, appelez le 911 immédiatement. »
  - [ ] The lead is marked Urgent and « 911 mentionné ».
- [ ] **1.8 Danger word during a conversation.** While a lead is still « En cours » (customer hasn't finished answering by text), call again from the same phone and leave « Il y a de la fumée qui sort de la prise. »
  - [ ] The same lead is used, not a new one.
  - [ ] The customer gets « S'il s'agit d'une urgence, appelez le 911 immédiatement. » (fixed after review), and the lead becomes Urgent.
- [ ] **1.9 Text first, no call.** From a new phone (or 24 h later), text your Twilio number: « Bonjour, avez-vous des disponibilités pour peinturer un salon? »
  - [ ] A new lead is created and the AI answers without the standard first text.
- [ ] **1.10 Hidden caller ID.** Call with `*67` before the number.
  - [ ] You hear the message asking to call back with the number shown, then the call ends. No lead.
- [ ] **1.11 ARRÊT.** The customer texts « ARRÊT ».
  - [ ] French confirmation, the lead is closed as incomplete, and later calls from that phone get no texts.
- [ ] **1.12 Long voicemail (about 1.5 min).** The transcript is complete and the analysis still works. It stops at 2 minutes.

## 2. Your greeting in your own voice

- [ ] **2.1** « Mon numéro » → record with your voice. Your cell rings from the Twilio number. Press 1, record after the beep, press # or hang up.
  - [ ] The page shows « enregistré » within about 15 seconds, and the player plays it.
- [ ] **2.2** Don't answer the greeting call. It's forwarded back to the Twilio number and ends quietly: no lead, no text.
- [ ] **2.3** Answer but don't press 1. The call ends and nothing is saved.
- [ ] **2.4** A customer call now plays your recording (test 1.2 again).
- [ ] **2.5** Record again: the new one replaces the old one. Delete it: callers hear the built-in voice again.

## 3. Leads you add yourself

- [ ] **3.1 « + » → Manuellement.** Fill in the form and save. The lead is « Contactée », with no text sent to the customer.
- [ ] **3.2 « + » → Par la voix**, on the computer first (Chrome): dictate, « Remplir la demande », check the fields, save. On a phone, it needs HTTPS (see `voice-lead-creation.md`, question 4).
- [ ] **3.3 Edit** a lead from a call: change the name and the area. The changes stay after a reload.
- [ ] **3.4 By text, all at once.** From your cell, text the Twilio number: « Marie à Laval, fuite sous l'évier, 514 555-1234, rappeler demain matin ».
  - [ ] You get a confirmation with the link, and the lead is in the dashboard.
- [ ] **3.5 By text, in two parts.**
  - « Jean, toiture à Terrebonne » → it asks for the number.
  - « 450 555-9876 » → the lead is created with everything.
- [ ] **3.6 By phone.** Call your Twilio number **from your cell**. You hear « Après le bip, dictez votre demande ». Dictate a lead with a number and hang up.
  - [ ] Confirmation text, lead created. The dictation recording is deleted at Twilio (Console → Monitor → Recordings).
- [ ] **3.7 Unclear text.** Text « allo ». You get the help message and no lead.

## 4. End-of-day reminder

- [ ] **4.1** Set today's closing time to a few minutes from now (Paramètres → heures). Within a minute after it, your cell gets the reminder. Answering it with details creates a lead (same as 3.4).
- [ ] **4.2** Only one per day: no second text later the same day.
- [ ] **4.3** Add a lead yourself before closing time: no reminder that day.
- [ ] **4.4** Turn the reminder off in Paramètres: none the next day.

## 5. The rest still works

- [ ] Dashboard: search, status tabs, « Charger plus », status change and delete (deleting a lead from a call also deletes its recording at Twilio).
- [ ] Delete a test account that has a number and a recorded greeting: the number and both recordings are gone from Twilio.

## After testing

- [ ] Put the transcription result (quality on Quebec French, any problem with live transcription during the voicemail) in `voicemail-and-sms-only.md` → "Transcription without Deepgram".
- [ ] Put the cost of a real lead in `docs/decisions/ai-model.md` (Anthropic console usage + Twilio call, transcription and SMS).
- [ ] Tick step 14 in `voice-lead-creation.md`.
