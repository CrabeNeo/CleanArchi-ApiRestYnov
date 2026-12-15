/** Les codes d'erreur stables du domaine (le contrat de la séance 2 les fixe). */
export type BookingErrorCode =
  | 'invalid-quantity'
  | 'event-not-found'
  | 'event-not-bookable'
  | 'event-sold-out'
  | 'booking-not-found'
  | 'cancellation-too-late'
  | 'booking-already-cancelled'

/** Une règle métier violée. Elle dit ce qui s'est passé (`code`), jamais comment l'afficher : pas de code HTTP ici. */
export class BookingError extends Error {
  constructor(readonly code: BookingErrorCode) {
    super(code)
    this.name = 'BookingError'
  }
}
