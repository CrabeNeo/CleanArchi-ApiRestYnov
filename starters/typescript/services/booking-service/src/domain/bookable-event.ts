import { BookingError } from './errors.ts'

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED'

/** Un événement de 50 places ou moins est « petit »… */
export const SMALL_EVENT_MAX_CAPACITY = 50
/** …et n'accepte pas plus de 4 places par réservation. */
export const SMALL_EVENT_MAX_QUANTITY = 4

/** Ce que le service de réservation sait d'un événement, et les règles qui en dépendent. */
export class BookableEvent {
  readonly startsAt: Date

  constructor(
    readonly id: string,
    startsAt: Date,
    readonly capacity: number,
    readonly priceCents: number,
    readonly currency: string,
    readonly status: EventStatus,
  ) {
    this.startsAt = new Date(startsAt) // copie : personne ne modifie notre date de l'extérieur
  }

  /** Règle 2 : publié, et début strictement après `now`. */
  assertBookable(now: Date): void {
    const estPublie = this.status === 'PUBLISHED'
    const nACommencePas = this.startsAt.getTime() > now.getTime()
    if (!estPublie || !nACommencePas) throw new BookingError('event-not-bookable')
  }

  /** Règle 1 bis : un petit événement (50 places ou moins) n'accepte que 4 places au plus par réservation. */
  assertQuantityAllowed(quantity: number): void {
    const estPetit = this.capacity <= SMALL_EVENT_MAX_CAPACITY
    if (estPetit && quantity > SMALL_EVENT_MAX_QUANTITY) throw new BookingError('invalid-quantity')
  }

  /** Règle 3 : on ne vend jamais plus que la capacité. S'il en reste exactement assez, c'est accepté. */
  assertHasRoom(seatsTaken: number, quantity: number): void {
    if (seatsTaken + quantity > this.capacity) throw new BookingError('event-sold-out')
  }

  /** Règle 5 : quantité × prix, en centimes entiers. */
  totalCentsFor(quantity: number): number {
    return quantity * this.priceCents
  }
}
