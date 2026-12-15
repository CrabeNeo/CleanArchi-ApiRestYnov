"""Rejoue l'incident du week-end : des réservations simultanées sur un petit événement.

Usage : uv run python incident.py   (API=http://localhost:3000 par défaut ; DEMANDES et CAPACITE pour varier)
"""
import json
import os
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

API = os.getenv("API", "http://localhost:3000")
CAPACITE = int(os.getenv("CAPACITE", "10"))
DEMANDES = int(os.getenv("DEMANDES", "30"))


def post(path: str, body: dict, email: str) -> tuple[int, str]:
    request = urllib.request.Request(
        f"{API}{path}",
        data=json.dumps(body).encode(),
        headers={"content-type": "application/json", "x-user-email": email},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request) as response:
            return response.status, response.read().decode()
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode()


_, created = post(
    "/events",
    {
        "title": "Concert test",
        "venue": "Campus",
        "startsAt": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "capacity": CAPACITE,
        "price": 19.9,
    },
    "orga@example.com",
)
event = json.loads(created)

print(f"Événement « {event['title']} » (n°{event['id']}) · capacité : {CAPACITE}")
print(f"{DEMANDES} demandes de réservation simultanées…")

with ThreadPoolExecutor(max_workers=DEMANDES) as executor:
    statuses = list(
        executor.map(
            lambda i: post("/bookings", {"eventId": event["id"], "qty": 1}, f"client-{i + 1}@example.com")[0],
            range(DEMANDES),
        )
    )

vendues = statuses.count(200)
refusees = statuses.count(400)
erreurs = DEMANDES - vendues - refusees

print(f"Places vendues : {vendues}" + (f"  ← {vendues - CAPACITE} de trop" if vendues > CAPACITE else ""))
print(f"Demandes refusées (« complet ») : {refusees}" + (f" · erreurs : {erreurs}" if erreurs else ""))
