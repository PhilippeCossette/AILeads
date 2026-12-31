// Drizzle schema: the single source of truth for the database.
// Change it, then run `pnpm db:generate` and read the SQL.

// --- Better Auth tables (generated with `pnpm dlx auth generate`; keep in sync
// with the Better Auth config in src/lib/auth.ts) ---
import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_userId_idx').on(table.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index('account_userId_idx').on(table.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
)

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}))

// --- App tables ---

export const planEnum = pgEnum('plan', ['base', 'pro'])
export const membershipRoleEnum = pgEnum('membership_role', [
  'owner',
  'admin',
  'member',
])
// forward = customers call his cell, missed calls forward to the Twilio
// number. business_number = the Twilio number is the one he publishes.
export const phoneSetupEnum = pgEnum('phone_setup', [
  'forward',
  'business_number',
])

// How a service price is counted (null = not said).
export const priceUnitEnum = pgEnum('price_unit', ['job', 'hour', 'visit'])

// The business. Stripe fields stay null until the billing feature.
export const organization = pgTable('organization', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  timezone: text('timezone').notNull().default('America/Toronto'),
  stripeCustomerId: text('stripe_customer_id').unique(),
  plan: planEnum('plan'),
  // Handyman's cell for lead summaries (E.164). Only used once verified.
  alertPhone: text('alert_phone'),
  alertPhoneVerifiedAt: timestamp('alert_phone_verified_at', {
    withTimezone: true,
  }),
  // Typed voicemail greeting read by Twilio. Null = default from i18n.
  voicemailGreeting: text('voicemail_greeting'),
  // Greeting in his own voice (Twilio recording). Wins over the typed one.
  greetingRecordingSid: text('greeting_recording_sid'),
  // Unguessable id of the public URL Twilio plays it from. New per recording.
  greetingAudioId: uuid('greeting_audio_id').unique(),
  // End-of-day SMS asking for the calls he answered himself.
  dailyReminder: boolean('daily_reminder').notNull().default(true),
  // Local day it last went out, so it is sent once a day at most.
  reminderSentOn: date('reminder_sent_on'),
  // Chosen during onboarding or in settings. Null = not chosen yet.
  phoneSetup: phoneSetupEnum('phone_setup'),
  // Null while the setup wizard is open. The default only fills the rows
  // that existed when the column was added; createOrganization inserts null.
  onboardingCompletedAt: timestamp('onboarding_completed_at', {
    withTimezone: true,
  }).defaultNow(),
  // --- What the assistant knows about the business (owner-written) ---
  website: text('website'),
  trade: text('trade'),
  description: text('description'),
  // Official municipality names. Empty = all of Quebec.
  serviceCities: text('service_cities').array().notNull().default([]),
  acceptsEmergencies: boolean('accepts_emergencies').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

// Links a user to an organization with a role. v1: one owner membership per user.
export const membership = pgTable(
  'membership',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    role: membershipRoleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    // Also serves lookups by user_id (leading column).
    unique('membership_user_org_unique').on(table.userId, table.organizationId),
    index('membership_organization_id_idx').on(table.organizationId),
  ],
)

// One opening range per day. A closed day has no row. day_of_week: 1 = Monday … 7 = Sunday.
export const businessHours = pgTable(
  'business_hours',
  {
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    dayOfWeek: smallint('day_of_week').notNull(),
    opensAt: time('opens_at').notNull(),
    closesAt: time('closes_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.dayOfWeek] }),
    check(
      'business_hours_day_of_week_check',
      sql`${table.dayOfWeek} BETWEEN 1 AND 7`,
    ),
    check(
      'business_hours_range_check',
      sql`${table.closesAt} > ${table.opensAt}`,
    ),
  ],
)

// A service the business offers (or says it doesn't). Prices are whole
// dollars, both or neither; equal = a fixed price.
export const businessService = pgTable(
  'business_service',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    sortOrder: smallint('sort_order').notNull(),
    name: text('name').notNull(),
    offered: boolean('offered').notNull().default(true),
    priceMin: integer('price_min'),
    priceMax: integer('price_max'),
    priceUnit: priceUnitEnum('price_unit'),
    note: text('note'),
  },
  (table) => [
    index('business_service_organization_idx').on(
      table.organizationId,
      table.sortOrder,
    ),
    check(
      'business_service_price_check',
      sql`(${table.priceMin} IS NULL) = (${table.priceMax} IS NULL) AND ${table.priceMin} <= ${table.priceMax}`,
    ),
  ],
)

