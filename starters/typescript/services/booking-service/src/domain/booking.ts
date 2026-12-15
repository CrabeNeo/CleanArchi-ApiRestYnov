import type { BookableEvent } from './bookable-event.ts'
import { BookingError } from './errors.ts'

export const MIN_QUANTITY = 1
export const MAX_QUANTITY = 10
export const CANCELLATION_DEADLINE_HOURS = 24
const MS_PER_HOUR = 60 * 60 * 1000

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

/** Règle 1 : un nombre entier de places, de 1 à 10. `Number.isInteger` rejette NaN, "2" et 2.5. */
export function assertValidQuantity(quantity: unknown): asserts quantity is number {
  if (!Number.isInteger(quantity) || (quantity as number) < MIN_QUANTITY || (quantity as number) > MAX_QUANTITY) {
    throw new BookingError('invalid-quantity')
  }
}

export class Booking {
  private _status: BookingStatus = 'CONFIRMED'
  private _cancelledAt: Date | null = null

  private constructor(
    readonly id: string,
    readonly eventId: string,
    readonly userId: string,
    readonly quantity: number,
    readonly totalCents: number,
    readonly currency: string,
    readonly eventStartsAt: Date, // gardée ici : la règle des 24 h en a besoin, sans rappeler le catalogue
    readonly createdAt: Date,
  ) {}

  /** Crée une réservation confirmée. L'identifiant et l'heure sont fournis : le domaine ne les fabrique pas. */
  static create(params: { id: string; event: BookableEvent; userId: string; quantity: number; now: Date }): Booking {
    assertValidQuantity(params.quantity)
    return new Booking(
      params.id,
      params.event.id,
      params.userId,
      params.quantity,
      params.event.totalCentsFor(params.quantity),
      params.event.currency,
      new Date(params.event.startsAt),
      new Date(params.now),
    )
  }

  get status(): BookingStatus {
    return this._status
  }

  get cancelledAt(): Date | null {
    return this._cancelledAt
  }

  /** Règles 7 et 12 : la réservation d'un autre n'existe pas, pour lui. */
  assertOwnedBy(userId: string): void {
    if (this.userId !== userId) throw new BookingError('booking-not-found')
  }

  /** Les places d'une réservation annulée sont libérées (règle 9). */
  get holdsSeats(): boolean {
    return this._status === 'CONFIRMED'
  }

  /** Règles 7 à 11. On contrôle d'abord, on modifie en dernier : un refus ne change rien. */
  cancel(userId: string, now: Date): void {
    this.assertOwnedBy(userId)
    if (this._status === 'CANCELLED') throw new BookingError('booking-already-cancelled')
    const msBeforeStart = this.eventStartsAt.getTime() - now.getTime()
    if (msBeforeStart < CANCELLATION_DEADLINE_HOURS * MS_PER_HOUR) throw new BookingError('cancellation-too-late')

    this._status = 'CANCELLED'
    this._cancelledAt = new Date(now)
  }
}
