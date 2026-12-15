import type { BookingRepository } from '../application/ports.ts'
import type { Booking } from '../domain/booking.ts'

/** Stockage en mémoire : les réservations vivent tant que l'objet existe. */
export class InMemoryBookingRepository implements BookingRepository {
  private readonly bookings = new Map<string, Booking>()

  async addAtomically(eventId: string, decide: (seatsTaken: number) => Booking): Promise<Booking> {
    // ⚠️ Aucun `await` dans cette méthode : JavaScript ne peut pas être interrompu ici,
    // donc compter, décider et enregistrer forment une seule étape. C'est ce qui empêche la survente.
    let seatsTaken = 0
    for (const booking of this.bookings.values()) {
      if (booking.eventId === eventId && booking.holdsSeats) seatsTaken += booking.quantity
    }
    const booking = decide(seatsTaken)
    this.bookings.set(booking.id, booking)
    return booking
  }

  async findById(bookingId: string): Promise<Booking | null> {
    return this.bookings.get(bookingId) ?? null
  }

  async save(booking: Booking): Promise<void> {
    this.bookings.set(booking.id, booking)
  }
}
