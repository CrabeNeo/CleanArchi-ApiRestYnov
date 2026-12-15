# ADR 001 – Architecture cible : trois services, en couches, réservation atomique

## Statut
Proposé

## Contexte
Le prototype v0 est un monolithe d'un seul fichier (`server.ts`, ~110 lignes) : HTTP, SQL, règles métier et e-mail sont mélangés, avec une seule base. Faits observés ou lus dans le code :

- **Survente reproduite** : 30 `POST /bookings` simultanés → 26 acceptées, 4 refusées (capacité à compléter avec la sortie de `npm run incident` ; le README annonce 16 places vendues pour 10).
- **Cause lue dans le code** (`server.ts:84-92`) : `SELECT SUM(qty)` → `if` → `INSERT` sont trois étapes séparées, sans transaction ni verrou ; les requêtes concurrentes lisent toutes le même `taken`. *Hypothèse tant qu'un test de concurrence ne l'a pas démontrée.*
- **E-mail dans la requête** (l.95) : une panne SMTP fait échouer ou bloque une réservation.
- **Autres défauts lus, non encore reproduits** : injection SQL (`ILIKE '%${search}%'`, l.62), stack trace renvoyée au client (l.44), `qty` non validé (l.77), aucun test automatisé.
- Aucune règle métier ne peut être testée sans HTTP, Postgres et SMTP.

Contraintes du besoin : pas de survente, réservation de 1 à 10 places, annulation jusqu'à 24 h avant, billet par e-mail, API sécurisée et protégée contre les abus.

## Options envisagées
1. **Monolithe corrigé sur place** (une transaction dans `server.ts`). Apporte : correction rapide. Coûte : fichier toujours monolithique, règles intestables sans infrastructure, e-mail toujours couplé. **Écartée.**
2. **Compteur `reserved` seul**, sans changer le reste. Apporte : lecture plus rapide. Coûte : ne corrige rien seul, la séquence lire/décider/écrire reste non atomique. **Écartée.**
3. **Monolithe structuré en couches.** Apporte : règles isolées et testables, une seule base, pas de réseau. Coûte : panne ou charge du catalogue touche aussi la réservation, déploiement commun. **Écartée** : le module vise les services et l'e-mail doit être découplé.
4. **Un service par verbe métier** (créer, publier, réserver, annuler, exporter…). Apporte : granularité maximale. Coûte : transactions réparties et nombreux appels entre services. **Écartée** : trop fin pour l'équipe et le besoin.
5. **Trois services (Catalogue, Réservation, Notification), chacun en couches, avec une réservation atomique en base** (retenue). Apporte : la règle critique vit dans un seul service, l'e-mail est isolé, chaque service évolue seul. Coûte : échanges réseau, cohérence à terme, plus d'exploitation.

## Décision
Nous retenons l'option 5.

**1. Trois services, chacun avec sa propre base (aucune base partagée)**

| Service | Responsabilité | Données |
|---|---|---|
| **Catalogue** | Créer et publier les événements (brouillon → publié), les consulter | événements |
| **Réservation** | Réserver, annuler jusqu'à 24 h avant, exporter, **garantir l'absence de survente** | réservations, copie locale des événements publiés (id, capacité, prix, date) |
| **Notification** | Envoyer le billet par e-mail | journal des envois |

**2. Échanges**
- **Catalogue → Réservation** : asynchrone. Catalogue publie `EvenementPublié` / `EvenementModifié` sur un broker ; Réservation met à jour sa copie locale. Réserver ne dépend pas de la disponibilité du Catalogue.
- **Réservation → Notification** : asynchrone. Réservation publie `RéservationConfirmée` après le `COMMIT`, via une table d'envoi (*outbox*) pour ne pas perdre le message.
- **Client → services** : HTTP, derrière une passerelle qui porte l'authentification et la limitation de débit.

**3. Organisation interne de chaque service (couches)**
- `domain` : entités (`Event`, `Booking`) qui portent les règles (quantité de 1 à 10, total, statut).
- `application` : use cases (`BookTickets`, `CreateEvent`…) qui ne connaissent que des ports (`EventRepository`, `BookingRepository`, `TicketMailer`).
- `infrastructure` : adaptateurs Postgres et e-mail.
- `routes` : reçoit la requête HTTP, valide l'entrée, appelle le use case, traduit les erreurs métier en codes (`EventSoldOutError` → 409) et ne renvoie jamais de stack trace.

**4. Réservation atomique.** `BookingRepository.reserve` est atomique par contrat : dans une transaction, `UPDATE events SET reserved = reserved + $qty WHERE id = $id AND reserved + $qty <= capacity` (0 ligne modifiée = complet), puis `INSERT` de la réservation, puis `COMMIT`. L'e-mail est émis après le `COMMIT`, jamais dans la transaction. Les requêtes SQL sont paramétrées uniquement.

**5. Tests dans `tests/`** : unitaires (domain, use cases, repositories en mémoire), intégration (repositories sur un vrai Postgres) et **test de concurrence** (30 réservations en parallèle, capacité 10, exactement 10 vendues). Ce dernier est écrit en premier et doit échouer sur l'implémentation naïve avant la correction.

## Conséquences
- ✅ La survente se corrige en un seul endroit, et un test automatisé le prouve.
- ✅ Une panne du Catalogue ou du mailer n'empêche pas de réserver.
- ✅ Injection SQL, fuite de stack trace, `qty` non validé : un point de correction et un test chacun.
- ✅ Les règles métier se testent en millisecondes, sans Docker.
- ❌ Cohérence à terme : une capacité modifiée dans le Catalogue n'est visible dans Réservation qu'après traitement du message.
- ❌ Plus d'exploitation : un broker, trois déploiements, CI et tests d'intégration plus lourds ; plus de fichiers et de câblage.
- ⚠️ Des repositories en mémoire ne montrent jamais la survente (appels traités un par un) : seul le test sur Postgres fait foi.
- ⚠️ Messages perdus ou rejoués : les consommateurs doivent être idempotents. Si l'équipe ne tient pas le coût d'exploitation, nous reviendrons à l'option 3, avec les mêmes frontières internes. Si un seul événement concentre un trafic que le verrou de ligne ne supporte pas, nous réévaluerons (file de réservation, stock réparti).
- ⚠️ Choix du broker (par exemple RabbitMQ) et de la passerelle à confirmer dans un ADR séparé.

> Un ADR accepté n'est pas modifié : on en écrit un nouveau qui le remplace.
