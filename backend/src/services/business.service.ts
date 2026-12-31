// The business's services and answers, and the whole profile the assistant
// reads. Always the logged-in user's organization.
import { and, asc, eq, inArray, notInArray } from 'drizzle-orm'
import type {
  BusinessFaqsResponse,
  BusinessServicesResponse,
  PutBusinessFaqsInput,
  PutBusinessServicesInput,
} from '../contracts/business.js'
import { db } from '../db/index.js'
import {
  businessFaq,
  businessHours,
  businessService,
  membership,
  organization,
  user,
} from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { toHHMM } from '../lib/time.js'
import type { BusinessProfile } from './business-profile.js'
import { transcriptionHints } from './transcript-rules.js'

type Executor = Pick<typeof db, 'select'>

function selectServices(executor: Executor, orgId: string) {
  return executor
    .select({
      id: businessService.id,
      name: businessService.name,
      offered: businessService.offered,
      priceMin: businessService.priceMin,
      priceMax: businessService.priceMax,
      priceUnit: businessService.priceUnit,
      note: businessService.note,
    })
    .from(businessService)
    .where(eq(businessService.organizationId, orgId))
    .orderBy(asc(businessService.sortOrder))
}

function selectFaqs(executor: Executor, orgId: string) {
  return executor
    .select({
      id: businessFaq.id,
      question: businessFaq.question,
      answer: businessFaq.answer,
    })
    .from(businessFaq)
    .where(eq(businessFaq.organizationId, orgId))
    .orderBy(asc(businessFaq.sortOrder))
}

export async function listServices(
  orgId: string,
): Promise<BusinessServicesResponse> {
  return { services: await selectServices(db, orgId) }
}

// Rows keep their id, so the leads linked to a service stay linked. A row
// left out is deleted (its leads keep the job, without the link).
export async function putServices(
  orgId: string,
  input: PutBusinessServicesInput,
): Promise<BusinessServicesResponse> {
  return db.transaction(async (tx) => {
    const sentIds = input.services
      .map((service) => service.id)
      .filter((id) => id !== undefined)
    if (new Set(sentIds).size !== sentIds.length) {
      throw new HttpError(400, 'Each service can only appear once')
    }
    if (sentIds.length > 0) {
      const owned = await tx
        .select({ id: businessService.id })
        .from(businessService)
        .where(
          and(
            eq(businessService.organizationId, orgId),
            inArray(businessService.id, sentIds),
          ),
        )
      // Another business's id, or one already deleted.
      if (owned.length !== sentIds.length) {
        throw new HttpError(400, 'Unknown service')
      }
    }
    await tx
      .delete(businessService)
      .where(
        and(
          eq(businessService.organizationId, orgId),
          ...(sentIds.length > 0
            ? [notInArray(businessService.id, sentIds)]
            : []),
        ),
      )
    for (const [sortOrder, { id, ...fields }] of input.services.entries()) {
      if (id) {
        await tx
          .update(businessService)
          .set({ ...fields, sortOrder })
          .where(
            and(
              eq(businessService.id, id),
              eq(businessService.organizationId, orgId),
            ),
          )
      } else {
        await tx
          .insert(businessService)
          .values({ ...fields, sortOrder, organizationId: orgId })
      }
    }
    return { services: await selectServices(tx, orgId) }
  })
}

export async function listFaqs(orgId: string): Promise<BusinessFaqsResponse> {
  return { faqs: await selectFaqs(db, orgId) }
}

export async function putFaqs(
  orgId: string,
  input: PutBusinessFaqsInput,
): Promise<BusinessFaqsResponse> {
  return db.transaction(async (tx) => {
    await tx.delete(businessFaq).where(eq(businessFaq.organizationId, orgId))
    if (input.faqs.length > 0) {
      await tx.insert(businessFaq).values(
        input.faqs.map((faq, sortOrder) => ({
          ...faq,
          sortOrder,
          organizationId: orgId,
        })),
      )
    }
    return { faqs: await selectFaqs(tx, orgId) }
  })
}

// Everything the assistant reads about the business, for one conversation.
export async function loadBusinessProfile(
  executor: Executor,
  orgId: string,
): Promise<BusinessProfile> {
  const [org] = await executor
    .select({
      trade: organization.trade,
      description: organization.description,
      website: organization.website,
      serviceCities: organization.serviceCities,
      acceptsEmergencies: organization.acceptsEmergencies,
    })
    .from(organization)
    .where(eq(organization.id, orgId))
  if (!org) throw new HttpError(404, 'No organization')
  // One after the other: a transaction runs one query at a time.
  const services = await selectServices(executor, orgId)
  const faqs = await selectFaqs(executor, orgId)
  return { ...org, services, faqs }
}

// Callers often ask for the owner by name: « Gabrielle Souligny » → Gabrielle.
export async function ownerFirstName(
  executor: Executor,
  orgId: string,
): Promise<string | null> {
  const [owner] = await executor
    .select({ name: user.name })
    .from(membership)
    .innerJoin(user, eq(user.id, membership.userId))
    .where(
      and(eq(membership.organizationId, orgId), eq(membership.role, 'owner')),
    )
    .limit(1)
  return owner?.name.trim().split(/\s+/)[0] || null
}

// The words the voicemail transcription should expect for this business.
export async function loadTranscriptionHints(
  executor: Executor,
  orgId: string,
  businessName: string,
): Promise<string> {
  const profile = await loadBusinessProfile(executor, orgId)
  return transcriptionHints(
    {
      businessName,
      ownerFirstName: await ownerFirstName(executor, orgId),
      trade: profile.trade,
      services: profile.services,
      serviceCities: profile.serviceCities,
    },
    smsFr.transcriptionHints,
  )
}

const DAY_NAMES = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']

// For the assistant: « lun 08:00–17:00, mar 08:00–17:00 ».
export async function describeHours(
  executor: Executor,
  orgId: string,
): Promise<string> {
  const rows = await executor
    .select()
    .from(businessHours)
    .where(eq(businessHours.organizationId, orgId))
    .orderBy(asc(businessHours.dayOfWeek))
  if (rows.length === 0) return 'non précisées'
  return rows
    .map(
      (h) =>
        `${DAY_NAMES[h.dayOfWeek - 1]} ${toHHMM(h.opensAt)}–${toHHMM(h.closesAt)}`,
    )
    .join(', ')
}
