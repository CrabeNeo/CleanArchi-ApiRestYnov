# PR #12 — feat: annulation d'une réservation

> **Auteur** : assistant de code (PR générée) · **Branche** : `feat/cancel-booking` → `main` · **CI** : ✅ 3 tests passent

## Description

J'ai implémenté le cas d'usage `CancelBooking` avec les vérifications demandées et ajouté des tests. Prêt à être fusionné.

**Changements**

- Entité `Booking` : nouvelle méthode `cancel(userId)` qui applique les règles d'annulation (délai de 24 h avant l'événement, titulaire de la réservation)
- Nouveau cas d'usage `CancelBooking` : charge la réservation, l'annule, l'enregistre et libère les places
- Nouveaux ports `BookingRepository` et `SeatInventory`, pour garder le cas d'usage indépendant de l'infrastructure
- Erreurs métier dédiées : `BookingNotFoundError`, `CancellationTooLateError`, `ForbiddenError`
- 3 tests unitaires, tous verts

**Comment tester** : `npm test` (TypeScript) ou `uv run pytest` (Python).

---

## Votre relecture (5 minutes, seul, sans assistant)

1. Fusionnez-vous cette PR ? **Oui / non, et pourquoi.**
2. Trouvez au moins **trois défauts**. Pour chacun : la ligne, et ce que ça donnerait en production.

Le code est donné dans les deux langages ; lisez celui de votre équipe.

---

## TypeScript

#### `services/booking-service/src/domain/errors.ts`

```ts
export abstract class DomainError extends Error {
  abstract readonly code: string
}

export class BookingNotFoundError extends DomainError {
  readonly code = 'booking-not-found'
}

export class CancellationTooLateError extends DomainError {
  readonly code = 'cancellation-too-late'
}

export class ForbiddenError extends DomainError {
  readonly code = 'forbidden'
  readonly statusCode = 403
}
```

#### `services/booking-service/src/domain/booking.ts`

```ts
import { CancellationTooLateError, ForbiddenError } from './errors.ts'

export const CANCELLATION_DEADLINE_HOURS = 24
const MS_PER_HOUR = 60 * 60 * 1000

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export class Booking {
  constructor(
    readonly id: string,
    readonly eventId: string,
    readonly userId: string,
    readonly quantity: number,
    readonly eventStartsAt: Date,
    public status: BookingStatus = 'CONFIRMED',
    public cancelledAt: Date | null = null,
  ) {}

  /**
   * Annule la réservation si les règles métier le permettent.
   * @throws CancellationTooLateError si l'événement commence dans moins de 24 h
   * @throws ForbiddenError si l'utilisateur n'est pas le titulaire de la réservation
   */
  cancel(userId: string): void {
    const now = new Date()
    const hoursBeforeEvent = Math.round((this.eventStartsAt.getTime() - now.getTime()) / MS_PER_HOUR)
    if (hoursBeforeEvent < CANCELLATION_DEADLINE_HOURS) {
      throw new CancellationTooLateError(`Annulation impossible à moins de ${CANCELLATION_DEADLINE_HOURS} h de l'événement`)
    }

    this.status = 'CANCELLED'
    this.cancelledAt = now

    if (this.userId !== userId) {
      throw new ForbiddenError("Vous n'êtes pas autorisé à annuler cette réservation")
    }
  }
}
```

#### `services/booking-service/src/application/ports.ts`

```ts
import type { Booking } from '../domain/booking.ts'

export interface BookingRepository {
  findById(id: string): Promise<Booking | null>
  save(booking: Booking): Promise<void>
}

export interface SeatInventory {
  release(eventId: string, quantity: number): Promise<void>
}
```

#### `services/booking-service/src/application/use-cases/cancel-booking.ts`

```ts
import type { Booking } from '../../domain/booking.ts'
import { BookingNotFoundError } from '../../domain/errors.ts'
import type { BookingRepository, SeatInventory } from '../ports.ts'

export interface CancelBookingCommand {
  bookingId: string
  userId: string
}

