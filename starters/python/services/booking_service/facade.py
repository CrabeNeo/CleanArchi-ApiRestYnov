"""Façade du cœur métier de la réservation (séance 2).

C'est le SEUL point d'entrée qu'utilise le banc d'essai (`uv run pytest tests/banc`).
Les types ci-dessous sont le contrat commun à toutes les équipes : ne les changez pas.
Tout le reste (modules, classes, fonctions, stockage en mémoire…) est à vous.

Contrat détaillé : contrat/facade-coeur-metier.md (à la racine du dépôt d'exercices).
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Literal, Protocol

EventStatus = Literal["DRAFT", "PUBLISHED", "CANCELLED"]
BookingStatus = Literal["CONFIRMED", "CANCELLED"]

# Une règle violée lève une exception dont l'attribut `code` vaut l'une de ces valeurs.
BookingErrorCode = Literal[
    "invalid-quantity",
    "event-not-found",
    "event-not-bookable",
    "event-sold-out",
    "booking-not-found",
    "cancellation-too-late",
    "booking-already-cancelled",
]


@dataclass(frozen=True)
class EventInfo:
    """Ce que le catalogue sait d'un événement. Les dates sont « aware » (UTC)."""

    id: str
    title: str
    starts_at: datetime
    capacity: int
    price_cents: int
    currency: str
    status: EventStatus
    organizer_id: str


@dataclass(frozen=True)
class BookingView:
    """Ce que le cœur renvoie pour une réservation."""

    id: str
    event_id: str
    user_id: str
    quantity: int
    total_cents: int
    currency: str
    status: BookingStatus
    created_at: datetime
    cancelled_at: datetime | None


@dataclass(frozen=True)
class BookingCoreDeps:
    """Ce que le banc (et demain, l'application) fournit au cœur."""

    now: Callable[[], datetime]  # l'heure courante
    next_id: Callable[[], str]  # un identifiant neuf à chaque appel
    find_event: Callable[[str], Awaitable[EventInfo | None]]  # le catalogue : l'événement, ou None


class BookingCore(Protocol):
    async def reserve(self, *, event_id: str, user_id: str, user_email: str, quantity: int) -> BookingView: ...

    async def cancel(self, *, booking_id: str, user_id: str) -> BookingView: ...

    async def get(self, *, booking_id: str, user_id: str) -> BookingView: ...


def create_booking_core(deps: BookingCoreDeps) -> BookingCore:
    raise NotImplementedError(
        "À vous de jouer : implémentez create_booking_core (voir contrat/facade-coeur-metier.md)"
    )
