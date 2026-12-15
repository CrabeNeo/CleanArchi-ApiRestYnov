# Mission 2 – Le cœur métier, à votre façon (jour 1, après-midi)

**Situation** : [`situations/02-ticket-po.md`](../situations/02-ticket-po.md) · **Contrat** : [`contrat/facade-coeur-metier.md`](../contrat/facade-coeur-metier.md)

## Ce que vous allez apprendre à faire

- Traduire des règles métier en code testable, sans base ni HTTP
- Lire le code d'une autre équipe et le mettre en défaut par un test
- Absorber un changement de règle, et mesurer ce qu'il coûte
- Relire de façon critique un code généré par une IA

## Mise en place

Copiez le starter de votre langage (`starters/typescript` ou `starters/python`) à la racine de votre dépôt d'équipe, puis lancez le banc d'essai :

```bash
npm ci && npm run banc               # TypeScript
uv sync --extra dev && uv run pytest tests/banc   # Python
```

Les 14 tests échouent sur « À vous de jouer » : c'est le point de départ.

## Partie 1 – L'essai (1 h)

Écrivez le **cœur métier de la réservation** de façon à ce que le **banc d'essai** passe.

- **Une seule contrainte** : la façade `createBookingCore` / `create_booking_core`, décrite dans le contrat. Le banc n'appelle qu'elle.
- **Organisation libre** : vos fichiers, vos noms, vos classes ou vos fonctions. Tout dans la façade, c'est permis pendant l'essai.
- Stockage **en mémoire** ; aucun import de base de données ni de framework web.
- Faites passer les tests dans l'ordre qui vous arrange.

Notez dans `docs/decisions.md` les **deux choix** dont vous êtes le moins sûrs, et pourquoi.

Dans une heure, une autre équipe reçoit votre code avec une consigne : le casser. Écrivez un code que vous seriez prêts à voir attaqué.

## Partie 2 – Confrontation : cassez le code des autres (15 min)

Vous recevez le dépôt d'une autre équipe.

1. Lancez son banc : passe-t-il vraiment ?
2. Écrivez **un test qui échoue** sur son code alors qu'il respecte le ticket TH-102. Pas un test de mauvaise foi : un cas que le ticket couvre et que son code rate.
3. Déposez-le en *issue* sur son dépôt : ce que vous observez, comment le reproduire, ce que ça coûterait en production.

Si vous ne trouvez rien, l'*issue* dit « rien trouvé » et liste ce que vous avez essayé.

## Partie 3 – Consolidation (40 min)

1. **Traitez les *issues* reçues** : chaque test adversarial entre dans votre dépôt (dans `test/` ou `tests/`, pas dans le banc), et vous le faites passer.
2. **Rangez** votre code dans `domain/`, `application/`, `infrastructure/` (chaque dossier a un README qui dit ce qui y va). La façade ne fait plus qu'assembler. Les noms et le découpage restent à vous.
3. **La règle de dépendance** est vérifiée automatiquement, en local et en CI :

```bash
npm run lint:archi           # TypeScript : dependency-cruiser
uv run lint-imports          # Python : import-linter
```

### Demande de changement

Pendant la consolidation, la product owner vous enverra une nouvelle règle. Vous aurez **10 minutes** pour l'intégrer : banc vert, plus un test qui prouve la nouvelle règle. Puis vous annoncerez vos chiffres :

| | |
|---|---|
| Fichiers modifiés | `git diff --stat` |
| Tests ajoutés ou changés | |
| Temps réel | |

## Preuve individuelle

Un membre de chaque équipe, tiré au sort. Deux minutes, son écran projeté, sans assistant : **« Montre-moi où vit cette règle dans votre code, et dis-moi pourquoi là. »** La règle est l'une de celles-ci : la limite de 10 places, le délai de 24 h, « pas plus que la capacité », « personne n'annule la réservation d'un autre ».

Ce n'est pas noté. C'est le format de l'oral du dernier jour.

## Livrables

- Le cœur métier, derrière la façade, rangé en couches
- Vos tests, dont les tests adversariaux reçus et celui de la demande de changement
- `docs/decisions.md` : vos deux choix les moins sûrs, et ce que vous en pensez après le débrief
- Le tag `seance-2`

## Vous avez terminé quand…

- [ ] Le banc **et** vos tests adversariaux sont verts, **en CI**
- [ ] La règle de dépendance est verte, **avec du code dans chaque couche**
- [ ] Le temps et les identifiants ne sont lus nulle part ailleurs que dans ce que le banc vous fournit (`now`, `nextId`)
- [ ] La demande de changement est intégrée, avec son test
- [ ] Chacun dans l'équipe sait montrer où vit chacune des quatre règles de la preuve individuelle
- [ ] Le tag `seance-2` est poussé

## Paliers

- **Socle** : tout ce qui précède.
- **Avancé** : écrivez trois tests de plus sur des cas que le banc n'a pas prévus (une réservation et une annulation simultanées, une quantité `NaN` ou `"2"`, une annulation à 23 h 59 puis à 24 h 01…), et faites-les passer.
- **Expert** : votre protection contre la survente tiendrait-elle si l'enregistrement d'une réservation devenait lui-même asynchrone (une base de données, demain) ? Écrivez un test qui le montre, avec un stockage en mémoire qui rend la main avant d'enregistrer, et expliquez votre réponse dans `docs/decisions.md`.

## Et l'IA ?

Elle est autorisée, ici comme partout dans le module, sans rien déclarer. Elle écrira vite un cœur qui passe la plupart des tests du banc. Ce qu'elle ne fera pas pour vous : trouver le cas limite qui casse le code du voisin, encaisser la demande de changement en dix minutes en sachant ce qu'elle touche, et relire la « PR de l'IA » du débrief (`pr-ia/02-cancel-booking.md`). Vous répondez de tout ce que vous livrez : lors de l'oral individuel, vous expliquerez et modifierez votre code sans assistant.
