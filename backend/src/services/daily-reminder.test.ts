import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))
vi.mock('./twilio.service.js', async (original) => ({
  ...(await original<object>()),
  sendSms: vi.fn(),
}))

import { db } from '../db/index.js'
import {
  businessHours,
  lead,
  organization,
  phoneNumber,
  smsOptOut,
} from '../db/schema.js'
import { isReminderTime, sendDailyReminders } from './daily-reminder.service.js'
import * as twilioService from './twilio.service.js'

const sendSms = vi.mocked(twilioService.sendSms)
const CELL = '+14385550002'
// Tuesday, 17:05 in Montreal (22:05 UTC).
const CLOSING = new Date('2026-12-29T22:05:00Z')
const minutesLater = (minutes: number) =>
  new Date(CLOSING.getTime() + minutes * 60_000)

beforeEach(async () => {
  sendSms.mockReset().mockResolvedValue('SM1')
  await db.delete(organization)
  await db.insert(organization).values({
    id: 'o',
    name: 'Tremblay',
    alertPhone: CELL,
    alertPhoneVerifiedAt: new Date(),
  })
  await db
    .insert(phoneNumber)
    .values({ organizationId: 'o', e164: '+15140000000', twilioSid: 'PN' })
  await db.insert(businessHours).values(
    [2, 3].map((dayOfWeek) => ({
      organizationId: 'o',
      dayOfWeek,
      opensAt: '08:00',
      closesAt: '17:00',
    })),
  )
})

describe('isReminderTime', () => {
  it('is the hour after closing', () => {
    expect(isReminderTime('2026-12-29T16:59', '17:00:00')).toBe(false)
    expect(isReminderTime('2026-12-29T17:00', '17:00:00')).toBe(true)
    expect(isReminderTime('2026-12-29T17:59', '17:00:00')).toBe(true)
    expect(isReminderTime('2026-12-29T18:00', '17:00:00')).toBe(false)
  })
})

describe('sendDailyReminders', () => {
  it('sends once a day, at closing time', async () => {
    expect(await sendDailyReminders(minutesLater(-10))).toBe(0)
    expect(await sendDailyReminders(CLOSING)).toBe(1)
    expect(await sendDailyReminders(minutesLater(1))).toBe(0)
    expect(sendSms.mock.lastCall?.[1]).toBe(CELL)
    expect(await sendDailyReminders(minutesLater(24 * 60))).toBe(1)
  })

  it('not on a day off', async () => {
    expect(await sendDailyReminders(minutesLater(2 * 24 * 60))).toBe(0)
  })

  it('not when turned off, unverified or opted out', async () => {
    await db.update(organization).set({ dailyReminder: false })
    expect(await sendDailyReminders(CLOSING)).toBe(0)
    await db
      .update(organization)
      .set({ dailyReminder: true, alertPhoneVerifiedAt: null })
    expect(await sendDailyReminders(CLOSING)).toBe(0)
    await db.update(organization).set({ alertPhoneVerifiedAt: new Date() })
    await db.insert(smsOptOut).values({ organizationId: 'o', phone: CELL })
    expect(await sendDailyReminders(CLOSING)).toBe(0)
  })

  it('not if he already added a lead today', async () => {
    const added = (source: 'phone' | 'manual', createdAt: Date) =>
      db.insert(lead).values({
        organizationId: 'o',
        callerPhone: '+15145550001',
        source,
        createdAt,
      })
    // 23:30 the evening before, and a missed call today: neither counts.
    await added('manual', new Date('2026-12-29T04:30:00Z'))
    await added('phone', minutesLater(-60))
    expect(await sendDailyReminders(CLOSING)).toBe(1)
    await db.update(organization).set({ reminderSentOn: null })
    await added('manual', new Date('2026-12-29T05:30:00Z'))
    expect(await sendDailyReminders(CLOSING)).toBe(0)
  })

  it('a failed text is not retried every minute', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    sendSms.mockRejectedValue(new Error('down'))
    await sendDailyReminders(CLOSING)
    await sendDailyReminders(minutesLater(1))
    expect(sendSms).toHaveBeenCalledTimes(1)
  })
})