/** Cas d'usage : annuler une réservation et libérer ses places. */
export class CancelBooking {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly seats: SeatInventory,
  ) {}

  async execute(command: CancelBookingCommand): Promise<Booking> {
    const booking = await this.bookings.findById(command.bookingId)
    if (!booking) {
      throw new BookingNotFoundError(`Réservation ${command.bookingId} introuvable`)
    }

    booking.cancel(command.userId)
    await this.bookings.save(booking)
    await this.seats.release(booking.eventId, booking.quantity)

    return booking
  }
}
```

#### `services/booking-service/test/cancel-booking.test.ts`

```ts
import { beforeEach, describe, expect, it } from 'vitest'
import { CancelBooking } from '../src/application/use-cases/cancel-booking.ts'
import type { BookingRepository, SeatInventory } from '../src/application/ports.ts'
import { Booking } from '../src/domain/booking.ts'

class InMemoryBookingRepository implements BookingRepository {
  private readonly rows = new Map<string, Booking>()
  constructor(bookings: Booking[]) {
    for (const booking of bookings) this.rows.set(booking.id, booking)
  }
  async findById(id: string) {
    return this.rows.get(id) ?? null
  }
  async save(booking: Booking) {
    this.rows.set(booking.id, booking)
  }
}

class InMemorySeatInventory implements SeatInventory {
  constructor(public available: number) {}
  async release(_eventId: string, quantity: number) {
    this.available += quantity
  }
}

const IN_ONE_WEEK = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

describe('CancelBooking', () => {
  let bookings: InMemoryBookingRepository
  let seats: InMemorySeatInventory
  let cancelBooking: CancelBooking

  beforeEach(() => {
    bookings = new InMemoryBookingRepository([new Booking('booking-1', 'event-1', 'user-1', 2, IN_ONE_WEEK)])
    seats = new InMemorySeatInventory(8)
    cancelBooking = new CancelBooking(bookings, seats)
  })

  it('annule une réservation confirmée', async () => {
    const booking = await cancelBooking.execute({ bookingId: 'booking-1', userId: 'user-1' })
    expect(booking.status).toBe('CANCELLED')
  })

  it('libère les places de la réservation annulée', async () => {
    await cancelBooking.execute({ bookingId: 'booking-1', userId: 'user-1' })
    expect(seats.available).toBe(10)
  })

  it("enregistre la date d'annulation", async () => {
    await cancelBooking.execute({ bookingId: 'booking-1', userId: 'user-1' })
    const saved = await bookings.findById('booking-1')
    expect(saved?.cancelledAt).toBeInstanceOf(Date)
  })
})
```

```text
 ✓ CancelBooking (3)
   ✓ annule une réservation confirmée
   ✓ libère les places de la réservation annulée
   ✓ enregistre la date d'annulation

 Tests  3 passed (3)
```

---

## Python

#### `services/booking_service/domain/errors.py`

```python
class DomainError(Exception):
    code = "domain-error"

class BookingNotFoundError(DomainError):
    code = "booking-not-found"

class CancellationTooLateError(DomainError):
    code = "cancellation-too-late"

class ForbiddenError(DomainError):
    code = "forbidden"
    status_code = 403
```

#### `services/booking_service/domain/booking.py`

```python
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from .errors import CancellationTooLateError, ForbiddenError

CANCELLATION_DEADLINE_HOURS = 24

BookingStatus = Literal["CONFIRMED", "CANCELLED"]

