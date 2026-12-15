"""BANC D'ESSAI DU CŒUR MÉTIER (séance 2) — ne modifiez pas ce fichier.

Il juge votre code en boîte noire, uniquement à travers la façade `create_booking_core`.
Il fournit l'heure (`now`), les identifiants (`next_id`) et le catalogue (`find_event`).
Pour ajouter vos propres tests, créez d'autres fichiers dans `tests/` (hors de `tests/banc/`).
Chaque test porte son libellé exact en docstring.
"""

import asyncio
import dataclasses
import functools
from datetime import UTC, datetime, timedelta

from booking_service.facade import BookingCoreDeps, EventInfo, create_booking_core

DEBUT = datetime(2030, 6, 1, 8, 0, tzinfo=UTC)  # heure de départ de l'horloge du banc
HEURE = timedelta(hours=1)
MINUTE = timedelta(minutes=1)


def evenement(**champs) -> EventInfo:
    valeurs = {
        "id": "evt-concert",
        "title": "Concert de clôture",
        "starts_at": DEBUT + timedelta(days=10),
        "capacity": 10,
        "price_cents": 2500,
        "currency": "EUR",
        "status": "PUBLISHED",
        "organizer_id": "org-1",
    }
    valeurs.update(champs)
    return EventInfo(**valeurs)


class Banc:
    """Un cœur neuf, avec une horloge et des identifiants pilotés par le banc."""

    def __init__(self, *evenements: EventInfo) -> None:
        self.maintenant = DEBUT
        self.ids_fournis: list[str] = []
        self._catalogue = {e.id: e for e in evenements}
        self.core = create_booking_core(
            BookingCoreDeps(now=lambda: self.maintenant, next_id=self._next_id, find_event=self._find_event)
        )

    def _next_id(self) -> str:
        identifiant = f"id-{len(self.ids_fournis) + 1}"
        self.ids_fournis.append(identifiant)
        return identifiant

    async def _find_event(self, event_id: str) -> EventInfo | None:
        for _ in range(3):
            await asyncio.sleep(0)  # le catalogue rend la main, comme le ferait un appel réseau
        e = self._catalogue.get(event_id)
        return dataclasses.replace(e) if e else None

    def aller_a(self, instant: datetime) -> None:
        """Fait avancer l'horloge du banc jusqu'à `instant`."""
        self.maintenant = instant

    async def reserver(self, quantity, user_id: str = "alice", event_id: str = "evt-concert"):
        return await self.core.reserve(
            event_id=event_id, user_id=user_id, user_email=f"{user_id}@exemple.fr", quantity=quantity
        )


async def refus(coroutine, code: str) -> None:
    """Vérifie que l'appel lève une exception portant ce `code`."""
    try:
        await coroutine
    except Exception as erreur:  # noqa: BLE001 — le banc accepte toute exception, pourvu qu'elle porte le bon code
        recu = getattr(erreur, "code", None)
        assert recu == code, f"attendu : une erreur « {code} » ; reçu : {erreur!r} (code = {recu!r})"
    else:
        raise AssertionError(f"attendu : une erreur « {code} » ; reçu : aucune erreur")


def scenario(fonction):
    """Exécute un scénario asynchrone avec asyncio.run (pas de greffon pytest nécessaire)."""

    @functools.wraps(fonction)
    def test() -> None:
        asyncio.run(fonction())

    return test


def code_de(resultat) -> str | None:
    return getattr(resultat, "code", None) if isinstance(resultat, BaseException) else None


@scenario
async def test_réserve_et_calcule_le_total_au_centime_près():
    """réserve et calcule le total au centime près"""
    banc = Banc(evenement(price_cents=1990), evenement(id="evt-theatre", price_cents=2990))
    reservation = await banc.reserver(3)
    assert reservation.event_id == "evt-concert"
    assert reservation.user_id == "alice"
    assert reservation.quantity == 3
    assert reservation.total_cents == 5970 and isinstance(reservation.total_cents, int)
    assert reservation.currency == "EUR"
    assert reservation.status == "CONFIRMED"
    assert reservation.cancelled_at is None
    theatre = await banc.reserver(3, "bob", "evt-theatre")
    assert theatre.total_cents == 8970 and isinstance(theatre.total_cents, int)
    assert (await banc.reserver(1, "chloe")).total_cents == 1990


