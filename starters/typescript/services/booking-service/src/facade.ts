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

import { CancelBooking } from './application/cancel-booking.ts'
import { GetBooking } from './application/get-booking.ts'
import { ReserveBooking } from './application/reserve-booking.ts'
import type { Booking } from './domain/booking.ts'
import { FunctionEventCatalog } from './infrastructure/function-event-catalog.ts'
import { InMemoryBookingRepository } from './infrastructure/in-memory-booking-repository.ts'

/** On ne rend jamais l'entité elle-même : l'appelant ne doit pas pouvoir modifier notre état. */
function toView(booking: Booking): BookingView {
  return {
    id: booking.id,
    eventId: booking.eventId,
    userId: booking.userId,
    quantity: booking.quantity,
    totalCents: booking.totalCents,
    currency: booking.currency,
    status: booking.status,
    createdAt: new Date(booking.createdAt),
    cancelledAt: booking.cancelledAt && new Date(booking.cancelledAt),
  }
}

/** Point d'assemblage : branche les adaptateurs (infrastructure) aux cas d'utilisation (application). */
export function createBookingCore(deps: BookingCoreDeps): BookingCore {
  const catalog = new FunctionEventCatalog(deps.findEvent)
  const bookings = new InMemoryBookingRepository()
  const clock = { now: deps.now }
  const ids = { nextId: deps.nextId }

  const reserveBooking = new ReserveBooking(catalog, bookings, clock, ids)
  const cancelBooking = new CancelBooking(bookings, clock)
  const getBooking = new GetBooking(bookings)

  return {
    async reserve(cmd) {
      return toView(await reserveBooking.execute(cmd))
    },
    async cancel(cmd) {
      return toView(await cancelBooking.execute(cmd))
    },
    async get(query) {
      return toView(await getBooking.execute(query))
    },
  }
}
