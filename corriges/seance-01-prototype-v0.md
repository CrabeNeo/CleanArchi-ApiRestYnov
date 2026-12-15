# Prototype v0 – les défauts plantés

> Corrigé de l'audit de la séance 1 : à publier aux étudiants **après** la séance (étape `corrige-01` de `formateur/publication/`). Chaque défaut a été reproduit sur les deux versions (TypeScript sur le poste, Python en conteneur) le 2026-12-10.

Le prototype (`tickethub-exercices/legacy/prototype-v0`) est volontairement plausible : il répond à « fais-moi une API de billetterie qui marche ». Voici ce que les équipes doivent trouver en séance 1, et comment le déclencher.

| # | Défaut | Comment le reproduire | Observé |
|---|---|---|---|
| 1 | **Survente** : lecture du nombre de places puis insertion, sans rien pour les lier | `npm run incident` / `uv run python incident.py` | TS : 12 à 26 places vendues pour 10 sur 4 exécutions. Python : 15, 10, 12 sur 3 exécutions (une exécution sans survente : faire relancer) |
| 2 | **Montants en flottants** | réserver 3 places à 19,90 € | `total: 59.699999999999996` |
| 3 | **Quantité négative acceptée** | `{"eventId":1,"qty":-3}` | 200, réservation de −3 places, total négatif ; libère artificiellement des places |
| 4 | **Validation absente, erreur technique exposée** | `{"eventId":1,"qty":"abc"}` | 500 avec le message d'erreur et la pile d'appels (TS : erreur SQL `invalid input syntax for type integer` ; Python : `TypeError`) |
| 5 | **Injection SQL** sur la recherche | `GET /events?search='` | 500 `unterminated quoted string…` : la valeur est concaténée dans la requête |
| 6 | **E-mail envoyé pendant la requête** | `docker compose stop mailpit`, puis réserver | 500 côté client alors que la réservation **est enregistrée** |
| 7 | **Ligne SQL renvoyée telle quelle** | toute réponse | colonnes internes exposées (`user_email`, `internal_notes`, `organizer_email`), noms en snake_case |
| 8 | **Aucune vérification d'appartenance** | `GET /bookings/1` avec n'importe quel `x-user-email` | 200 : la réservation d'un autre est lisible |
| 9 | **Identité déclarative** | changer l'en-tête `x-user-email` | n'importe qui se fait passer pour n'importe qui |
| 10 | **Règle métier dans le contrôleur**, code 400 et texte libre pour « complet » | lecture du code | impossible de tester la règle sans HTTP, PostgreSQL et SMTP |
| 11 | **Configuration en dur**, mot de passe de base compris ; aucun test ; pas de migration | lecture du code | |

Raisons de modifier le fichier principal (le record attendu est de sept ou plus) : format HTTP, validation, règle de capacité, calcul du prix, schéma SQL, contenu de l'e-mail, format de sortie, configuration, identité de l'utilisateur.

Ce que l'essai « écrire un test de la règle de capacité » doit faire constater : il faut PostgreSQL, un serveur SMTP, le serveur HTTP lancé et des données à nettoyer ; la règle n'est pas appelable sans une requête HTTP.

Les défauts 8 et 9 reviennent en séance 5, le 4 et le 7 en séance 3, le 6 en séance 7.
