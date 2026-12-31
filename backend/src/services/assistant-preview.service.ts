// « Tester mon assistant »: the owner plays a client. Runs the same AI turn,
// reply checks and rules as a real conversation, but sends and saves nothing.
import { eq } from 'drizzle-orm'
import type {
  AssistantFirstMessageResponse,
  AssistantPreviewInput,
  AssistantPreviewResponse,
} from '../contracts/assistant.js'
import { db } from '../db/index.js'
import { organization, phoneNumber } from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { createRateLimit } from '../lib/rate-limit.js'
import { mentionsDanger } from '../lib/safety.js'
import { localDateTime } from '../lib/time.js'
import { describeHours, loadBusinessProfile } from './business.service.js'
import { runGuardedIntakeTurn } from './intake-ai.service.js'
import type { ConversationMessage } from './intake-ai.service.js'
import { planTurn } from './intake-turn.js'
import type { LeadFields } from './intake-turn.js'

const allowPreview = createRateLimit({ max: 30, windowMs: 60 * 60_000 })

// A new lead: nothing known yet. The AI reads the whole conversation again.
const NEW_LEAD: LeadFields = {
  callerName: null,
  address: null,
  jobDescription: null,
  callbackTime: null,
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  urgent: false,
  serviceId: null,
  fitIssue: null,
  flags: [],
  openQuestions: [],
  safetyFlag: false,
  aiTurns: 0,
}

async function loadOrg(orgId: string) {
  const [org] = await db
    .select({
      name: organization.name,
      timezone: organization.timezone,
      number: phoneNumber.e164,
    })
    .from(organization)
    .leftJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(eq(organization.id, orgId))
  if (!org) throw new HttpError(404, 'No organization')
  return org
}

export async function getFirstMessage(
  orgId: string,
): Promise<AssistantFirstMessageResponse> {
  const org = await loadOrg(orgId)
  return { firstMessage: smsFr.firstMessage({ businessName: org.name }) }
}

export async function previewTurn(
  orgId: string,
  input: AssistantPreviewInput,
): Promise<AssistantPreviewResponse> {
  if (!allowPreview(orgId)) throw new HttpError(429, 'Too many previews')
  const org = await loadOrg(orgId)
  const business = { businessName: org.name }
  const firstMessage = smsFr.firstMessage(business)
  // As after a missed call: our first SMS, then the conversation.
  const history: ConversationMessage[] = [
    { direction: 'outbound', body: firstMessage },
    ...input.messages,
  ]
  const lastOutbound = history.map((m) => m.direction).lastIndexOf('outbound')
  const unanswered = history.slice(lastOutbound + 1)
  const profile = await loadBusinessProfile(db, orgId)
  const localNow = localDateTime(org.timezone)
  const clientPhone = '+15145550100' // played by the owner; never texted

  const guarded = await runGuardedIntakeTurn(
    {
      businessName: org.name,
      localNow,
      businessHours: await describeHours(db, orgId),
      firstMessage,
      profile,
      known: {
        callerName: null,
        address: null,
        jobDescription: null,
        callbackTime: null,
        urgency: null,
      },
    },
    history,
    {
      services: profile.services,
      allowedPhones: org.number ? [org.number, clientPhone] : [clientPhone],
      website: profile.website,
      callerTexts: input.messages
        .filter((m) => m.direction === 'inbound')
        .map((m) => m.body),
    },
  )
  const { body, closing, fields } = planTurn({
    businessName: org.name,
    profile,
    current: NEW_LEAD,
    turn: guarded?.turn ?? null,
    danger: unanswered.some((m) => mentionsDanger(m.body)),
    textedIn: false,
    timezone: org.timezone,
    localNow,
    alreadySent: history
      .filter((m) => m.direction === 'outbound')
      .map((m) => m.body),
  })
  return {
    reply: body,
    closing,
    fields: {
      callerName: fields.callerName,
      address: fields.address,
      jobDescription: fields.jobDescription,
      callbackTime: fields.callbackTime,
      urgency: fields.urgency,
      serviceName:
        profile.services.find((s) => s.id === fields.serviceId)?.name ?? null,
      fitIssue: fields.fitIssue,
      flags: fields.flags,
      openQuestions: fields.openQuestions,
    },
  }
}
