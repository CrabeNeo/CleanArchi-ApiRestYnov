"""Adapter HTTP entrant. Les routes métier arrivent en séance 3."""

from fastapi import FastAPI


def build_app() -> FastAPI:
    app = FastAPI(title="TicketHub – Booking API", version="0.1.0")

    @app.get("/healthz", include_in_schema=False)
    async def healthz() -> dict[str, str]:
        return {"status": "ok", "service": "booking-service"}

    return app
