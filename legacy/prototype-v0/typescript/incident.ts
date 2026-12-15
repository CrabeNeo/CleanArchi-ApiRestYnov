// Rejoue l'incident du week-end : des réservations simultanées sur un petit événement.
// Usage : npm run incident   (API=http://localhost:3000 par défaut ; DEMANDES et CAPACITE pour varier)
const API = process.env.API || 'http://localhost:3000'
const CAPACITE = Number(process.env.CAPACITE || 10)
const DEMANDES = Number(process.env.DEMANDES || 30)

const json = { 'content-type': 'application/json' }

const created = await fetch(`${API}/events`, {
  method: 'POST',
  headers: { ...json, 'x-user-email': 'orga@example.com' },
  body: JSON.stringify({
    title: 'Concert test',
    venue: 'Campus',
    startsAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    capacity: CAPACITE,
    price: 19.9,
  }),
})
const event = await created.json()

console.log(`Événement « ${event.title} » (n°${event.id}) · capacité : ${CAPACITE}`)
console.log(`${DEMANDES} demandes de réservation simultanées…`)

const responses = await Promise.all(
  Array.from({ length: DEMANDES }, (_, i) =>
    fetch(`${API}/bookings`, {
      method: 'POST',
      headers: { ...json, 'x-user-email': `client-${i + 1}@example.com` },
      body: JSON.stringify({ eventId: event.id, qty: 1 }),
    }),
  ),
)

const vendues = responses.filter((r) => r.status === 200).length
const refusees = responses.filter((r) => r.status === 400).length
const erreurs = DEMANDES - vendues - refusees

console.log(`Places vendues : ${vendues}${vendues > CAPACITE ? `  ← ${vendues - CAPACITE} de trop` : ''}`)
console.log(`Demandes refusées (« complet ») : ${refusees}${erreurs ? ` · erreurs : ${erreurs}` : ''}`)
