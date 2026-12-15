/**
 * BANC D'ESSAI DU CŒUR MÉTIER (séance 2) — ne modifiez pas ce fichier.
 *
 * Il juge votre code en boîte noire, uniquement à travers la façade `createBookingCore`.
 * Il fournit l'heure (`now`), les identifiants (`nextId`) et le catalogue (`findEvent`).
 * Pour ajouter vos propres tests, créez d'autres fichiers dans `test/` (hors de `test/banc/`).
 */
import { describe, expect, it } from 'vitest'
import { createBookingCore, type BookingCore, type EventInfo } from '../../src/facade.ts'

const HEURE = 3_600_000
const MINUTE = 60_000
const DEBUT = new Date('2030-06-01T08:00:00.000Z') // heure de départ de l'horloge du banc

function evenement(champs: Partial<EventInfo> = {}): EventInfo {
  return {
    id: 'evt-concert',
    title: 'Concert de clôture',
    startsAt: new Date(DEBUT.getTime() + 10 * 24 * HEURE),
    capacity: 10,
    priceCents: 2500,
    currency: 'EUR',
    status: 'PUBLISHED',
    organizerId: 'org-1',
    ...champs,
  }
}

/** Prépare un cœur neuf, avec une horloge et des identifiants pilotés par le banc. */
function banc(...evenements: EventInfo[]) {
  let maintenant = DEBUT.getTime()
  let compteur = 0
  const idsFournis: string[] = []
  const catalogue = new Map(evenements.map((e) => [e.id, e]))
  const core: BookingCore = createBookingCore({
    now: () => new Date(maintenant),
    nextId: () => {
      const id = `id-${++compteur}`
      idsFournis.push(id)
      return id
    },
    findEvent: async (eventId) => {
      // Le catalogue rend la main, comme le ferait un appel réseau.
      for (let i = 0; i < 3; i++) await Promise.resolve()
      const e = catalogue.get(eventId)
      return e ? { ...e, startsAt: new Date(e.startsAt.getTime()) } : null
    },
  })
  return {
    core,
    idsFournis,
    /** Fait avancer l'horloge du banc jusqu'à `instant`. */
    allerA: (instant: Date) => {
      maintenant = instant.getTime()
    },
    reserver: (quantity: number, userId = 'alice', eventId = 'evt-concert') =>
      core.reserve({ eventId, userId, userEmail: `${userId}@exemple.fr`, quantity }),
  }
}

/** Vérifie que la promesse est rejetée par une erreur portant ce `code`. */
async function refus(promesse: Promise<unknown>, code: string) {
  await expect(promesse).rejects.toMatchObject({ code })
}

it('réserve et calcule le total au centime près', async () => {
  const { reserver } = banc(
    evenement({ priceCents: 1990 }), // 19,90 €
    evenement({ id: 'evt-theatre', priceCents: 2990 }), // 29,90 €
  )
  const reservation = await reserver(3)
  expect(reservation).toMatchObject({
    eventId: 'evt-concert',
    userId: 'alice',
    quantity: 3,
    totalCents: 5970,
    currency: 'EUR',
    status: 'CONFIRMED',
    cancelledAt: null,
  })
  expect((await reserver(3, 'bob', 'evt-theatre')).totalCents).toBe(8970)
  expect((await reserver(1, 'chloe')).totalCents).toBe(1990)
})

it('refuse 0, 11 et 2,5 places', async () => {
  const { reserver } = banc(evenement({ capacity: 100 }))
  await refus(reserver(0), 'invalid-quantity')
  await refus(reserver(11), 'invalid-quantity')
  await refus(reserver(2.5), 'invalid-quantity')
  expect((await reserver(10)).quantity).toBe(10)
})

it('refuse un événement inconnu', async () => {
  const { reserver } = banc(evenement())
  await refus(reserver(2, 'alice', 'evt-inexistant'), 'event-not-found')
})

it('refuse un événement en brouillon, annulé ou déjà commencé', async () => {
  const { reserver } = banc(
    evenement({ id: 'evt-brouillon', status: 'DRAFT' }),
    evenement({ id: 'evt-annule', status: 'CANCELLED' }),
    evenement({ id: 'evt-commence', startsAt: new Date(DEBUT.getTime() - 30 * MINUTE) }),
  )
  await refus(reserver(1, 'alice', 'evt-brouillon'), 'event-not-bookable')
  await refus(reserver(1, 'alice', 'evt-annule'), 'event-not-bookable')
  await refus(reserver(1, 'alice', 'evt-commence'), 'event-not-bookable')
})

