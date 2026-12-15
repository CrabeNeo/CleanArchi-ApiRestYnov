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
  // Notre « base de données » en mémoire : toutes les réservations déjà faites, rangées par identifiant.
  const bookings = new Map<string, BookingView>()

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

      // L'événement doit être publié, et ne pas avoir commencé (début strictement après maintenant).
      const estPublie = event.status === 'PUBLISHED'
      const neCommencePas = event.startsAt.getTime() > deps.now().getTime()
      if (!estPublie || !neCommencePas) {
        throw new BookingError('event-not-bookable')
      }

      // On compte les places déjà vendues pour CET événement.
      let placesVendues = 0
      for (const reservation of bookings.values()) {
        if (reservation.eventId === eventId && reservation.status === 'CONFIRMED') {
          placesVendues += reservation.quantity
        }
      }
      if (placesVendues + quantity > event.capacity) {
        throw new BookingError('event-sold-out')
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

      bookings.set(booking.id, booking) // on se souvient de cette réservation

      return booking
    },

    // Pas encore écrits : on y viendra test après test.
    async cancel({ bookingId, userId }) {
      const booking = bookings.get(bookingId)
      // Pour un autre utilisateur, la réservation « n'existe pas » : même erreur que si l'identifiant était faux.
      if (!booking || booking.userId !== userId) {
        throw new BookingError('booking-not-found')
      }

      // On n'annule pas deux fois.
      if (booking.status === 'CANCELLED') {
        throw new BookingError('booking-already-cancelled')
      }

      // La réservation ne contient pas la date de début : on la demande au catalogue.
      const event = await deps.findEvent(booking.eventId)
      if (!event) {
        throw new BookingError('event-not-found')
      }

      // Annulable jusqu'à 24 h avant le début, 24 h pile comprises (donc >=).
      const VINGT_QUATRE_HEURES = 24 * 60 * 60 * 1000
      const tempsRestant = event.startsAt.getTime() - deps.now().getTime()
      if (tempsRestant < VINGT_QUATRE_HEURES) {
        throw new BookingError('cancellation-too-late')
      }

      booking.status = 'CANCELLED'
      booking.cancelledAt = deps.now()
      return booking
    },
    async get({ bookingId, userId }) {
      const booking = bookings.get(bookingId)
      if (!booking || booking.userId !== userId) {
        throw new BookingError('booking-not-found')
      }
      return booking
    },
  }
}