// A question the assistant may answer, with the owner's answer.
export const businessFaq = pgTable(
  'business_faq',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    sortOrder: smallint('sort_order').notNull(),
    question: text('question').notNull(),
    answer: text('answer').notNull(),
  },
  (table) => [
    index('business_faq_organization_idx').on(
      table.organizationId,
      table.sortOrder,
    ),
  ],
)

// Pending SMS code to verify organization.alert_phone. One per organization.
export const phoneVerification = pgTable('phone_verification', {
  organizationId: text('organization_id')
    .primaryKey()
    .references(() => organization.id, { onDelete: 'cascade' }),
  phone: text('phone').notNull(),
  codeHash: text('code_hash').notNull(), // sha256, never the plain code
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  attempts: smallint('attempts').notNull().default(0),
  // Recent send times, for the "3 codes per 15 minutes" limit.
  sentAt: timestamp('sent_at', { withTimezone: true }).array().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
})

// The organization's Twilio number. v1: one per organization.
export const phoneNumber = pgTable('phone_number', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  organizationId: text('organization_id')
    .notNull()
    .unique()
    .references(() => organization.id, { onDelete: 'cascade' }),
  e164: text('e164').notNull().unique(),
  twilioSid: text('twilio_sid').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const leadIntakeStatusEnum = pgEnum('lead_intake_status', [
  'in_progress',
  'completed',
  'abandoned',
])
export const leadStatusEnum = pgEnum('lead_status', [
  'new',
  'contacted',
  'won',
  'lost',
])
// emergency = danger now; today = can't wait (leak, no heat, lockout);
// this_week = blocking but stable; flexible = renovations, quotes.
export const leadUrgencyEnum = pgEnum('lead_urgency', [
  'emergency',
  'today',
  'this_week',
  'flexible',
])
// The job may not be for him; the lead is still kept.
export const leadFitIssueEnum = pgEnum('lead_fit_issue', [
  'outside_area',
  'service_not_offered',
])
// The conversation went off the job (kept, counted) or was abusive (kept,
// not counted toward the monthly limit).
export const leadFlagEnum = pgEnum('lead_flag', ['off_topic', 'abusive'])
// phone = missed call or text from a customer. manual = added by the handyman.
export const leadSourceEnum = pgEnum('lead_source', ['phone', 'manual'])
export const messageDirectionEnum = pgEnum('message_direction', [
  'inbound',
  'outbound',
])

// One missed-call (or texted-in) conversation, or a lead he added himself.
export const lead = pgTable(
  'lead',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    source: leadSourceEnum('source').notNull().default('phone'),
    callerPhone: text('caller_phone').notNull(),
    callSid: text('call_sid').unique(),
    intakeStatus: leadIntakeStatusEnum('intake_status')
      .notNull()
      .default('in_progress'),
    status: leadStatusEnum('status').notNull().default('new'),
    // Set from urgency (emergency or today) or the 911 keywords; drives alerts.
    urgent: boolean('urgent').notNull().default(false),
    urgency: leadUrgencyEnum('urgency'),
    safetyFlag: boolean('safety_flag').notNull().default(false),
    callerName: text('caller_name'),
    address: text('address'),
    jobDescription: text('job_description'),
    serviceId: text('service_id').references(() => businessService.id, {
      onDelete: 'set null',
    }),
    fitIssue: leadFitIssueEnum('fit_issue'),
    flags: leadFlagEnum('flags').array().notNull().default([]),
    // What the caller asked that the assistant could not answer.
    openQuestions: text('open_questions').array().notNull().default([]),
    // Written by code from callback_from/until (« jeudi 1 janvier, après
    // 17 h »), or a short note when no date was given (« n'importe quand »).
    callbackTime: text('callback_time'),
    callbackFrom: timestamp('callback_from', { withTimezone: true }),
    callbackUntil: timestamp('callback_until', { withTimezone: true }),
    aiTurns: smallint('ai_turns').notNull().default(0),
    voicemailRecordingSid: text('voicemail_recording_sid'),
    voicemailDurationSeconds: smallint('voicemail_duration_seconds'),
    voicemailTranscript: text('voicemail_transcript'),
    // The same, with misheard words fixed by Claude. Null = not cleaned
    // (model unavailable, or its answer changed too much).
    voicemailTranscriptClean: text('voicemail_transcript_clean'),
    // When to send the standard first SMS. Null = already sent, or replaced
    // by the text written from the voicemail.
    firstSmsDueAt: timestamp('first_sms_due_at', { withTimezone: true }),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    summarySentAt: timestamp('summary_sent_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('lead_organization_created_idx').on(
      table.organizationId,
      table.createdAt,
    ),
    index('lead_organization_status_created_idx').on(
      table.organizationId,
      table.status,
      table.createdAt,
    ),
    index('lead_organization_caller_idx').on(
      table.organizationId,
      table.callerPhone,
      table.createdAt,
    ),
    index('lead_intake_last_message_idx').on(
      table.intakeStatus,
      table.lastMessageAt,
    ),
    index('lead_first_sms_due_idx').on(table.firstSmsDueAt),
    // The service delete sets it to null.
    index('lead_service_idx').on(table.serviceId),
  ],
)

