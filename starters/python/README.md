# TicketHub – starter Python

Python 3.12 · uv · FastAPI · Pydantic v2 · pytest · import-linter

```bash
uv sync --extra dev                  # ou : python -m venv .venv && pip install -e ".[dev]"
uv run pytest tests/banc             # le banc d'essai de la séance 2 (14 tests)
uv run pytest --ignore=tests/banc    # vos tests
uv run lint-imports                  # la règle de dépendance (voir [tool.importlinter] dans pyproject.toml)
uv run ruff check .
uv run uvicorn booking_service.main:app --app-dir services --port 3003 --reload   # http://localhost:3003/healthz
```

Au départ, vos tests sont verts et le banc est entièrement rouge (« À vous de jouer ») : c'est voulu. La CI GitHub Actions (`.github/workflows/ci.yml`) enchaîne lint, règle de dépendance, vos tests et le banc : elle échoue donc sur le banc jusqu'à ce que votre cœur métier le fasse passer.

Le banc n'utilise aucun greffon asynchrone : chaque test lance son scénario avec `asyncio.run`.

## Où mettre votre code

```
services/booking_service/
  facade.py        le point d'entrée commun : create_booking_core(deps) → reserve, cancel, get
  domain/          les règles métier (voir son README)
  application/     les cas d'utilisation (voir son README)
  infrastructure/  la technique : stockage, HTTP… (voir son README)
  main.py          composition root du serveur HTTP
tests/
  banc/            le banc d'essai : ne le modifiez pas
  test_*.py        vos tests, et les tests adversariaux reçus des autres équipes
```

## Ce qui est libre, ce qui est vérifié

**Libre** : vos modules, vos noms, vos classes, dataclasses ou fonctions, la façon d'empêcher la survente, le stockage (en mémoire). Pendant l'essai, vous pouvez tout écrire dans `facade.py`.

**Fixé** : les types publics de `facade.py` (`EventInfo`, `BookingView`, `BookingCoreDeps`, `BookingCore`), les noms des méthodes et de leurs arguments (nommés), et les codes d'erreur. Le contrat complet est dans `contrat/facade-coeur-metier.md`, à la racine du dépôt d'exercices.

**Vérifié automatiquement** :

| Commande | Ce qu'elle vérifie |
|---|---|
| `uv run pytest tests/banc` | le comportement du cœur métier, en boîte noire, à travers la façade |
| `uv run lint-imports` | la règle de dépendance : `main` et `facade` au-dessus, puis `infrastructure` → `application` → `domain` ; le domaine et l'application n'importent aucun framework |
| `uv run ruff check .` | le style |

La règle de dépendance est verte d'office tant que tout est dans `facade.py` : elle ne prend son sens qu'avec du code dans chaque couche.

## Points d'attention

- `True` est un `int` en Python, et `2.0` n'en est pas un : le banc teste les deux.
- Les dates du banc sont « aware » (UTC) : `datetime.now()` sans fuseau ne se compare pas avec elles.
- Pydantic ne doit **pas** entrer dans le domaine : il servira aux DTO de la couche HTTP (séance 3).
- FastAPI renvoie **422** par défaut sur une erreur de validation : en séance 3, surchargez le handler de `RequestValidationError` pour renvoyer **400 + Problem Details** (contrat d'API).

## Ajouter un service (à partir de la séance 3)

Copiez `booking_service` en `<nom>_service` et ajoutez ses contrats dans `pyproject.toml`.

## Bibliothèques suggérées (à partir de la séance 3)

| Besoin | Paquet |
|---|---|
| PostgreSQL | `asyncpg` ou `psycopg[binary]` (ou SQLAlchemy 2) |
| JWT / JWKS | `PyJWT[crypto]` ou `joserfc` |
| Mots de passe | `argon2-cffi` |
| Redis | `redis` (client asyncio inclus) |
| RabbitMQ | `aio-pika` |
| Rate limiting | `limits` / `slowapi` |

Épinglez toute nouvelle dépendance à une version exacte (`==`), puis `uv lock`.