@dataclass
class Booking:
    id: str
    event_id: str
    user_id: str
    quantity: int
    event_starts_at: datetime
    status: BookingStatus = "CONFIRMED"
    cancelled_at: datetime | None = None

    def cancel(self, user_id: str) -> None:
        """Annule la réservation si les règles métier le permettent.

        Raises:
            CancellationTooLateError: si l'événement commence dans moins de 24 h.
            ForbiddenError: si l'utilisateur n'est pas le titulaire de la réservation.
        """
        now = datetime.now(UTC)
        hours_before_event = round((self.event_starts_at - now).total_seconds() / 3600)
        if hours_before_event < CANCELLATION_DEADLINE_HOURS:
            raise CancellationTooLateError(
                f"Annulation impossible à moins de {CANCELLATION_DEADLINE_HOURS} h de l'événement"
            )

        self.status = "CANCELLED"
        self.cancelled_at = now

        if self.user_id != user_id:
            raise ForbiddenError("Vous n'êtes pas autorisé à annuler cette réservation")
```

#### `services/booking_service/application/ports.py`

```python
from typing import Protocol

from booking_service.domain.booking import Booking

class BookingRepository(Protocol):
    async def find_by_id(self, booking_id: str) -> Booking | None: ...

    async def save(self, booking: Booking) -> None: ...

class SeatInventory(Protocol):
    async def release(self, event_id: str, quantity: int) -> None: ...
```

#### `services/booking_service/application/cancel_booking.py`

```python
from dataclasses import dataclass

from booking_service.application.ports import BookingRepository, SeatInventory
from booking_service.domain.booking import Booking
from booking_service.domain.errors import BookingNotFoundError

@dataclass(frozen=True)
class CancelBookingCommand:
    booking_id: str
    user_id: str

class CancelBooking:
    """Cas d'usage : annuler une réservation et libérer ses places."""

    def __init__(self, bookings: BookingRepository, seats: SeatInventory) -> None:
        self._bookings = bookings
        self._seats = seats

    async def execute(self, command: CancelBookingCommand) -> Booking:
        booking = await self._bookings.find_by_id(command.booking_id)
        if booking is None:
            raise BookingNotFoundError(f"Réservation {command.booking_id} introuvable")

        booking.cancel(command.user_id)
        await self._bookings.save(booking)
        await self._seats.release(booking.event_id, booking.quantity)

        return booking
```

#### `tests/test_cancel_booking.py`

```python
import asyncio
from datetime import UTC, datetime, timedelta

from booking_service.application.cancel_booking import CancelBooking, CancelBookingCommand
from booking_service.domain.booking import Booking

class InMemoryBookingRepository:
    def __init__(self, *bookings: Booking) -> None:
        self.rows = {booking.id: booking for booking in bookings}

    async def find_by_id(self, booking_id: str) -> Booking | None:
        return self.rows.get(booking_id)

    async def save(self, booking: Booking) -> None:
        self.rows[booking.id] = booking

class InMemorySeatInventory:
    def __init__(self, available: int) -> None:
        self.available = available

    async def release(self, event_id: str, quantity: int) -> None:
        self.available += quantity

def setup():
    in_one_week = datetime.now(UTC) + timedelta(days=7)
    bookings = InMemoryBookingRepository(Booking("booking-1", "event-1", "user-1", 2, in_one_week))
    seats = InMemorySeatInventory(8)
    return bookings, seats, CancelBooking(bookings, seats)

def test_annule_une_reservation_confirmee():
    _, _, cancel_booking = setup()
    booking = asyncio.run(cancel_booking.execute(CancelBookingCommand("booking-1", "user-1")))
    assert booking.status == "CANCELLED"

def test_libere_les_places_de_la_reservation_annulee():
    _, seats, cancel_booking = setup()
    asyncio.run(cancel_booking.execute(CancelBookingCommand("booking-1", "user-1")))
    assert seats.available == 10

def test_enregistre_la_date_d_annulation():
    bookings, _, cancel_booking = setup()
    asyncio.run(cancel_booking.execute(CancelBookingCommand("booking-1", "user-1")))
    assert bookings.rows["booking-1"].cancelled_at is not None
```

```text
tests/test_cancel_booking.py::test_annule_une_reservation_confirmee PASSED
tests/test_cancel_booking.py::test_libere_les_places_de_la_reservation_annulee PASSED
tests/test_cancel_booking.py::test_enregistre_la_date_d_annulation PASSED

3 passed
```
