# Audit du prototype TicketHub v0

Équipe : BoGoss · Date : 15/12/2026

## Résumé pour la direction technique

Trois lignes :
Les clients ont commandés mais des tickets ont été vendus en trop.
Le bloquage des ventes de places lorsque l'évènement est complet n'a pas l'air de fonctionner.

## Constats

Un tableau, classé du plus coûteux au moins coûteux pour l'entreprise.

| # | Constat | Observé ou supposé ? | Comment le reproduire | Ce que ça coûte |
| 0 | Manque d'architecture crucial| Observé| --------------------- | --------------- |
| 1 | Message d'erreur 400 et 200 identiques | Observé | requête | |
| 2 | La vérification du nombre de place dispo par event ne fonctionne pas | Supposé | | |

## Le test de la règle de capacité

- Jusqu'où sommes-nous allés ?
  Test incident et lecture de code
- Ce qu'il a fallu démarrer, installer ou contourner pour le lancer :
  npm install, docker compose et npm run start
- Durée d'une exécution :
  /

## Raisons de modifier le fichier principal

Une ligne par raison, avec la personne qui pourrait demander ce changement (produit, sécurité, exploitation, partenaire…) :

Il faut venir régler les codes d'erreur avec des messages détaillés et pertinents.(sécurité)
Il faut fix la fonction de vérification des places restantes.(produit/partenaire)
Venir séparer le code en plusieurs fichiers.(produit)

## Notre audit face à celui de l'assistant IA

| Constat | Nous | L'IA | Reproduit ? |
| ------- | :--: | :--: | :---------: |
|         |      |      |             |

- Ce qu'elle a vu et que nous avions manqué :
- Ce que nous avons vu et qu'elle a manqué :
- Ce qu'elle a affirmé de faux ou d'invérifiable :
