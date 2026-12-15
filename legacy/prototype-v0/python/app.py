# TicketHub API v0 — prototype
import os
import smtplib
import traceback
from contextlib import asynccontextmanager
from email.message import EmailMessage

import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, PlainTextResponse
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

DATABASE_URL = os.getenv("DATABASE_URL", "postgres://tickethub:tickethub@localhost:5432/tickethub")
SMTP_HOST = os.getenv("SMTP_HOST", "localhost")
SMTP_PORT = int(os.getenv("SMTP_PORT", "1025"))

pool = ConnectionPool(DATABASE_URL, min_size=5, max_size=20, open=False, kwargs={"row_factory": dict_row, "autocommit": True})


@asynccontextmanager
async def lifespan(app):
    pool.open()
    with pool.connection() as db:
        db.execute("""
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
        """)
    yield
    pool.close()


app = FastAPI(lifespan=lifespan)


@app.exception_handler(Exception)
async def on_error(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"error": str(exc), "stack": traceback.format_exc()})


@app.get("/health")
def health():
    return {"ok": True}


# ---------- événements ----------

@app.post("/events")
def create_event(payload: dict, request: Request):
    with pool.connection() as db:
        row = db.execute(
            "INSERT INTO events (title, venue, starts_at, capacity, price, organizer_email, internal_notes) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING *",
            [payload.get("title"), payload.get("venue"), payload.get("startsAt"), payload.get("capacity"),
             payload.get("price"), request.headers.get("x-user-email"), payload.get("notes")],
        ).fetchone()
    return row


@app.get("/events")
def list_events(search: str = ""):
    with pool.connection() as db:
        rows = db.execute(f"SELECT * FROM events WHERE title ILIKE '%{search}%' ORDER BY starts_at").fetchall()
    return rows


@app.get("/events/{event_id}")
def get_event(event_id: str):
    with pool.connection() as db:
        row = db.execute("SELECT * FROM events WHERE id=%s", [event_id]).fetchone()
    if row is None:
        return PlainTextResponse("not found", status_code=404)
    return row


# ---------- réservations ----------

@app.post("/bookings")
def create_booking(payload: dict, request: Request):
    email = request.headers.get("x-user-email")
    if not email:
        return PlainTextResponse("email ?", status_code=401)
    if not payload.get("qty"):
        return PlainTextResponse("qty ?", status_code=400)

    with pool.connection() as db:
        ev = db.execute("SELECT * FROM events WHERE id=%s", [payload.get("eventId")]).fetchone()
        if ev is None:
            return PlainTextResponse("event not found", status_code=404)

        # vérifie qu'il reste des places
        taken = db.execute(
            "SELECT COALESCE(SUM(qty), 0)::int AS taken FROM bookings WHERE event_id=%s AND status='CONFIRMED'",
            [ev["id"]],
        ).fetchone()["taken"]
        if taken + payload["qty"] > ev["capacity"]:
            return PlainTextResponse("complet", status_code=400)

        total = ev["price"] * payload["qty"]
        booking = db.execute(
            "INSERT INTO bookings (event_id, user_email, qty, total) VALUES (%s,%s,%s,%s) RETURNING *",
            [ev["id"], email, payload["qty"], total],
        ).fetchone()

    # envoi du billet
    msg = EmailMessage()
    msg["From"] = "billets@tickethub.dev"
    msg["To"] = email
    msg["Subject"] = f"Votre billet pour {ev['title']}"
    msg.set_content(
        f"Merci ! {payload['qty']} place(s) pour {ev['title']} à {ev['venue']}. "
        f"Total : {total} €. Réservation n°{booking['id']}"
    )
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as smtp:
        smtp.send_message(msg)

    return booking


@app.get("/bookings/{booking_id}")
def get_booking(booking_id: str):
    with pool.connection() as db:
        row = db.execute("SELECT * FROM bookings WHERE id=%s", [booking_id]).fetchone()
    if row is None:
        return PlainTextResponse("not found", status_code=404)
    return row


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "3000")))
