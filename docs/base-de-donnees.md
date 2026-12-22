# Stockage des données

Le tournoi de palets conserve son état et son historique dans le stockage local du navigateur (`localStorage`). Un changement de domaine ou de port donne accès à un stockage distinct. Exporter une sauvegarde avant de changer d’adresse et la restaurer sur le nouveau site.

Voir le [guide des palets](../tournoi-palets/README.md).

La future API utilisera la liaison `DB` de son [environnement](deploiement.md). Les données des palets restent dans le navigateur et aucune synchronisation D1 n’est active. Le dossier `database/migrations/` accueillera les évolutions du schéma et `database/seeds/` les jeux de données d’initialisation.
