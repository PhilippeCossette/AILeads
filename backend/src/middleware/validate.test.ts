import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { errorHandler } from './error.js'
import { validate } from './validate.js'

const testApp = express()
testApp.use(express.json())
testApp.post(
  '/items/:id',
  validate({
    params: z.object({ id: z.coerce.number().int() }),
    query: z.object({ dryRun: z.enum(['true', 'false']).optional() }),
    body: z.object({ name: z.string().min(1) }),
  }),
  (req, res) => {
    res.json({ params: req.params, query: req.query, body: req.body })
  },
)
testApp.use(errorHandler)

describe('validate', () => {
  it('passes parsed values to the handler', async () => {
    const res = await request(testApp)
      .post('/items/42?dryRun=true')
      .send({ name: 'Acme', extra: 'stripped' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      params: { id: 42 },
      query: { dryRun: 'true' },
      body: { name: 'Acme' },
    })
  })

  it('rejects invalid input with 400 JSON', async () => {
    const res = await request(testApp).post('/items/abc').send({ name: '' })
    expect(res.status).toBe(400)
    expect(typeof res.body.error).toBe('string')
  })
})
