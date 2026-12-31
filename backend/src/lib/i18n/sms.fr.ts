// Every fixed text sent by SMS or read on the phone, in Quebec French.
// Kept here (not inline) so English can be added later.
import type {
  LeadFitIssue,
  LeadFlag,
  LeadUrgency,
} from '../../contracts/lead.js'
import { formatPhone } from '../phone.js'

type Business = { businessName: string }

export type SummaryLead = {
  callerPhone: string
  callerName: string | null
  address: string | null
  jobDescription: string | null
  callbackTime: string | null
  urgent: boolean
  urgency: LeadUrgency | null
  serviceName: string | null
  fitIssue: LeadFitIssue | null
  flags: LeadFlag[]
  openQuestions: string[]
  safetyFlag: boolean
  intakeStatus: 'in_progress' | 'completed' | 'abandoned'
}

// In the summary title. this_week and flexible need no flag.
const URGENCY_FLAGS: Partial<Record<LeadUrgency, string>> = {
  emergency: 'URGENCE',
  today: "URGENT (aujourd'hui)",
}

const FIT_NOTES: Record<LeadFitIssue, string> = {
  outside_area: 'hors de votre secteur',
  service_not_offered: 'service non offert',
}

const FLAG_NOTES: Record<LeadFlag, string> = {
  off_topic: 'hors sujet',
  abusive: 'propos abusifs',
}

const JOB_PREVIEW_MAX = 100

const NOT_GIVEN = 'non précisé'

export type MissingDetail =
  'callerName' | 'address' | 'jobDescription' | 'callbackTime'

const MISSING_LABELS: Record<MissingDetail, string> = {
  callerName: 'votre nom',
  address: 'votre secteur',
  jobDescription: 'la raison des travaux',
  callbackTime: 'le meilleur moment pour vous rappeler',
}

// Same details, said to the handyman about his customer.
const OWNER_LABELS: Record<MissingDetail, string> = {
  callerName: 'le nom',
  address: 'le secteur',
  jobDescription: 'les travaux',
  callbackTime: 'le moment du rappel',
}

function shorten(text: string): string {
  return text.length > JOB_PREVIEW_MAX
    ? `${text.slice(0, JOB_PREVIEW_MAX - 1).trimEnd()}…`
    : text
}

// ["a", "b", "c"] → "a, b et c"
function listFr(items: string[]): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`
}

export const smsFr = {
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

  // Sent once when the job or the area may not be his: the lead is kept.
  fitNotice: ({ businessName }: Business) =>
    `Je note votre demande. ${businessName} vous confirmera si ce type de travaux et votre secteur font partie de ses services.`,

  // Sent instead of a reply the checks refused twice.
  safeReply: ({ businessName }: Business) =>
    `Merci, je transmets votre message à ${businessName}, qui pourra vous répondre directement.`,

  // Same, when the refused reply quoted a price he never entered.
  priceLater: ({ businessName }: Business) =>
    `Pour le prix, ${businessName} pourra vous en parler quand il vous rappellera.`,

  // Asked once when the city is not in the official list.
  unknownArea:
    'Merci! Je ne reconnais pas ce secteur. Dans quelle ville se trouvent les travaux?',

  // Asked once when the callback time is past or doesn't exist.
  impossibleTime:
    'Merci! Ce moment est déjà passé ou ne semble pas possible. Quel jour et à quelle heure peut-on vous rappeler?',

  // --- To the handyman, when he adds a lead by text or phone ---

  ownerLeadSaved: (input: {
    created: boolean
    lead: Pick<SummaryLead, MissingDetail | 'callerPhone'>
    missing: MissingDetail[]
    toCheck: MissingDetail[]
    leadUrl: string
  }) => {
    const { lead } = input
    const details = [
      lead.callerName,
      formatPhone(lead.callerPhone),
      lead.address,
      lead.jobDescription && shorten(lead.jobDescription),
      lead.callbackTime && `rappel ${lead.callbackTime}`,
    ].filter(Boolean)
    const names = (keys: MissingDetail[]) =>
      listFr(keys.map((key) => OWNER_LABELS[key]))
    return [
      `${input.created ? 'Demande créée' : 'Demande mise à jour'} : ${details.join(', ')}.`,
      input.toCheck.length > 0 ? `À vérifier : ${names(input.toCheck)}.` : null,
      input.missing.length > 0
        ? `Il manque : ${names(input.missing)}. Répondez à ce texto pour compléter.`
        : null,
      `Modifier : ${input.leadUrl}`,
    ]
      .filter((line) => line !== null)
      .join('\n')
  },

  ownerNeedsPhone: 'Quel est le numéro de téléphone du client?',

  ownerHelp:
    'Pour ajouter une demande, textez-moi le nom du client, son numéro, son secteur et les travaux.',

  ownerUnreadable: (newLeadUrl: string) =>
    `Je n'ai pas pu lire votre demande. Ajoutez-la ici : ${newLeadUrl}`,

  ownerDictation: 'Après le bip, dictez votre demande, puis raccrochez.',

  dailyReminder:
    "Avez-vous répondu à des appels aujourd'hui? Répondez à ce texto avec les détails (nom, numéro, secteur, travaux) pour créer une demande.",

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
    const urgency =
      (lead.urgency && URGENCY_FLAGS[lead.urgency]) ??
      (lead.urgent ? 'URGENT' : null)
    const flags = [
      urgency,
      lead.safetyFlag ? '⚠️ 911 mentionné' : null,
      ...lead.flags.map((flag) => `(${FLAG_NOTES[flag]})`),
    ].filter(Boolean)
    const title =
      lead.intakeStatus === 'abandoned'
        ? 'Nouvelle demande (incomplète)'
        : 'Nouvelle demande'
    return [
      flags.length > 0 ? `${title} — ${flags.join(' ')}` : title,
      `Nom : ${lead.callerName ?? NOT_GIVEN} · Secteur : ${lead.address ?? NOT_GIVEN}`,
      `Travaux : ${lead.jobDescription ?? NOT_GIVEN}`,
      lead.serviceName ? `Service : ${lead.serviceName}` : null,
      `Rappel : ${lead.callbackTime ?? NOT_GIVEN}`,
      lead.fitIssue ? `À noter : ${FIT_NOTES[lead.fitIssue]}` : null,
      lead.openQuestions.length > 0
        ? `Questions : ${lead.openQuestions.join(' · ')}`
        : null,
      `Tél. : ${formatPhone(lead.callerPhone)}`,
      leadUrl ? `Message vocal : ${leadUrl}` : null,
    ]
      .filter((line) => line !== null)
      .join('\n')
  },

  newVoicemail: (callerPhone: string, leadUrl: string) =>
    `Nouveau message vocal de ${formatPhone(callerPhone)} : ${leadUrl}`,
}
