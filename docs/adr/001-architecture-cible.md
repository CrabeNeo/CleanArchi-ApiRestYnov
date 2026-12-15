# ADR 002 – Architecture en couches et réservation atomique

## Statut
Proposé

## Contexte
Le prototype v0 tient dans un seul fichier (`server.ts`, ~110 lignes) qui mélange HTTP, SQL, règles métier et envoi d'e-mail.
Faits observés en rejouant l'incident (30 `POST /bookings` simultanés sur un même événement) :

- **26 réponses 200 et 4 réponses 400** dans les logs ; la capacité de l'événement n'y figure pas (à compléter avec la sortie de `npm run incident`, le README annonce 16 places vendues pour 10).
- Cause lue dans le code (`server.ts:84-92`) : `SELECT SUM(qty)` → `if` → `INSERT` sont trois étapes séparées, sans transaction ni verrou. Les requêtes concurrentes lisent toutes le même `taken`. *Hypothèse tant qu'un test de concurrence ne l'a pas démontré.*
- Autres défauts lus dans le code, non encore reproduits : injection SQL (`ILIKE '%${search}%'`, l.62), stack trace renvoyée au client (l.44), `qty` non validé (l.77), e-mail envoyé dans la requête après l'`INSERT` (l.95), aucun test automatisé.

Aucune règle métier ne peut être testée sans HTTP, Postgres et SMTP.

## Options envisagées
1. **Corriger sur place** (transaction dans `server.ts`). Apporte : correction rapide de la survente. Coûte : le fichier reste monolithique, les règles restent intestables sans infrastructure, chaque défaut futur se corrige au même endroit.
2. **Ajouter un compteur `reserved` sur `events`, sans changer la structure.** Apporte : lecture plus rapide. Coûte : ne corrige rien seul ; la séquence lire/décider/écrire reste non atomique et la race condition subsiste. **Écartée** comme solution unique.
3. **Architecture en couches** (`domain`, `application`, `infrastructure`, `interface/http`) avec ports/adaptateurs, **plus** une réservation atomique en base, **plus** un dossier de tests. Apporte : règles isolées et testables, remplacement de Postgres ou du mailer sans toucher au métier. Coûte : plus de fichiers et de code d'assemblage pour une petite API.

## Décision
Nous adoptons l'option 3.

- Les entités (`Event`, `Booking`) portent les règles : quantité de 1 à 10, calcul du total, statut.
- Les use cases (`CreateEvent`, `BookTickets`…) orchestrent, et ne connaissent que des ports (`EventRepository`, `BookingRepository`, `TicketMailer`).
- Le port `BookingRepository.reserve` est **atomique par contrat** : une seule instruction `UPDATE events SET reserved = reserved + $qty WHERE id = $id AND reserved + $qty <= capacity` (ou `SELECT … FOR UPDATE` dans une transaction), suivie de l'`INSERT` dans la même transaction.
- Les requêtes SQL sont paramétrées uniquement ; la couche HTTP traduit les erreurs métier en codes (ex. `EventSoldOutError` → 409) et ne renvoie jamais de stack trace.
- Le dossier `tests/` contient trois niveaux : unitaires (domain, use cases, repositories en mémoire), intégration (repositories sur un vrai Postgres) et un **test de concurrence** (30 réservations en parallèle, capacité 10, exactement 10 vendues).
- Ordre de travail : le test de concurrence est écrit **en premier** et doit échouer sur l'implémentation naïve avant d'être corrigé.

## Conséquences
- ✅ Survente : corrigée par l'atomicité en base, vérifiée par un test automatisé et non plus par un script manuel.
- ✅ Injection SQL, fuite de stack trace, `qty` non validé : chacun a un point de correction unique et un test.
- ✅ Les règles métier se testent en millisecondes, sans Docker.
- ❌ Plus de fichiers et d'interfaces à maintenir ; il faut écrire le câblage (injection des dépendances).
- ❌ Les tests d'intégration et de concurrence exigent un Postgres (Docker ou Testcontainers), donc une CI plus lourde.
- ⚠️ Des repositories en mémoire donnent un faux sentiment de sécurité : JavaScript y traite les appels un par un et ne montre jamais la survente. Seul le test sur Postgres fait foi.
- ⚠️ Si le trafic dépasse ce qu'un verrou de ligne supporte (forte contention sur un seul événement), nous réévaluerons : file de réservation ou stock réparti.

> Un ADR accepté n'est pas modifié : on en écrit un nouveau qui le remplace.
