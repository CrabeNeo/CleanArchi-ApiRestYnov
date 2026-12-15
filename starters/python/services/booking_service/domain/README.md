# domain/

Les règles métier et les données qu'elles protègent : ce qui resterait vrai si TicketHub n'avait ni base de données, ni API, ni framework.

- Python pur : aucun import des autres couches ni de FastAPI, Pydantic… (`uv run lint-imports` le vérifie).
- Le domaine ne lit jamais l'heure ni ne fabrique d'identifiant lui-même : on les lui donne.
- Les erreurs disent ce qui s'est passé, avec un attribut `code` stable ; aucun code HTTP ici.

La forme (classes, dataclasses, fonctions, un ou plusieurs modules) est libre.