it('refuse quand il ne reste pas assez de places', async () => {
  const { reserver } = banc(evenement({ capacity: 10 }))
  await reserver(4, 'alice')
  await reserver(4, 'bob')
  await reserver(1, 'chloe') // 9 places vendues sur 10
  await refus(reserver(2, 'david'), 'event-sold-out')
  expect((await reserver(1, 'david')).quantity).toBe(1) // la dernière place reste vendable
  await refus(reserver(1, 'emma'), 'event-sold-out')
})

it('8 demandes simultanées de 2 places pour 10 : exactement 5 acceptées', async () => {
  const { reserver } = banc(evenement({ capacity: 10 }))
  const resultats = await Promise.allSettled(
    Array.from({ length: 8 }, (_, i) => reserver(2, `client-${i}`)),
  )
  const acceptees = resultats.filter((r) => r.status === 'fulfilled')
  const refusees = resultats.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
  expect(acceptees).toHaveLength(5)
  expect(refusees.map((r) => (r.reason as { code?: string }).code)).toEqual([
    'event-sold-out',
    'event-sold-out',
    'event-sold-out',
  ])
})

it('deux événements différents ne se gênent pas', async () => {
  const { reserver } = banc(evenement({ id: 'evt-a', capacity: 10 }), evenement({ id: 'evt-b', capacity: 4 }))
  const resultats = await Promise.allSettled([
    ...Array.from({ length: 6 }, (_, i) => reserver(2, `a-${i}`, 'evt-a')),
    ...Array.from({ length: 3 }, (_, i) => reserver(2, `b-${i}`, 'evt-b')),
  ])
  const acceptees = (eventId: string) =>
    resultats.filter((r) => r.status === 'fulfilled' && r.value.eventId === eventId).length
  expect(acceptees('evt-a')).toBe(5)
  expect(acceptees('evt-b')).toBe(2)
})

it('annulation acceptée à plus de 24 h, et à 24 h pile', async () => {
  const debutConcert = new Date(DEBUT.getTime() + 3 * 24 * HEURE)
  const { core, reserver, allerA } = banc(evenement({ startsAt: debutConcert }))
  const premiere = await reserver(2, 'alice')
  const seconde = await reserver(2, 'bob')
  allerA(new Date(debutConcert.getTime() - 25 * HEURE))
  expect((await core.cancel({ bookingId: premiere.id, userId: 'alice' })).status).toBe('CANCELLED')
  allerA(new Date(debutConcert.getTime() - 24 * HEURE))
  expect((await core.cancel({ bookingId: seconde.id, userId: 'bob' })).status).toBe('CANCELLED')
})

it('annulation refusée à moins de 24 h du début', async () => {
  const debutConcert = new Date(DEBUT.getTime() + 3 * 24 * HEURE)
  const { core, reserver, allerA } = banc(evenement({ startsAt: debutConcert }))
  const reservation = await reserver(2, 'alice')
  allerA(new Date(debutConcert.getTime() - 24 * HEURE + MINUTE)) // 23 h 59 avant le début
  await refus(core.cancel({ bookingId: reservation.id, userId: 'alice' }), 'cancellation-too-late')
  allerA(new Date(debutConcert.getTime() - 20 * MINUTE)) // 20 minutes avant le début
  await refus(core.cancel({ bookingId: reservation.id, userId: 'alice' }), 'cancellation-too-late')
  expect((await core.get({ bookingId: reservation.id, userId: 'alice' })).status).toBe('CONFIRMED')
})

it("on n'annule pas deux fois", async () => {
  const { core, reserver } = banc(evenement({ capacity: 4 }))
  const reservation = await reserver(2, 'alice')
  await reserver(2, 'bob')
  await core.cancel({ bookingId: reservation.id, userId: 'alice' })
  await refus(core.cancel({ bookingId: reservation.id, userId: 'alice' }), 'booking-already-cancelled')
  // Les places n'ont été libérées qu'une fois : il en reste 2, pas 4.
  await refus(reserver(4, 'chloe'), 'event-sold-out')
  expect((await reserver(2, 'chloe')).status).toBe('CONFIRMED')
})

