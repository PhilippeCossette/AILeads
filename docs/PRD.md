# Product spec (PRD)

Working name: **AiLeads** (final name not decided).

## Problem
Handymen and other small trades are often on a job site and can't answer the phone. When a new customer calls and nobody picks up, they usually just call the next handyman on the list, so the job is lost. Handymen need every missed call answered right away and turned into a lead they can act on later.

## Users
- Main user: small business owner (solo handyman / tradesperson) who pays, logs in and receives the lead alerts.
- Secondary user: none in v1. The callers only interact by SMS; they have no account or UI.

## Market and language
- **Quebec first, French only at launch.** Users and their customers are francophone Quebecers. English and the rest of Canada come later.
- **Everything the user sees is in French (Quebec):** the web app, emails, the AI's SMS conversation with callers and the alerts to the handyman. Write natural Quebec French (e.g. "courriel", "texto"), and address customers as "vous" (the formal form).
- **Ready for English later:** keep every user-facing string in translation files or modules (no hard-coded text in components or SMS code), so English can be added without rewrites. Store each user's language (`fr` by default).
- Canadian phone numbers (Quebec area codes: 514, 438, 450, 579, 418, 581, 819, 873, 367…), CAD, Eastern time (America/Toronto), Quebec address format.
- Code, docs and identifiers stay in English.

## How it works
1. The handyman keeps his own phone number. During onboarding he sets up carrier call forwarding ("forward when no answer / busy") to his Twilio number; the app shows him the setup code.
2. A customer calls and he doesn't answer. The call forwards to Twilio. (Current flow in detail: `docs/plans/voicemail-and-sms-only.md`.)
3. Within a minute, Twilio texts the caller in French. The first SMS says it's an automated assistant and how to opt out, e.g. « Bonjour, ici l'assistant automatisé de {nom}. Il est sur un chantier et n'a pas pu répondre. Je peux prendre les détails de votre demande par texto. Répondez ARRÊT pour ne plus recevoir de messages. »
4. An AI SMS conversation (Claude) collects the job details (see feature 1).
5. The handyman gets an SMS summary of the lead. Urgent jobs also trigger repeated alerts (see feature 2).

## Core features (v1 only, max 5)
1. **AI SMS intake.** After a missed call, the AI texts the caller and collects their name, address/area, what the job is, how urgent it is, and the best time to call back.
   - **Urgency:** the AI flags a job as urgent from the description (leak, flooding, no heat, lockout…), and the caller can also say it's urgent.
   - **Safety keywords:** if the caller mentions danger (fire, sparks, smoke, gas smell, carbon monoxide, electrical shock, injury… in French: feu, étincelles, fumée, odeur de gaz, monoxyde, choc électrique, blessé…), the next SMS starts with « S'il s'agit d'une urgence, appelez le 911 immédiatement. » The lead is also flagged urgent. The keyword check runs in code before the AI, so the warning doesn't depend on the AI.
   - **Opt-out:** ARRÊT / STOP (any case) stops all messages to that number (CASL).
2. **Lead summary + urgent alerts to the handyman.** He gets an SMS summary of each lead (name, address, job, urgency, callback time). For urgent leads he gets an SMS plus an automated Twilio voice call, repeated until he acknowledges (e.g. replies "OK").
3. **Web dashboard of leads.** A mobile-friendly list of missed calls and leads, showing the SMS conversation and a status (new / contacted / won / lost). It shows this month's usage and the usage banners (see Pricing). He can edit any lead and add his own (calls he answered, people he met): « + » button with a form or dictation, or a text or call to his Twilio number from his verified cell. One text at closing time reminds him (can be turned off). Leads he adds don't count toward the monthly limit. Details: `docs/plans/voice-lead-creation.md`.
4. **Custom greeting and hours.** He sets his name and business name, the first text message, the services he offers, and his working hours (e.g. different wording after hours).
5. **Self-serve signup and billing.** Sign up (Better Auth), start a 7-day trial with a card (Stripe), get a Twilio number, then follow the call-forwarding setup guide. Upgrading is one click (Stripe Checkout / Billing Portal) and takes effect immediately.

## Not in v1
- Teams or multiple users per account (no employees, no dispatching)
- Calendar booking (the handyman calls the customer back himself)
- Quotes, invoices or taking payments from customers
- Native mobile app (web dashboard only, mobile-friendly)
- English UI and SMS (planned later; v1 is built so it can be added)

## Pricing
Prices are in **CAD, before taxes**. Stripe Tax collects GST (5%) and QST (9.975%) on top.

| Plan | Price | Leads / month |
|---|---|---|
| Base | $49 / month | 100 |
| Pro | $89 / month | 300 |

- **7-day free trial, card required at signup.** The card is charged on day 8 unless he cancels.
- Each plan includes one Twilio number. A **lead** is one missed-call conversation; the SMS and urgent calls inside it are included.
- Usage resets every billing period. Upgrading prorates through Stripe and unlocks right away.

### Usage limits
| Usage | What happens |
|---|---|
| 80% | Email + dashboard banner: « Vous avez utilisé 80 % de vos demandes ce mois-ci. » |
| 100% | Another email + banner with an **Upgrade** button. Service keeps working. |
| 100–120% (grace) | Still works fully, so nothing breaks in the middle of his day. |
| 120% | AI text-back pauses. Banner: « Limite atteinte. Passez au forfait Pro ou attendez le {date de renouvellement}. » Missed calls still get **one fixed French SMS** (e.g. « {nom} est sur un chantier et vous rappellera dès que possible. »), with no AI conversation and no summary. |

## Success =
- Every missed call gets an SMS reply within **1 minute**, 24/7.
- The handyman gets a usable lead summary (name, address, job, urgency) within **5 minutes** of the caller's replies.
- A handyman can sign up, pay, set up call forwarding and get his first lead **without help**.

## Decisions
- **AI:** Claude (Anthropic) runs the SMS conversation, using a fast, low-cost model. Record the exact model and cost per lead in `docs/decisions/` when it's built.
- **Hosting:** Canadian regions where possible (database, servers). Any service that stores data outside Quebec (e.g. AI provider, Twilio) is listed in the privacy policy, with a Law 25 transfer assessment.
- **Data retention:** callers' leads and SMS are deleted automatically after **12 months**. The handyman can delete them sooner.
- **Privacy officer (Law 25):** the founder. Their name and contact go in the French privacy policy.
- **AI notice:** the first SMS always says it's an automated assistant and how to opt out (ARRÊT).

## Open questions
- Check which services have a Canadian region (Neon, the backend host, Twilio data storage, Anthropic) and pick providers.
- Twilio rules for Canadian SMS numbers (registration, throughput) before launch.
- Exact first-SMS and alert wording: write it in Quebec French and test it with real handymen.
- Legal review by a Quebec lawyer before launch: the privacy policy and terms in French (Law 25, Bill 96), CASL opt-out handling, and the 911 warning. The warning helps, but it isn't full protection from liability.
