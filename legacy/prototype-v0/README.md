# TicketHub – prototype v0

Le code dont vous héritez en séance 1. Il a été écrit en un week-end avec un assistant IA et tourne en production depuis trois semaines. La même API existe en TypeScript et en Python : prenez celle de votre stack.

> Ce dossier est un objet d'étude. On l'audite, on le fait tourner, on le casse. On ne le corrige pas.

## Démarrer

```bash
docker compose up -d        # PostgreSQL + Mailpit (e-mails visibles sur http://localhost:8025)
```

**TypeScript** (Node.js 22, npm ≥ 11)

```bash
cd typescript
npm install
npm start                   # http://localhost:3000
npm run incident            # dans un autre terminal
```

**Python** (3.12, [uv](https://docs.astral.sh/uv/))

```bash
cd python
uv sync
uv run python app.py        # http://localhost:3000
uv run python incident.py   # dans un autre terminal
```

## Routes

| Méthode | Route | Corps |
|---|---|---|
| POST | `/events` | `{ title, venue, startsAt, capacity, price }` |
| GET | `/events?search=` | |
| GET | `/events/{id}` | |
| POST | `/bookings` | `{ eventId, qty }` |
| GET | `/bookings/{id}` | |

L'utilisateur courant est lu dans l'en-tête `x-user-email`.

```bash
curl -X POST localhost:3000/events -H 'content-type: application/json' -H 'x-user-email: orga@example.com' \
  -d '{"title":"Concert","venue":"Campus","startsAt":"2030-06-20T20:00:00Z","capacity":10,"price":19.9}'

curl -X POST localhost:3000/bookings -H 'content-type: application/json' -H 'x-user-email: alice@example.com' \
  -d '{"eventId":1,"qty":2}'
```

## Rejouer l'incident

Le script crée un événement de 10 places et envoie 30 demandes de réservation en même temps.

```text
Événement « Concert test » (n°1) · capacité : 10
30 demandes de réservation simultanées…
Places vendues : 16  ← 6 de trop
Demandes refusées (« complet ») : 14
```

Le chiffre change d'une exécution à l'autre, et il arrive qu'une exécution ne survende rien : relancez. Pour faire varier la charge : `DEMANDES=60 CAPACITE=5 npm run incident`.

## Un port est déjà pris ?

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | port de l'API |
| `PG_PORT`, `MAIL_UI_PORT`, `SMTP_PORT` | `5432`, `8025`, `1025` | ports publiés par `docker compose` |
| `DATABASE_URL` | `postgres://tickethub:tickethub@localhost:5432/tickethub` | à adapter si vous changez `PG_PORT` |
| `SMTP_HOST`, `SMTP_PORT` | `localhost`, `1025` | serveur d'envoi des billets |
| `API` | `http://localhost:3000` | cible du script d'incident |

Remettre la base à zéro : `docker compose down -v && docker compose up -d`.
