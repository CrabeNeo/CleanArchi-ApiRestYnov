/**
 * La règle de dépendance de la Clean Architecture, vérifiée automatiquement en CI.
 * Domain ← Application ← Infrastructure (les flèches pointent vers l'intérieur).
 *
 * `main.ts` (composition root) et `facade.ts` (point d'entrée du banc d'essai) sont des points
 * d'assemblage : ils ont le droit d'importer toutes les couches, et aucune couche ne les importe.
 */
module.exports = {
  forbidden: [
    {
      name: 'domain-est-pur',
      comment: 'Le domaine ne dépend ni de l’application, ni de l’infrastructure.',
      severity: 'error',
      from: { path: '^services/[^/]+/src/domain' },
      to: { path: '^services/[^/]+/src/(application|infrastructure)' },
    },
    {
      name: 'domain-sans-librairie',
      comment: 'Le domaine n’importe aucun paquet npm (framework, ORM, client HTTP…). Seul node: est toléré.',
      severity: 'error',
      from: { path: '^services/[^/]+/src/domain' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-peer', 'npm-optional', 'npm-no-pkg', 'npm-unknown'] },
    },
    {
      name: 'application-sans-infrastructure',
      comment: 'Les use cases ne connaissent que des ports (interfaces), jamais leurs implémentations.',
      severity: 'error',
      from: { path: '^services/[^/]+/src/application' },
      to: { path: '^services/[^/]+/src/infrastructure' },
    },
    {
      name: 'application-sans-framework',
      comment: 'Pas de Fastify, pg, Redis, RabbitMQ… dans les use cases (zod toléré pour valider les messages entrants).',
      severity: 'error',
      from: { path: '^services/[^/]+/src/application' },
      to: { path: 'node_modules/(fastify|pg|ioredis|amqplib|nodemailer|jose|@node-rs)' },
    },
    {
      name: 'personne-n-importe-les-points-d-assemblage',
      comment: 'main.ts et facade.ts assemblent les couches : aucune couche ne dépend d’eux (pas même pour un type).',
      severity: 'error',
      from: { path: '^services/[^/]+/src/(domain|application|infrastructure)/' },
      to: { path: '^services/[^/]+/src/(main|facade)\\.ts$' },
    },
    {
      name: 'pas-de-couplage-entre-services',
      comment: 'Un microservice n’importe jamais le code d’un autre : on communique par HTTP ou messages.',
      severity: 'error',
      from: { path: '^services/([^/]+)/' },
      to: { path: '^services/', pathNot: '^services/$1/' },
    },
    {
      name: 'pas-de-cycle',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)test/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'require', 'node', 'default', 'types'] },
  },
}
