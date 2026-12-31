import { and, asc, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import type { MeResponse } from '../contracts/me.js'
import type {
  BusinessHoursEntry,
  CreateOrganizationInput,
  MembershipRole,
  OrganizationResponse,
  UpdateOrganizationInput,
} from '../contracts/organization.js'
import { db } from '../db/index.js'
import {
  businessHours,
  lead,
  membership,
  organization,
  phoneNumber,
  user,
} from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'
import { toHHMM } from '../lib/time.js'
import * as twilioService from './twilio.service.js'

// What requireOrg puts on the request: the logged-in user's organization + role.
export type OrgContext = { id: string; name: string; role: MembershipRole }

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

// v1: a user has at most one membership.
export async function getMembershipForUser(
  userId: string,
): Promise<OrgContext | null> {
  const [row] = await db
    .select({
      id: organization.id,
      name: organization.name,
      role: membership.role,
    })
    .from(membership)
    .innerJoin(organization, eq(membership.organizationId, organization.id))
    .where(eq(membership.userId, userId))
    .limit(1)
  return row ?? null
}

// /api/me: the membership plus whether the setup wizard is finished.
export async function getMeOrganization(
  userId: string,
): Promise<MeResponse['organization']> {
  const [row] = await db
    .select({
      id: organization.id,
      name: organization.name,
      role: membership.role,
      onboardingCompletedAt: organization.onboardingCompletedAt,
    })
    .from(membership)
    .innerJoin(organization, eq(membership.organizationId, organization.id))
    .where(eq(membership.userId, userId))
    .limit(1)
  if (!row) return null
  const { onboardingCompletedAt, ...org } = row
  return { ...org, onboardingCompleted: onboardingCompletedAt !== null }
}

async function loadOrganization(
  executor: Tx | typeof db,
  orgId: string,
  role: MembershipRole,
): Promise<OrganizationResponse> {
  const [org] = await executor
    .select()
    .from(organization)
    .where(eq(organization.id, orgId))
  if (!org) throw new HttpError(404, 'No organization')
  const hours = await executor
    .select()
    .from(businessHours)
    .where(eq(businessHours.organizationId, orgId))
    .orderBy(asc(businessHours.dayOfWeek))
  return {
    id: org.id,
    name: org.name,
    timezone: org.timezone,
    plan: org.plan,
    role,
    dailyReminder: org.dailyReminder,
    phoneSetup: org.phoneSetup,
    onboardingCompletedAt: org.onboardingCompletedAt?.toISOString() ?? null,
    trade: org.trade,
    website: org.website,
    description: org.description,
    serviceCities: org.serviceCities,
    acceptsEmergencies: org.acceptsEmergencies,
    hours: hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      opensAt: toHHMM(h.opensAt),
      closesAt: toHHMM(h.closesAt),
    })),
  }
}

async function replaceHours(
  tx: Tx,
  orgId: string,
  hours: BusinessHoursEntry[],
): Promise<void> {
  await tx.delete(businessHours).where(eq(businessHours.organizationId, orgId))
  if (hours.length > 0) {
    await tx
      .insert(businessHours)
      .values(hours.map((h) => ({ ...h, organizationId: orgId })))
  }
}

export function getOrganization(
  org: OrgContext,
): Promise<OrganizationResponse> {
  return loadOrganization(db, org.id, org.role)
}

// Onboarding: org + owner membership + hours, all or nothing.
export function createOrganization(
  userId: string,
  input: CreateOrganizationInput,
): Promise<OrganizationResponse> {
  return db.transaction(async (tx) => {
    // Lock the user row so two parallel submits can't create two organizations.
    await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, userId))
      .for('update')
    const [existing] = await tx
      .select({ id: membership.id })
      .from(membership)
      .where(eq(membership.userId, userId))
      .limit(1)
    if (existing) throw new HttpError(409, 'Organization already exists')

    const [org] = await tx
      .insert(organization)
      // The wizard goes on after this step (the column defaults to now()).
      .values({
        name: input.name,
        timezone: input.timezone,
        trade: input.trade,
        onboardingCompletedAt: null,
      })
      .returning({ id: organization.id })
    if (!org) throw new Error('Organization insert returned no row')
    await tx
      .insert(membership)
      .values({ userId, organizationId: org.id, role: 'owner' })
    await replaceHours(tx, org.id, input.hours)
    return loadOrganization(tx, org.id, 'owner')
  })
}

export function updateOrganization(
  org: OrgContext,
  input: UpdateOrganizationInput,
): Promise<OrganizationResponse> {
  return db.transaction(async (tx) => {
    const { hours, ...fields } = input
    if (Object.values(fields).some((value) => value !== undefined)) {
      await tx
        .update(organization)
        // Drizzle skips undefined fields.
        .set({
          name: fields.name,
          dailyReminder: fields.dailyReminder,
          phoneSetup: fields.phoneSetup,
          timezone: fields.timezone,
          trade: fields.trade,
          website: fields.website,
          description: fields.description,
          serviceCities: fields.serviceCities,
          acceptsEmergencies: fields.acceptsEmergencies,
        })
        .where(eq(organization.id, org.id))
    }
    if (hours !== undefined) {
      await replaceHours(tx, org.id, hours)
    }
    return loadOrganization(tx, org.id, org.role)
  })
}

// End of the setup wizard. Calling it again keeps the first date.
export async function completeOnboarding(
  org: OrgContext,
): Promise<OrganizationResponse> {
  await db
    .update(organization)
    .set({ onboardingCompletedAt: new Date() })
    .where(
      and(
        eq(organization.id, org.id),
        isNull(organization.onboardingCompletedAt),
      ),
    )
  return loadOrganization(db, org.id, org.role)
}

// Account deletion: remove organizations this user owns (memberships and
// hours cascade). Stripe/Twilio cleanup: see docs/reminders.
export async function deleteOwnedOrganizations(userId: string): Promise<void> {
  const owned = await db
    .select({ id: membership.organizationId })
    .from(membership)
    .where(and(eq(membership.userId, userId), eq(membership.role, 'owner')))
  const orgIds = owned.map((row) => row.id)
  if (orgIds.length === 0) return
  await releaseTwilioResources(orgIds)
  await db.delete(organization).where(inArray(organization.id, orgIds))
}

// Gives the Twilio numbers back and deletes recordings before the
// rows that point to them are deleted. Throws on failure, so the account is
// not deleted while we still pay for its number.
async function releaseTwilioResources(orgIds: string[]): Promise<void> {
  const recordings = await db
    .select({ sid: lead.voicemailRecordingSid })
    .from(lead)
    .where(
      and(
        inArray(lead.organizationId, orgIds),
        isNotNull(lead.voicemailRecordingSid),
      ),
    )
  const greetings = await db
    .select({ sid: organization.greetingRecordingSid })
    .from(organization)
    .where(inArray(organization.id, orgIds))
  for (const { sid } of [...recordings, ...greetings]) {
    if (sid) await twilioService.deleteRecording(sid)
  }
  const numbers = await db
    .select({ sid: phoneNumber.twilioSid })
    .from(phoneNumber)
    .where(inArray(phoneNumber.organizationId, orgIds))
  for (const { sid } of numbers) {
    await twilioService.releaseNumber(sid)
  }
}
