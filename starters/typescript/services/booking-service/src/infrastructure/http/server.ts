import Fastify, { type FastifyInstance } from 'fastify'

/** Adapter HTTP entrant. Les routes métier arrivent en séance 3. */
export function buildServer(options: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? true })
  app.get('/healthz', async () => ({ status: 'ok', service: 'booking-service' }))
  return app
}