@scenario
async def test_refuse_0_11_et_2_virgule_5_places():
    """refuse 0, 11 et 2,5 places"""
    banc = Banc(evenement(capacity=100))
    for quantite in (0, 11, 2.5, True, 2.0):  # True est un int en Python, 2.0 n'en est pas un
        await refus(banc.reserver(quantite), "invalid-quantity")
    assert (await banc.reserver(10)).quantity == 10


@scenario
async def test_refuse_un_événement_inconnu():
    """refuse un événement inconnu"""
    banc = Banc(evenement())
    await refus(banc.reserver(2, "alice", "evt-inexistant"), "event-not-found")


@scenario
async def test_refuse_un_événement_en_brouillon_annulé_ou_déjà_commencé():
    """refuse un événement en brouillon, annulé ou déjà commencé"""
    banc = Banc(
        evenement(id="evt-brouillon", status="DRAFT"),
        evenement(id="evt-annule", status="CANCELLED"),
        evenement(id="evt-commence", starts_at=DEBUT - 30 * MINUTE),
    )
    for event_id in ("evt-brouillon", "evt-annule", "evt-commence"):
        await refus(banc.reserver(1, "alice", event_id), "event-not-bookable")


@scenario
async def test_refuse_quand_il_ne_reste_pas_assez_de_places():
    """refuse quand il ne reste pas assez de places"""
    banc = Banc(evenement(capacity=10))
    await banc.reserver(4, "alice")
    await banc.reserver(4, "bob")
    await banc.reserver(1, "chloe")  # 9 places vendues sur 10
    await refus(banc.reserver(2, "david"), "event-sold-out")
    assert (await banc.reserver(1, "david")).quantity == 1  # la dernière place reste vendable
    await refus(banc.reserver(1, "emma"), "event-sold-out")


@scenario
async def test_8_demandes_simultanées_de_2_places_pour_10_exactement_5_acceptées():
    """8 demandes simultanées de 2 places pour 10 : exactement 5 acceptées"""
    banc = Banc(evenement(capacity=10))
    resultats = await asyncio.gather(
        *(banc.reserver(2, f"client-{i}") for i in range(8)), return_exceptions=True
    )
    acceptees = [r for r in resultats if not isinstance(r, BaseException)]
    refusees = [code_de(r) for r in resultats if isinstance(r, BaseException)]
    assert len(acceptees) == 5, f"{len(acceptees)} réservations acceptées pour 10 places"
    assert refusees == ["event-sold-out"] * 3, f"refus reçus : {resultats!r}"


@scenario
async def test_deux_événements_différents_ne_se_gênent_pas():
    """deux événements différents ne se gênent pas"""
    banc = Banc(evenement(id="evt-a", capacity=10), evenement(id="evt-b", capacity=4))
    resultats = await asyncio.gather(
        *(banc.reserver(2, f"a-{i}", "evt-a") for i in range(6)),
        *(banc.reserver(2, f"b-{i}", "evt-b") for i in range(3)),
        return_exceptions=True,
    )

    def acceptees(event_id: str) -> int:
        return sum(1 for r in resultats if not isinstance(r, BaseException) and r.event_id == event_id)

    assert acceptees("evt-a") == 5
    assert acceptees("evt-b") == 2


@scenario
async def test_annulation_acceptée_à_plus_de_24_h_et_à_24_h_pile():
    """annulation acceptée à plus de 24 h, et à 24 h pile"""
    debut_concert = DEBUT + timedelta(days=3)
    banc = Banc(evenement(starts_at=debut_concert))
    premiere = await banc.reserver(2, "alice")
    seconde = await banc.reserver(2, "bob")
    banc.aller_a(debut_concert - 25 * HEURE)
    assert (await banc.core.cancel(booking_id=premiere.id, user_id="alice")).status == "CANCELLED"
    banc.aller_a(debut_concert - 24 * HEURE)
    assert (await banc.core.cancel(booking_id=seconde.id, user_id="bob")).status == "CANCELLED"


