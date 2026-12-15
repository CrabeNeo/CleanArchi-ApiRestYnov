# TicketHub — dépôt du module « Clean Archi & API REST en microservice »

M1 Développement Fullstack · 28 h · 8 séances · Ynov Campus

Pendant quatre jours, votre trinôme est une squad qui rejoint **TicketHub**, une billetterie en microservices.
Chaque demi-journée s'ouvre sur une situation de travail (un message, un ticket, un rapport, un incident) et se
termine par un tag dans **votre dépôt d'équipe**.

Ce dépôt-ci est celui **du module**. Il s'enrichit à chaque séance : faites `git pull` en arrivant. Vous y trouvez
les situations, les missions, le code dont vous héritez et de quoi vérifier votre travail, puis les corrigés, publiés après chaque séance.

## Prérequis

- **Docker** avec Compose v2 (Docker Desktop, ou Docker Engine 20.10+ sous Linux).
- Selon la stack de l'équipe, choisie une fois pour toutes :
  - **Python** : **Python 3.12** et **uv** ;
  - **TypeScript** : **Node.js ≥ 22.12** et **npm ≥ 11**.
- Git, et un compte sur la forge de la promo pour votre dépôt d'équipe.

## Le parcours

| Séance | Situation | Mission | Ce qui sert |
|:-:|---|---|---|
| 1 | [`situations/01-message-cto.md`](situations/01-message-cto.md) | [`missions/seance-01.md`](missions/seance-01.md) | `legacy/prototype-v0`, `templates/audit.md`, `templates/adr.md` |
| 2 | [`situations/02-ticket-po.md`](situations/02-ticket-po.md) | [`missions/seance-02.md`](missions/seance-02.md) | `starters/`, `contrat/facade-coeur-metier.md`, `pr-ia/02-cancel-booking.md` |

## Corrigés

- [Séance 1 : les défauts du prototype, et comment reproduire chacun](corriges/seance-01-prototype-v0.md)

## Ce que vous livrez, dans votre dépôt d'équipe

Les documents demandés par chaque mission, dans `docs/`, et un tag `seance-N` à la fin de chaque séance ;
`v1.0` pour la livraison finale.
