import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from './app.js'

describe('app', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('allows the frontend origin with credentials', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:3000')
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    )
    expect(res.headers['access-control-allow-credentials']).toBe('true')
  })

  it('sets security headers (helmet)', async () => {
    const res = await request(app).get('/api/health')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Not found' })
  })

  it('returns JSON 400 for malformed JSON bodies', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad json')
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
    expect(res.body).not.toHaveProperty('stack')
  })
})