@scenario
async def test_annulation_refusée_à_moins_de_24_h_du_début():
    """annulation refusée à moins de 24 h du début"""
    debut_concert = DEBUT + timedelta(days=3)
    banc = Banc(evenement(starts_at=debut_concert))
    reservation = await banc.reserver(2, "alice")
    banc.aller_a(debut_concert - 24 * HEURE + MINUTE)  # 23 h 59 avant le début
    await refus(banc.core.cancel(booking_id=reservation.id, user_id="alice"), "cancellation-too-late")
    banc.aller_a(debut_concert - 20 * MINUTE)  # 20 minutes avant le début
    await refus(banc.core.cancel(booking_id=reservation.id, user_id="alice"), "cancellation-too-late")
    assert (await banc.core.get(booking_id=reservation.id, user_id="alice")).status == "CONFIRMED"


@scenario
async def test_on_n_annule_pas_deux_fois():
    """on n'annule pas deux fois"""
    banc = Banc(evenement(capacity=4))
    reservation = await banc.reserver(2, "alice")
    await banc.reserver(2, "bob")
    await banc.core.cancel(booking_id=reservation.id, user_id="alice")
    await refus(banc.core.cancel(booking_id=reservation.id, user_id="alice"), "booking-already-cancelled")
    # Les places n'ont été libérées qu'une fois : il en reste 2, pas 4.
    await refus(banc.reserver(4, "chloe"), "event-sold-out")
    assert (await banc.reserver(2, "chloe")).status == "CONFIRMED"


@scenario
async def test_une_annulation_libère_ses_places():
    """une annulation libère ses places"""
    banc = Banc(evenement(capacity=4))
    reservation = await banc.reserver(4, "alice")
    await refus(banc.reserver(1, "bob"), "event-sold-out")
    await banc.core.cancel(booking_id=reservation.id, user_id="alice")
    assert (await banc.reserver(4, "bob")).status == "CONFIRMED"


@scenario
async def test_personne_n_annule_la_réservation_d_un_autre():
    """personne n'annule la réservation d'un autre"""
    banc = Banc(evenement(capacity=2))
    reservation = await banc.reserver(2, "alice")
    await refus(banc.core.cancel(booking_id=reservation.id, user_id="mallory"), "booking-not-found")
    await refus(banc.core.cancel(booking_id="id-inexistant", user_id="mallory"), "booking-not-found")
    # La tentative n'a rien changé : la réservation tient toujours ses places.
    assert (await banc.core.get(booking_id=reservation.id, user_id="alice")).status == "CONFIRMED"
    await refus(banc.reserver(1, "bob"), "event-sold-out")


@scenario
async def test_personne_ne_consulte_la_réservation_d_un_autre():
    """personne ne consulte la réservation d'un autre"""
    banc = Banc(evenement())
    reservation = await banc.reserver(2, "alice")
    vue = await banc.core.get(booking_id=reservation.id, user_id="alice")
    assert (vue.id, vue.quantity, vue.status) == (reservation.id, 2, "CONFIRMED")
    await refus(banc.core.get(booking_id=reservation.id, user_id="mallory"), "booking-not-found")
    await refus(banc.core.get(booking_id="id-inexistant", user_id="alice"), "booking-not-found")


@scenario
async def test_chaque_réservation_reçoit_l_identifiant_de_next_id_et_l_heure_de_now():
    """chaque réservation reçoit l'identifiant de next_id et l'heure de now"""
    banc = Banc(evenement())
    premiere = await banc.reserver(1, "alice")
    assert premiere.id in banc.ids_fournis
    assert premiere.created_at == DEBUT
    banc.aller_a(DEBUT + 2 * HEURE)
    seconde = await banc.reserver(1, "bob")
    assert seconde.id in banc.ids_fournis and seconde.id != premiere.id
    assert seconde.created_at == DEBUT + 2 * HEURE
    banc.aller_a(DEBUT + 3 * HEURE)
    annulee = await banc.core.cancel(booking_id=premiere.id, user_id="alice")
    assert annulee.cancelled_at == DEBUT + 3 * HEURE