it('une annulation libère ses places', async () => {
  const { core, reserver } = banc(evenement({ capacity: 4 }))
  const reservation = await reserver(4, 'alice')
  await refus(reserver(1, 'bob'), 'event-sold-out')
  await core.cancel({ bookingId: reservation.id, userId: 'alice' })
  expect((await reserver(4, 'bob')).status).toBe('CONFIRMED')
})

it("personne n'annule la réservation d'un autre", async () => {
  const { core, reserver } = banc(evenement({ capacity: 2 }))
  const reservation = await reserver(2, 'alice')
  await refus(core.cancel({ bookingId: reservation.id, userId: 'mallory' }), 'booking-not-found')
  await refus(core.cancel({ bookingId: 'id-inexistant', userId: 'mallory' }), 'booking-not-found')
  // La tentative n'a rien changé : la réservation tient toujours ses places.
  expect((await core.get({ bookingId: reservation.id, userId: 'alice' })).status).toBe('CONFIRMED')
  await refus(reserver(1, 'bob'), 'event-sold-out')
})

it("personne ne consulte la réservation d'un autre", async () => {
  const { core, reserver } = banc(evenement())
  const reservation = await reserver(2, 'alice')
  expect(await core.get({ bookingId: reservation.id, userId: 'alice' })).toMatchObject({
    id: reservation.id,
    quantity: 2,
    status: 'CONFIRMED',
  })
  await refus(core.get({ bookingId: reservation.id, userId: 'mallory' }), 'booking-not-found')
  await refus(core.get({ bookingId: 'id-inexistant', userId: 'alice' }), 'booking-not-found')
})

it("chaque réservation reçoit l'identifiant de nextId et l'heure de now", async () => {
  const { core, reserver, allerA, idsFournis } = banc(evenement())
  const premiere = await reserver(1, 'alice')
  expect(idsFournis).toContain(premiere.id)
  expect(premiere.createdAt.getTime()).toBe(DEBUT.getTime())
  allerA(new Date(DEBUT.getTime() + 2 * HEURE))
  const seconde = await reserver(1, 'bob')
  expect(idsFournis).toContain(seconde.id)
  expect(seconde.id).not.toBe(premiere.id)
  expect(seconde.createdAt.getTime()).toBe(DEBUT.getTime() + 2 * HEURE)
  allerA(new Date(DEBUT.getTime() + 3 * HEURE))
  const annulee = await core.cancel({ bookingId: premiere.id, userId: 'alice' })
  expect(annulee.cancelledAt?.getTime()).toBe(DEBUT.getTime() + 3 * HEURE)
})

describe('petit événement (50 places ou moins) : 4 places maximum par réservation', () => {
  it('accepte 1 à 4 places sur un événement de 50 places', async () => {
    const { reserver } = banc(evenement({ capacity: 50 }))
    expect((await reserver(1, 'alice')).quantity).toBe(1)
    expect((await reserver(4, 'bob')).quantity).toBe(4)
  })

  it('refuse 5 à 10 places sur un événement de 50 places', async () => {
    const { reserver } = banc(evenement({ capacity: 50 }))
    await refus(reserver(5), 'invalid-quantity')
    await refus(reserver(10), 'invalid-quantity')
  })

  it('refuse 5 places sur un très petit événement (10 places)', async () => {
    const { reserver } = banc(evenement({ capacity: 10 }))
    await refus(reserver(5), 'invalid-quantity')
  })

  it("autorise jusqu'à 10 places sur un événement de 51 places", async () => {
    const { reserver } = banc(evenement({ capacity: 51 }))
    expect((await reserver(5, 'alice')).quantity).toBe(5)
    expect((await reserver(10, 'bob')).quantity).toBe(10)
  })

  it('la limite générale de 10 places reste valable sur un grand événement', async () => {
    const { reserver } = banc(evenement({ capacity: 100 }))
    await refus(reserver(11), 'invalid-quantity')
  })

  it('un refus pour quantité ne consomme aucune place', async () => {
    const { reserver } = banc(evenement({ capacity: 4 }))
    await refus(reserver(5, 'alice'), 'invalid-quantity')
    expect((await reserver(4, 'bob')).quantity).toBe(4)
  })

  it('un événement inconnu reste « event-not-found », même avec 5 places', async () => {
    const { reserver } = banc(evenement())
    await refus(reserver(5, 'alice', 'evt-inexistant'), 'event-not-found')
  })
})
