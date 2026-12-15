# Situation 2 – Le ticket du product owner

> **TH-102** · Réserver et annuler, sans survente
> **Rapporteuse :** Nadia B., product owner
> **Priorité :** haute
> **Contexte :** reprise du prototype, suite à l'incident de survente

Camille a lu vos audits. Sa décision : on repart sur une base saine, en commençant par le plus important, les règles de réservation. Voici ce que j'attends, avec des exemples. Quand un cas n'est pas couvert, venez me voir **avant** de coder.

## Réserver

- De **1 à 10 places** par réservation, sur un événement **publié** et **pas encore commencé**.
- Un événement en brouillon ou annulé ne se réserve pas.
- Événement de 10 places, 9 vendues : je demande 2 places → **refusé**, on me dit qu'il n'en reste qu'une. Je demande 1 place → accepté.
- Le total, c'est quantité × prix. **Au centime près.** Trois places à 19,90 €, c'est 59,70 €, pas 59,699999.

## Annuler

- Le titulaire peut annuler **jusqu'à 24 h avant** le début. Après, c'est non.
- Une réservation annulée **libère ses places**. On n'annule pas deux fois.
- Personne ne voit ni n'annule la réservation d'un autre. Pour lui, elle n'existe pas.

## Suite à l'incident

Le week-end dernier, nous avons vendu 14 places de trop. Je ne veux plus jamais revivre ça.

**8 demandes de 2 places en même temps sur un événement de 10 places → exactement 5 acceptées.**

Je veux une **preuve automatique**, qui tourne **en moins d'une seconde**. Pas une promesse, pas une relecture : un test, dans la CI.

## Ce qui n'est pas dans ce ticket

Pas d'API HTTP ni de base de données pour l'instant : on veut d'abord des règles justes et prouvées. Le branchement viendra ensuite.

Nadia
