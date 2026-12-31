import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import { mockLoggedIn } from '../test/session.js'

describe('GET /api/places/cities', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    const res = await request(app).get('/api/places/cities?q=lav')
    expect(res.status).toBe(401)
  })

  it('finds cities, accents ignored, at most 10', async () => {
    mockLoggedIn()
    const res = await request(app).get('/api/places/cities?q=montreal')
    expect(res.status).toBe(200)
    expect(res.body.cities[0]).toBe('Montréal')
    const many = await request(app).get('/api/places/cities?q=saint')
    expect(many.body.cities).toHaveLength(10)
  })

  it('400 for an empty or too long search', async () => {
    mockLoggedIn()
    for (const q of ['', '%20', 'a'.repeat(41)]) {
      const res = await request(app).get(`/api/places/cities?q=${q}`)
      expect(res.status, q).toBe(400)
    }
  })
})
