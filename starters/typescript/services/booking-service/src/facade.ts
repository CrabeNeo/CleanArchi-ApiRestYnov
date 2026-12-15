/**
 * Façade du cœur métier de la réservation (séance 2).
 *
 * C'est le SEUL point d'entrée qu'utilise le banc d'essai (`npm run banc`).
 * Les types ci-dessous sont le contrat commun à toutes les équipes : ne les changez pas.
 * Tout le reste (fichiers, classes, fonctions, stockage en mémoire…) est à vous.
 *
 * Contrat détaillé : contrat/facade-coeur-metier.md (à la racine du dépôt d'exercices).
 */

/** Ce que le catalogue sait d'un événement. */
export interface EventInfo {
  id: string
  title: string
  startsAt: Date
  capacity: number
  priceCents: number
  currency: string
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED'
  organizerId: string
}

/** Ce que le cœur renvoie pour une réservation. */
export interface BookingView {
  id: string
  eventId: string
  userId: string
  quantity: number
  totalCents: number
  currency: string
  status: 'CONFIRMED' | 'CANCELLED'
  createdAt: Date
  cancelledAt: Date | null
}

/** Les codes d'erreur stables : une règle violée lève une erreur dont la propriété `code` vaut l'un d'eux. */
export type BookingErrorCode =
  | 'invalid-quantity'
  | 'event-not-found'
  | 'event-not-bookable'
  | 'event-sold-out'
  | 'booking-not-found'
  | 'cancellation-too-late'
  | 'booking-already-cancelled'

/** Ce que le banc (et demain, l'application) fournit au cœur. */
export interface BookingCoreDeps {
  /** L'heure courante. */
  now: () => Date
  /** Un identifiant neuf à chaque appel. */
  nextId: () => string
  /** Le catalogue : l'événement, ou `null` s'il n'existe pas. */
  findEvent: (eventId: string) => Promise<EventInfo | null>
}

export interface BookingCore {
  reserve(cmd: { eventId: string; userId: string; userEmail: string; quantity: number }): Promise<BookingView>
  cancel(cmd: { bookingId: string; userId: string }): Promise<BookingView>
  get(query: { bookingId: string; userId: string }): Promise<BookingView>
}

/** Une règle métier violée. Le banc lit seulement la propriété `code`. */
class BookingError extends Error {
  constructor(readonly code: BookingErrorCode) {
    super(code)
  }
}

export function createBookingCore(deps: BookingCoreDeps): BookingCore {
  return {
    async reserve({ eventId, userId, quantity }) {
      // Règle : un nombre entier de places, de 1 à 10.
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        throw new BookingError('invalid-quantity')
      }

      // On demande l'événement au catalogue pour connaître son prix.
      const event = await deps.findEvent(eventId)

      // Le catalogue renvoie `null` quand l'événement n'existe pas.
      if (!event) {
        throw new BookingError('event-not-found')
      }

      const booking: BookingView = {
        id: deps.nextId(),
        eventId,
        userId,
        quantity,
        totalCents: quantity * event.priceCents, // quantité × prix, en centimes
        currency: event.currency,
        status: 'CONFIRMED',
        createdAt: deps.now(),
        cancelledAt: null,
      }

      return booking
    },

    // Pas encore écrits : on y viendra test après test.
    async cancel() {
      throw new Error('pas encore')
    },
    async get() {
      throw new Error('pas encore')
    },
  }
}
