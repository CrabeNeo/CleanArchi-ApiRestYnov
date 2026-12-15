# infrastructure/

Les implémentations techniques des interfaces définies par l'application : stockage (en mémoire en séance 2, PostgreSQL en séance 3), accès au catalogue, horloge système, générateur d'identifiants, application FastAPI (`http/`).

Ce paquet a le droit d'importer `application` et `domain`, jamais l'inverse.

`main.py` (composition root) et `facade.py` (point d'entrée du banc d'essai) sont les seuls modules qui assemblent les couches.
