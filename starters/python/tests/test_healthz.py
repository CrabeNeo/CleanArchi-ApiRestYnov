from booking_service.infrastructure.http.app import build_app
from fastapi.testclient import TestClient


# Un test trivial, vert dès le départ : vos propres tests (et les tests adversariaux reçus) vont dans ce dossier.
def test_healthz():
    response = TestClient(build_app()).get("/healthz")
    assert response.json() == {"status": "ok", "service": "booking-service"}
