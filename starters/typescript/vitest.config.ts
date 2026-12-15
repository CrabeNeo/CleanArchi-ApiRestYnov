import { configDefaults, defineConfig } from 'vitest/config'

/**
 * Deux projets :
 * - `tests` : vos tests (npm test) ;
 * - `banc`  : le banc d'essai de la séance 2 (npm run banc), qui juge le cœur métier à travers la façade.
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'tests',
          environment: 'node',
          include: ['services/*/test/**/*.test.ts'],
          exclude: [...configDefaults.exclude, 'services/*/test/banc/**'],
        },
      },
      {
        test: {
          name: 'banc',
          environment: 'node',
          include: ['services/*/test/banc/**/*.test.ts'],
        },
      },
    ],
  },
})
