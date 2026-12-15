// TicketHub API v0 — prototype
import Fastify from 'fastify'
import pg from 'pg'
import nodemailer from 'nodemailer'

const app = Fastify({ logger: true })

const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://tickethub:tickethub@localhost:5432/tickethub',
  max: 20,
})

const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: Number(process.env.SMTP_PORT || 1025),
  secure: false,
})

await db.query(`
  CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title TEXT,
    venue TEXT,
    starts_at TIMESTAMPTZ,
    capacity INT,
    price DOUBLE PRECISION,
    organizer_email TEXT,
    internal_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    event_id INT,
    user_email TEXT,
    qty INT,
    total DOUBLE PRECISION,
    status TEXT DEFAULT 'CONFIRMED',
    created_at TIMESTAMPTZ DEFAULT now()
  );
`)

app.setErrorHandler((err, req, res) => {
  req.log.error(err)
  res.status(500).send({ error: err.message, stack: err.stack })
})

app.get('/health', async () => ({ ok: true }))

// ---------- événements ----------

app.post('/events', async (req: any, res) => {
  const { title, venue, startsAt, capacity, price, notes } = req.body
  const r = await db.query(
    'INSERT INTO events (title, venue, starts_at, capacity, price, organizer_email, internal_notes) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
    [title, venue, startsAt, capacity, price, req.headers['x-user-email'], notes],
  )
  res.send(r.rows[0])
})

app.get('/events', async (req: any, res) => {
  const search = req.query.search || ''
  const r = await db.query(`SELECT * FROM events WHERE title ILIKE '%${search}%' ORDER BY starts_at`)
  res.send(r.rows)
})

app.get('/events/:id', async (req: any, res) => {
  const r = await db.query('SELECT * FROM events WHERE id=$1', [req.params.id])
  if (r.rows.length == 0) return res.status(404).send('not found')
  res.send(r.rows[0])
})

// ---------- réservations ----------

app.post('/bookings', async (req: any, res) => {
  const email = req.headers['x-user-email']
  if (!email) return res.status(401).send('email ?')
  if (!req.body.qty) return res.status(400).send('qty ?')

  const e = await db.query('SELECT * FROM events WHERE id=$1', [req.body.eventId])
  if (e.rows.length == 0) return res.status(404).send('event not found')
  const ev = e.rows[0]

  // vérifie qu'il reste des places
  const t = await db.query("SELECT COALESCE(SUM(qty), 0)::int AS taken FROM bookings WHERE event_id=$1 AND status='CONFIRMED'", [ev.id])
  const taken = t.rows[0].taken
  if (taken + req.body.qty > ev.capacity) return res.status(400).send('complet')

  const total = ev.price * req.body.qty
  const b = await db.query(
    'INSERT INTO bookings (event_id, user_email, qty, total) VALUES ($1,$2,$3,$4) RETURNING *',
    [ev.id, email, req.body.qty, total],
  )

  // envoi du billet
  await mailer.sendMail({
    from: 'billets@tickethub.dev',
    to: email,
    subject: `Votre billet pour ${ev.title}`,
    text: `Merci ! ${req.body.qty} place(s) pour ${ev.title} à ${ev.venue}. Total : ${total} €. Réservation n°${b.rows[0].id}`,
  })

  res.send(b.rows[0])
})

app.get('/bookings/:id', async (req: any, res) => {
  const r = await db.query('SELECT * FROM bookings WHERE id=$1', [req.params.id])
  if (r.rows.length == 0) return res.status(404).send('not found')
  res.send(r.rows[0])
})

await app.listen({ port: Number(process.env.PORT || 3000), host: '0.0.0.0' })
