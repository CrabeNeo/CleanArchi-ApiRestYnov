# infrastructure/

Les implémentations techniques des interfaces définies par l'application : stockage (en mémoire en séance 2, PostgreSQL en séance 3), accès au catalogue, horloge système, générateur d'identifiants, serveur HTTP (`http/`).

Ce dossier a le droit d'importer `application/` et `domain/`, jamais l'inverse.

`main.ts` (composition root) et `facade.ts` (point d'entrée du banc d'essai) sont les seuls endroits qui assemblent les couches.
