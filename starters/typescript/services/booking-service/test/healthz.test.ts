import { describe, expect, it } from 'vitest'
import { buildServer } from '../src/infrastructure/http/server.ts'

// Un test trivial, vert dès le départ : vos propres tests (et les tests adversariaux reçus) vont dans ce dossier.
describe('HTTP', () => {
  it('GET /healthz', async () => {
    const res = await buildServer({ logger: false }).inject({ method: 'GET', url: '/healthz' })
    expect(res.json()).toEqual({ status: 'ok', service: 'booking-service' })
  })
})
