// Every fixed text sent by SMS or read on the phone, in Quebec French.
// Kept here (not inline) so English can be added later.
import { formatPhone } from '../phone.js'

type Business = { businessName: string }

export type SummaryLead = {
  callerPhone: string
  callerName: string | null
  address: string | null
  jobDescription: string | null
  callbackTime: string | null
  urgent: boolean
  safetyFlag: boolean
  intakeStatus: 'in_progress' | 'completed' | 'abandoned'
}

const NOT_GIVEN = 'non précisé'

export type MissingDetail =
  'callerName' | 'address' | 'jobDescription' | 'callbackTime'

const MISSING_LABELS: Record<MissingDetail, string> = {
  callerName: 'votre nom',
  address: 'votre secteur',
  jobDescription: 'la raison des travaux',
  callbackTime: 'le meilleur moment pour vous rappeler',
}

// ["a", "b", "c"] → "a, b et c"
function listFr(items: string[]): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`
}

export const smsFr = {
  // Fixed wording (not editable by the user): it asks for consent. Kept short:
  // the caller already waited while the handyman's cell rang.
  recordingNotice:
    "Cet appel peut être enregistré et traité de façon automatisée afin d'assurer le suivi de votre demande. Pour refuser, appuyez sur le 9.",

  defaultVoicemailGreeting: ({ businessName }: Business) =>
    `${businessName} n'a pas pu répondre à votre appel. Après le bip, dites votre nom, votre secteur, la raison des travaux et le meilleur moment pour vous rappeler.`,

  // Words the transcription should expect (never heard by anyone).
  transcriptionHints:
    'Laval, Montréal, Longueuil, Québec, Gatineau, Sherbrooke, Terrebonne, Brossard, Trois-Rivières, Repentigny, Saint-Jérôme, Saint-Hubert, plombier, robinet, toilette, chauffe-eau, prise électrique, fuite, plancher, toiture, peinture, rappelez-moi',

  // The call where the handyman records his own greeting.
  greetingIntro:
    "Bonjour. Pour enregistrer votre message d'accueil, appuyez sur le 1.",
  greetingInstructions:
    'Après le bip, dites votre message, puis appuyez sur le carré.',
  greetingSaved: "Merci. Votre message d'accueil est enregistré. Au revoir.",

  // The caller refused the recording, so there is no voicemail either.
  missedWithoutVoicemail: ({ businessName }: Business) =>
    `${businessName} n'a pas pu répondre à votre appel. Nous vous enverrons un texto pour prendre les détails de votre demande. Merci, au revoir.`,

  // Hidden caller ID: we can't text back.
  missedHiddenNumber: ({ businessName }: Business) =>
    `${businessName} n'a pas pu répondre à votre appel. Comme votre numéro est masqué, nous ne pouvons pas vous texter. Veuillez rappeler en affichant votre numéro. Merci, au revoir.`,

  firstMessage: ({ businessName }: Business) =>
    `Bonjour, ici l'assistant automatisé de ${businessName}. Nous n'avons pas pu répondre à votre appel. Je peux prendre les détails de votre demande par texto : quel est votre nom, votre secteur et la raison des travaux? Répondez ARRÊT pour ne plus recevoir de messages.`,

  // After a voicemail: asks only for what the caller didn't say.
  missingDetails: ({
    businessName,
    missing,
  }: Business & { missing: MissingDetail[] }) =>
    `Bonjour, ici l'assistant automatisé de ${businessName}. Merci pour votre message vocal. Il nous manque ${listFr(missing.map((key) => MISSING_LABELS[key]))}. Pouvez-vous nous répondre par texto? Répondez ARRÊT pour ne plus recevoir de messages.`,

  // Added before the first AI reply when the caller texted without calling.
  aiNotice: ({ businessName }: Business) =>
    `Ici l'assistant automatisé de ${businessName} (répondez ARRÊT pour ne plus recevoir de messages).`,

  // Asked once when the city is not in the official list.
  unknownArea:
    'Merci! Je ne reconnais pas ce secteur. Dans quelle ville se trouvent les travaux?',

  // Asked once when the callback time is past or doesn't exist.
  impossibleTime:
    'Merci! Ce moment est déjà passé ou ne semble pas possible. Quel jour et à quelle heure peut-on vous rappeler?',

  emergencyPrefix: "S'il s'agit d'une urgence, appelez le 911 immédiatement.",

  optOutConfirmation: ({ businessName }: Business) =>
    `Vous ne recevrez plus de messages de ${businessName}.`,

  closing: ({ businessName }: Business) =>
    `Merci! Votre demande a été transmise à ${businessName}, qui vous rappellera dès que possible.`,

  alreadyForwarded: ({ businessName }: Business) =>
    `Votre message a été transmis à ${businessName}.`,

  aiFallback: ({ businessName }: Business) =>
    `Merci, votre message a bien été reçu. ${businessName} vous rappellera dès que possible.`,

  verificationCode: (code: string) =>
    `Votre code de vérification : ${code}. Il expire dans 10 minutes.`,

  leadSummary: (lead: SummaryLead, leadUrl: string | null) => {
    const flags = [
      lead.urgent ? 'URGENT' : null,
      lead.safetyFlag ? '⚠️ 911 mentionné' : null,
    ].filter(Boolean)
    const title =
      lead.intakeStatus === 'abandoned'
        ? 'Nouvelle demande (incomplète)'
        : 'Nouvelle demande'
    return [
      flags.length > 0 ? `${title} — ${flags.join(' ')}` : title,
      `Nom : ${lead.callerName ?? NOT_GIVEN} · Secteur : ${lead.address ?? NOT_GIVEN}`,
      `Travaux : ${lead.jobDescription ?? NOT_GIVEN}`,
      `Rappel : ${lead.callbackTime ?? NOT_GIVEN}`,
      `Tél. : ${formatPhone(lead.callerPhone)}`,
      leadUrl ? `Message vocal : ${leadUrl}` : null,
    ]
      .filter((line) => line !== null)
      .join('\n')
  },

  newVoicemail: (callerPhone: string, leadUrl: string) =>
    `Nouveau message vocal de ${formatPhone(callerPhone)} : ${leadUrl}`,
}
