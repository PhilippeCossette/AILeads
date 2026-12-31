// Services and answers against a real (in-memory) Postgres.
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))

import { db } from '../db/index.js'
import { businessService, lead, organization } from '../db/schema.js'
import {
  listServices,
  loadBusinessProfile,
  putFaqs,
  putServices,
} from './business.service.js'

const row = {
  name: 'Chauffe-eau',
  offered: true,
  priceMin: 150,
  priceMax: 250,
  priceUnit: 'job' as const,
  note: null,
}

beforeEach(async () => {
  await db.delete(organization)
  await db.insert(organization).values([
    { id: 'o', name: 'Tremblay', trade: 'Plombier', serviceCities: ['Laval'] },
    { id: 'other', name: 'Autre' },
  ])
})

describe('putServices', () => {
  it('keeps the ids of the rows sent back, so leads stay linked', async () => {
    const { services } = await putServices('o', {
      services: [row, { ...row, name: 'Toiture', offered: false }],
    })
    const heater = services[0]
    if (!heater) throw new Error('no row')
    const [linked] = await db
      .insert(lead)
      .values({
        organizationId: 'o',
        callerPhone: '+15145550001',
        serviceId: heater.id,
      })
      .returning()

    const saved = await putServices('o', {
      services: [{ ...row, id: heater.id, priceMax: 300 }],
    })
    expect(saved.services).toEqual([{ ...row, id: heater.id, priceMax: 300 }])
    const [after] = await db.select().from(lead)
    expect(after?.id).toBe(linked?.id)
    expect(after?.serviceId).toBe(heater.id)
  })

  it('keeps the order of the list', async () => {
    await putServices('o', {
      services: [
        { ...row, name: 'B' },
        { ...row, name: 'A' },
      ],
    })
    const { services } = await listServices('o')
    expect(services.map((s) => s.name)).toEqual(['B', 'A'])
  })

  it("refuses another business's id and changes nothing", async () => {
    const [theirs] = await db
      .insert(businessService)
      .values({ organizationId: 'other', sortOrder: 0, name: 'Toiture' })
      .returning()
    await putServices('o', { services: [row] })
    await expect(
      putServices('o', { services: [{ ...row, id: theirs?.id }] }),
    ).rejects.toMatchObject({ status: 400 })
    expect((await listServices('o')).services).toHaveLength(1)
    expect((await listServices('other')).services).toHaveLength(1)
  })
})

describe('loadBusinessProfile', () => {
  it('gathers the fields, services and answers', async () => {
    await putServices('o', { services: [row] })
    await putFaqs('o', {
      faqs: [{ question: 'Estimation?', answer: 'Gratuite.' }],
    })
    expect(await loadBusinessProfile(db, 'o')).toMatchObject({
      trade: 'Plombier',
      serviceCities: ['Laval'],
      acceptsEmergencies: false,
      services: [{ name: 'Chauffe-eau' }],
      faqs: [{ question: 'Estimation?', answer: 'Gratuite.' }],
    })
  })
})
