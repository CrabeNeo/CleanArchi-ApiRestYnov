# domain/

Les règles métier et les données qu'elles protègent : ce qui resterait vrai si TicketHub n'avait ni base de données, ni API, ni framework.

- Aucun import de paquet npm (seul `node:` est toléré) ni des autres couches : `npm run lint:archi` le vérifie.
- Le domaine ne lit jamais l'heure ni ne fabrique d'identifiant lui-même : on les lui donne.
- Les erreurs disent ce qui s'est passé, avec un `code` stable ; aucun code HTTP ici.

La forme (classes, fonctions, un ou plusieurs fichiers) est libre.
