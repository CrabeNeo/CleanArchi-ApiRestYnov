/**
 * Composition root du serveur HTTP : avec facade.ts (pour le banc d'essai), le seul endroit
 * qui instancie les adapters concrets et les injecte dans les cas d'utilisation.
 */
import { z } from 'zod'
import { buildServer } from './infrastructure/http/server.ts'

const config = z
  .object({ PORT: z.coerce.number().int().default(3003) })
  .parse(process.env) // la configuration est une entrée : on la valide (fail fast)

const app = buildServer()
await app.listen({ port: config.PORT, host: '0.0.0.0' })
