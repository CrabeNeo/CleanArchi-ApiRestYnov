# TicketHub – starter TypeScript

Node.js ≥ 22.12 · npm ≥ 11 · Fastify · Zod · Vitest · dependency-cruiser

> Node 22.11 ou plus ancien ne suffit pas : Vitest 5 s'appuie sur un binaire natif qui exige Node ≥ 22.12 (erreur « Cannot find native binding »). npm 10 échoue sur les dépendances de Vitest 5 : utilisez npm ≥ 11.

```bash
npm ci
npm run banc                                # le banc d'essai de la séance 2 (14 tests)
npm test                                    # vos tests
npm run lint:archi                          # la règle de dépendance
npm run ci                                  # types + règle de dépendance + vos tests + banc
npm run dev -w @tickethub/booking-service   # http://localhost:3003/healthz
```

Au départ, `npm test` est vert et `npm run banc` est entièrement rouge (« À vous de jouer ») : c'est voulu. `npm run ci`, comme la CI GitHub Actions (`.github/workflows/ci.yml`), échoue donc sur le banc jusqu'à ce que votre cœur métier le fasse passer.

## Où mettre votre code

```
services/booking-service/
  src/
    facade.ts        le point d'entrée commun : createBookingCore(deps) → { reserve, cancel, get }
    domain/          les règles métier (voir son README)
    application/     les cas d'utilisation (voir son README)
    infrastructure/  la technique : stockage, HTTP… (voir son README)
    main.ts          composition root du serveur HTTP
  test/
    banc/            le banc d'essai : ne le modifiez pas
    *.test.ts        vos tests, et les tests adversariaux reçus des autres équipes
```

## Ce qui est libre, ce qui est vérifié

**Libre** : vos fichiers, vos noms, vos classes ou vos fonctions, la façon d'empêcher la survente, le stockage (en mémoire). Pendant l'essai, vous pouvez tout écrire dans `facade.ts`.

**Fixé** : les types publics de `facade.ts` (`EventInfo`, `BookingView`, `BookingCore`…) et les codes d'erreur. Le contrat complet est dans `contrat/facade-coeur-metier.md`, à la racine du dépôt d'exercices.

**Vérifié automatiquement** :

| Commande | Ce qu'elle vérifie |
|---|---|
| `npm run banc` | le comportement du cœur métier, en boîte noire, à travers la façade |
| `npm run lint:archi` | la règle de dépendance (`.dependency-cruiser.cjs`) : le domaine n'importe ni les autres couches ni aucun paquet npm ; l'application n'importe pas l'infrastructure ; personne n'importe `main.ts` ni `facade.ts`, qui sont les points d'assemblage |
| `npm run typecheck` | les types |

La règle de dépendance est verte d'office tant que tout est dans `facade.ts` : elle ne prend son sens qu'avec du code dans chaque couche.

## Ajouter un service (à partir de la séance 3)

Copiez `services/booking-service` en `services/<nom>-service`, renommez le paquet dans son `package.json`, puis `npm install`.

## Bibliothèques suggérées (à partir de la séance 3)

| Besoin | Paquet |
|---|---|
| OpenAPI depuis Zod | `@asteasolutions/zod-to-openapi`, `@fastify/swagger`, `@fastify/swagger-ui` |
| PostgreSQL | `pg` (ou Drizzle, Prisma) |
| JWT / JWKS | `jose` |
| Mots de passe | `@node-rs/argon2` |
| Redis | `ioredis` |
| RabbitMQ | `amqplib` |
| SMTP | `nodemailer` |

Épinglez toute nouvelle dépendance à une version exacte (`npm install --save-exact`).
