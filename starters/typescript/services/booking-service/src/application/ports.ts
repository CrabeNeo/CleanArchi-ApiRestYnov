import type { BookableEvent } from '../domain/bookable-event.ts'
import type { Booking } from '../domain/booking.ts'

/** Où l'application va chercher les événements (le catalogue). */
export interface EventCatalog {
  findEvent(eventId: string): Promise<BookableEvent | null>
}

/** Où l'application range les réservations. */
export interface BookingRepository {
  /**
   * Enregistre une réservation SANS survente. ATOMIQUE PAR CONTRAT.
   *
   * `decide` reçoit le nombre de places déjà vendues pour l'événement et renvoie la réservation à
   * enregistrer (ou lève `event-sold-out`). L'implémentation garantit que personne d'autre ne peut
   * réserver entre le moment où elle compte les places et celui où elle enregistre :
   * en mémoire, par l'absence d'`await` ; avec PostgreSQL, par une transaction avec verrou.
   */
  addAtomically(eventId: string, decide: (seatsTaken: number) => Booking): Promise<Booking>

  findById(bookingId: string): Promise<Booking | null>

  /** Enregistre l'état modifié d'une réservation (par exemple, après une annulation). */
  save(booking: Booking): Promise<void>
}

/** Ce que chaque cas d'utilisation reçoit : l'heure et les identifiants viennent de l'extérieur. */
export interface Clock {
  now: () => Date
}

export interface IdGenerator {
  nextId: () => string
}
