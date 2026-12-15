# Contrat de la façade du cœur métier (séance 2)

La façade est le **seul point commun** entre les cœurs métier de toutes les équipes. Le banc d'essai (`npm run banc` / `uv run pytest tests/banc`) ne connaît qu'elle : il la crée, lui fournit l'heure, les identifiants et le catalogue, puis appelle ses trois opérations. Ce qu'il y a derrière (fichiers, classes, fonctions, stockage, façon d'empêcher la survente) vous appartient.

| | TypeScript | Python |
|---|---|---|
| Fichier | `services/booking-service/src/facade.ts` | `services/booking_service/facade.py` |
| Fabrique | `createBookingCore(deps)` | `create_booking_core(deps)` |
| Opérations | `reserve`, `cancel`, `get` (asynchrones) | `reserve`, `cancel`, `get` (`async def`, arguments nommés) |

Les types ci-dessous sont déjà écrits dans les starters. Ne les modifiez pas.

## Ce que le cœur reçoit : `deps`

| TypeScript | Python | Rôle |
|---|---|---|
| `now: () => Date` | `now: Callable[[], datetime]` | L'heure courante. Le banc la fait avancer quand il veut. |
| `nextId: () => string` | `next_id: Callable[[], str]` | Un identifiant neuf à chaque appel. |
| `findEvent: (eventId) => Promise<EventInfo \| null>` | `find_event: Callable[[str], Awaitable[EventInfo \| None]]` | Le catalogue : l'événement, ou rien s'il n'existe pas. L'appel est asynchrone et peut rendre la main. |

En Python, `deps` est un `BookingCoreDeps` (dataclass figée) ; les dates sont « aware », en UTC.

## Les types

### `EventInfo` : ce que le catalogue dit d'un événement

| Champ TS | Champ Python | Type | Sens |
|---|---|---|---|
| `id` | `id` | texte | identifiant de l'événement |
| `title` | `title` | texte | titre |
| `startsAt` | `starts_at` | date | début de l'événement |
| `capacity` | `capacity` | entier | nombre total de places |
| `priceCents` | `price_cents` | entier | prix d'une place, en centimes |
| `currency` | `currency` | texte | devise ISO 4217 (`EUR`) |
| `status` | `status` | `'DRAFT'` \| `'PUBLISHED'` \| `'CANCELLED'` | brouillon, publié, annulé |
| `organizerId` | `organizer_id` | texte | organisateur |

### `BookingView` : ce que le cœur renvoie pour une réservation

| Champ TS | Champ Python | Type | Sens |
|---|---|---|---|
| `id` | `id` | texte | identifiant de la réservation, fourni par `nextId` |
| `eventId` | `event_id` | texte | l'événement réservé |
| `userId` | `user_id` | texte | le titulaire |
| `quantity` | `quantity` | entier | nombre de places |
| `totalCents` | `total_cents` | entier | quantité × prix, en centimes |
| `currency` | `currency` | texte | devise de l'événement |
| `status` | `status` | `'CONFIRMED'` \| `'CANCELLED'` | confirmée ou annulée |
| `createdAt` | `created_at` | date | instant de la réservation, fourni par `now` |
| `cancelledAt` | `cancelled_at` | date ou `null` / `None` | instant de l'annulation, fourni par `now` |

## Les opérations

| Opération | Entrée | Résultat |
|---|---|---|
| `reserve` | `eventId`, `userId`, `userEmail`, `quantity` | la réservation créée, `CONFIRMED` |
| `cancel` | `bookingId`, `userId` (celui qui demande) | la réservation, `CANCELLED` |
| `get` | `bookingId`, `userId` (celui qui demande) | la réservation |

## Les règles (ticket TH-102)

**Réserver**
1. Une réservation porte sur **1 à 10 places**, en nombre entier.
2. L'événement doit exister, être **publié** et **ne pas avoir commencé** (son début est strictement après `now`).
3. On ne vend jamais plus de places que la capacité, en comptant les réservations confirmées. S'il reste moins de places que demandé, la réservation est refusée ; s'il en reste exactement assez, elle est acceptée.
4. La règle 3 tient aussi quand plusieurs réservations arrivent **en même temps** : 8 demandes simultanées de 2 places pour un événement de 10 places donnent exactement 5 réservations.
5. Le total vaut quantité × prix, **au centime près**, en nombre entier de centimes.
6. L'identifiant vient de `nextId`, l'heure de création de `now`.

**Annuler**
7. Seul le titulaire peut annuler. Pour tout autre utilisateur, la réservation est **introuvable**.
8. L'annulation est possible **jusqu'à 24 h avant le début**, 24 h pile comprises. Après, elle est refusée.
9. Une réservation annulée **libère ses places**. On n'annule pas deux fois : la seconde tentative est refusée, et ne libère rien.
10. Une annulation refusée ne change rien à la réservation.
11. L'heure d'annulation vient de `now`.

**Consulter**
12. Seul le titulaire peut consulter sa réservation. Pour tout autre utilisateur, elle est **introuvable**.

Les réservations sont gardées **en mémoire**, pour la durée de vie de l'objet créé par la fabrique : chaque appel à `createBookingCore` part de zéro.

## Les erreurs

Une règle violée lève (ou rejette la promesse avec) une erreur dont la propriété `code` (TypeScript) ou l'attribut `code` (Python) vaut l'un de ces codes. Le banc ne regarde que ce `code`, ni la classe, ni le message.

| Code | Quand |
|---|---|
| `invalid-quantity` | quantité hors de 1 à 10, ou non entière |
| `event-not-found` | `findEvent` ne trouve pas l'événement |
| `event-not-bookable` | événement en brouillon, annulé, ou déjà commencé |
| `event-sold-out` | pas assez de places restantes |
| `booking-not-found` | réservation inexistante, **ou** appartenant à un autre utilisateur |
| `cancellation-too-late` | annulation à moins de 24 h du début |
| `booking-already-cancelled` | réservation déjà annulée |

Ces erreurs ne portent **aucun code HTTP** : la traduction en réponse HTTP viendra en séance 3, ailleurs.

## Exemples

### TypeScript

```ts
import { createBookingCore, type EventInfo } from './facade.ts'

const concert: EventInfo = {
  id: 'evt-1', title: 'Concert de clôture', startsAt: new Date('2030-06-11T20:00:00Z'),
  capacity: 10, priceCents: 1990, currency: 'EUR', status: 'PUBLISHED', organizerId: 'org-1',
}
let n = 0
const core = createBookingCore({
  now: () => new Date('2030-06-01T08:00:00Z'),
  nextId: () => `id-${++n}`,
  findEvent: async (id) => (id === concert.id ? concert : null),
})

const booking = await core.reserve({ eventId: 'evt-1', userId: 'alice', userEmail: 'alice@exemple.fr', quantity: 3 })
// → { id: 'id-1', eventId: 'evt-1', userId: 'alice', quantity: 3, totalCents: 5970, currency: 'EUR',
//     status: 'CONFIRMED', createdAt: 2030-06-01T08:00:00Z, cancelledAt: null }

try {
  await core.get({ bookingId: booking.id, userId: 'mallory' })
} catch (error) {
  console.log((error as { code: string }).code) // 'booking-not-found'
}
```

### Python

```python
import asyncio
from datetime import UTC, datetime

from booking_service.facade import BookingCoreDeps, EventInfo, create_booking_core

concert = EventInfo(
    id="evt-1", title="Concert de clôture", starts_at=datetime(2030, 6, 11, 20, tzinfo=UTC),
    capacity=10, price_cents=1990, currency="EUR", status="PUBLISHED", organizer_id="org-1",
)
compteur = iter(range(1, 1000))


async def find_event(event_id: str) -> EventInfo | None:
    return concert if event_id == concert.id else None


async def main() -> None:
    core = create_booking_core(BookingCoreDeps(
        now=lambda: datetime(2030, 6, 1, 8, tzinfo=UTC),
        next_id=lambda: f"id-{next(compteur)}",
        find_event=find_event,
    ))
    booking = await core.reserve(event_id="evt-1", user_id="alice", user_email="alice@exemple.fr", quantity=3)
    print(booking.total_cents, booking.status)  # 5970 CONFIRMED
    try:
        await core.cancel(booking_id=booking.id, user_id="mallory")
    except Exception as error:
        print(error.code)  # booking-not-found


asyncio.run(main())
```

En Python, attention : `True` est un `int` et `2.0` n'en est pas un. Les deux sont des quantités invalides.
