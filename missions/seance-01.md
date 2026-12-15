# Mission 1 – Reprendre un prototype (jour 1, matin)

**Situation** : [`situations/01-message-cto.md`](../situations/01-message-cto.md)

## Ce que vous allez apprendre à faire

- Auditer un code existant sans l'avoir écrit
- Reproduire un incident avant de prétendre le corriger
- Vérifier ce qu'affirme un assistant IA, au lieu de le croire
- Proposer une architecture cible et la défendre
- Écrire une décision d'architecture (ADR)

## Partie 1 – L'audit (55 min)

Le prototype est dans `legacy/prototype-v0` (TypeScript et Python, au choix). Son README donne les commandes.

1. **Démarrez-le** et rejouez l'incident avec le script fourni. Combien de places sont vendues pour une capacité de 10 ? Obtenez-vous le même chiffre à chaque exécution ?
2. **Écrivez un test automatisé** de la règle « on ne vend pas plus de places que la capacité ». Allez aussi loin que possible, et notez tout ce qu'il vous a fallu démarrer, installer ou contourner.
3. **Listez les raisons de modifier** le fichier principal : chaque raison correspond à quelqu'un qui pourrait, un jour, demander un changement. Visez-en au moins sept.
4. **Demandez le même audit à un assistant IA.** Gardez sa réponse telle quelle.

**Interdit pour l'instant : corriger.** On ne répare pas ce qu'on n'a pas encore compris.

### Livrable

`docs/audit.md` dans votre dépôt, d'après `templates/audit.md`. Pour chaque constat : ce que vous avez **observé**, comment le **reproduire**, ce que ça **coûte** à TicketHub.

Un constat que personne n'a reproduit est une **hypothèse** : écrivez-le comme tel.

## Partie 2 – L'architecture cible (55 min)

Le besoin de TicketHub :

- Un **organisateur** crée des événements (brouillon), puis les **publie**
- Un **client** consulte le catalogue et **réserve** de 1 à 10 places
- **Pas de survente**, même avec des réservations simultanées
- Annulation possible **jusqu'à 24 h** avant l'événement
- Un **billet par e-mail** est envoyé après réservation
- L'organisateur peut **exporter** les réservations
- L'API doit être sécurisée, documentée et protégée contre les abus

Le besoin est volontairement flou par endroits. Quand il ne dit rien, c'est à vous de décider, et de l'écrire.

1. **Event storming express** (15 min) : les événements métier au passé (« Réservation confirmée »), les commandes qui les déclenchent, les acteurs.
2. **Frontières** (15 min) : regroupez, nommez vos contextes, décidez de vos services.
3. **Échanges** (15 min) : qui parle à qui ? En synchrone ou par message ? Que se passe-t-il si l'autre est en panne ?
4. **Décision** (10 min) : écrivez votre ADR.

Le nombre de services, leurs noms et leurs échanges **ne sont pas imposés**. Les routes exposées le seront à partir de la séance 3, par le contrat d'API commun.

### Livrables

- `docs/architecture.md` : un schéma **C4 niveau 2** (conteneurs : services, bases, broker) en Mermaid ou Excalidraw, et la description de vos échanges
- `docs/adr/001-architecture-cible.md`, d'après `templates/adr.md`

## Défense croisée (20 min)

Vous présentez votre ADR à une autre équipe en 3 minutes. Elle formule **une objection** et note **un point fort**, déposés en *issue* sur votre dépôt. Vous faites de même pour elle.

## Vous avez terminé quand…

- [ ] Vous savez rejouer la survente à la demande, et l'expliquer
- [ ] `docs/audit.md` distingue ce qui est reproduit de ce qui est supposé
- [ ] Votre ADR présente au moins une option écartée et au moins une conséquence négative de votre choix
- [ ] Vous avez reçu une objection, et vous y avez répondu dans l'*issue*
- [ ] Le tag `seance-1` est poussé

## Paliers

- **Socle** : tout ce qui précède.
- **Avancé** : dans l'audit, classez vos constats par coût pour l'entreprise et proposez un ordre de traitement.
- **Expert** : réservez trois places à 19,90 € et expliquez le total obtenu. Trouvez un second défaut que le script d'incident ne montre pas, et écrivez la commande qui le déclenche.

## Et l'IA ?

Elle est autorisée, ici comme partout dans le module, sans rien déclarer. Vous répondez de tout ce que vous livrez : l'épreuve individuelle du dernier jour (un oral ou un QCM, au choix) se passe sans assistant.
