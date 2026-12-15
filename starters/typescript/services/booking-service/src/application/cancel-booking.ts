import type { Booking } from '../domain/booking.ts'
import { BookingError } from '../domain/errors.ts'
import type { BookingRepository, Clock } from './ports.ts'

export class CancelBooking {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async execute(cmd: { bookingId: string; userId: string }): Promise<Booking> {
    const booking = await this.bookings.findById(cmd.bookingId)
    if (!booking) throw new BookingError('booking-not-found')

    booking.cancel(cmd.userId, this.clock.now()) // le domaine contrôle, puis modifie en dernier
    await this.bookings.save(booking)
    return booking
  }
}
