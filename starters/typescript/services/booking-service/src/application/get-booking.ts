import type { Booking } from '../domain/booking.ts'
import { BookingError } from '../domain/errors.ts'
import type { BookingRepository } from './ports.ts'

export class GetBooking {
  constructor(private readonly bookings: BookingRepository) {}

  async execute(query: { bookingId: string; userId: string }): Promise<Booking> {
    const booking = await this.bookings.findById(query.bookingId)
    if (!booking) throw new BookingError('booking-not-found')

    booking.assertOwnedBy(query.userId)
    return booking
  }
}
