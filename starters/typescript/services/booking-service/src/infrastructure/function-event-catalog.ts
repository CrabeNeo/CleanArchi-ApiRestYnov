import type { EventCatalog } from '../application/ports.ts'
import { BookableEvent, type EventStatus } from '../domain/bookable-event.ts'

/** Ce que renvoie la source des événements (au banc : une fonction ; demain : le service Catalogue). */
export interface EventRecord {
  id: string
  startsAt: Date
  capacity: number
  priceCents: number
  currency: string
  status: EventStatus
}

/** Adaptateur : transforme ce que dit le catalogue en entité du domaine. */
export class FunctionEventCatalog implements EventCatalog {
  constructor(private readonly find: (eventId: string) => Promise<EventRecord | null>) {}

  async findEvent(eventId: string): Promise<BookableEvent | null> {
    const record = await this.find(eventId)
    if (!record) return null
    return new BookableEvent(record.id, record.startsAt, record.capacity, record.priceCents, record.currency, record.status)
  }
}
