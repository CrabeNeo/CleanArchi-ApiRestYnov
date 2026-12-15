# application/

Les cas d'utilisation (réserver, annuler, consulter…) : ils vont chercher ce dont ils ont besoin, font décider le domaine, enregistrent le résultat.

- Ils ne connaissent la technique (stockage, catalogue, horloge) qu'à travers des interfaces qu'ils définissent eux-mêmes, en langage métier.
- Aucun import de `infrastructure/`, ni de Fastify, pg, Redis… : `npm run lint:archi` le vérifie.

Les noms, le découpage et le style (classes ou fonctions) sont libres.
