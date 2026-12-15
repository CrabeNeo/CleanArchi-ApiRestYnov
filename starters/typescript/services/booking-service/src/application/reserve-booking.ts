import { Booking, assertValidQuantity } from '../domain/booking.ts'
import { BookingError } from '../domain/errors.ts'
import type { BookingRepository, Clock, EventCatalog, IdGenerator } from './ports.ts'

export class ReserveBooking {
  constructor(
    private readonly catalog: EventCatalog,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async execute(cmd: { eventId: string; userId: string; quantity: number }): Promise<Booking> {
    assertValidQuantity(cmd.quantity)

    const event = await this.catalog.findEvent(cmd.eventId)
    if (!event) throw new BookingError('event-not-found')
    event.assertQuantityAllowed(cmd.quantity)

    const now = this.clock.now()
    event.assertBookable(now)

    // Le domaine décide (assez de places ?), le dépôt garantit que la décision et l'enregistrement sont indivisibles.
    return this.bookings.addAtomically(event.id, (seatsTaken) => {
      event.assertHasRoom(seatsTaken, cmd.quantity)
      return Booking.create({ id: this.ids.nextId(), event, userId: cmd.userId, quantity: cmd.quantity, now })
    })
  }
}