// One call to the organization's Twilio number: a missed call forwarded by
// his cell, or his own call to dictate a lead.
export const phoneCall = pgTable(
  'phone_call',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    leadId: text('lead_id').references(() => lead.id, { onDelete: 'set null' }),
    callSid: text('call_sid').notNull().unique(),
    callerPhone: text('caller_phone'), // null = hidden caller ID
    // The voicemail, filled sentence by sentence while the caller speaks.
    transcript: text('transcript'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('phone_call_organization_caller_idx').on(
      table.organizationId,
      table.callerPhone,
      table.createdAt,
    ),
    index('phone_call_lead_idx').on(table.leadId),
  ],
)

export const leadMessage = pgTable(
  'lead_message',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    leadId: text('lead_id')
      .notNull()
      .references(() => lead.id, { onDelete: 'cascade' }),
    direction: messageDirectionEnum('direction').notNull(),
    body: text('body').notNull(),
    twilioSid: text('twilio_sid').unique(), // dedupes Twilio webhook retries
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('lead_message_lead_idx').on(table.leadId, table.createdAt)],
)

// The lead the handyman is adding by text or phone. One per organization,
// ignored once it is 30 minutes old.
export const ownerDraft = pgTable(
  'owner_draft',
  {
    organizationId: text('organization_id')
      .primaryKey()
      .references(() => organization.id, { onDelete: 'cascade' }),
    // Everything he said so far.
    text: text('text').notNull(),
    // Null = still waiting for the customer's number.
    leadId: text('lead_id').references(() => lead.id, { onDelete: 'cascade' }),
    // Last Twilio message or call handled, to ignore webhook retries.
    lastTwilioSid: text('last_twilio_sid').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('owner_draft_lead_idx').on(table.leadId)],
)

// Callers who replied ARRÊT/STOP to an organization's number (CASL).
export const smsOptOut = pgTable(
  'sms_opt_out',
  {
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    phone: text('phone').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.phone] })],
)

export const organizationRelations = relations(organization, ({ many }) => ({
  memberships: many(membership),
  businessHours: many(businessHours),
}))

export const membershipRelations = relations(membership, ({ one }) => ({
  user: one(user, { fields: [membership.userId], references: [user.id] }),
  organization: one(organization, {
    fields: [membership.organizationId],
    references: [organization.id],
  }),
}))

export const businessHoursRelations = relations(businessHours, ({ one }) => ({
  organization: one(organization, {
    fields: [businessHours.organizationId],
    references: [organization.id],
  }),
}))
