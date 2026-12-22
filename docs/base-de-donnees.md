# Stockage des données

Le tournoi de palets conserve son état et son historique dans le stockage local du navigateur (`localStorage`). Un changement de domaine ou de port donne accès à un stockage distinct. Exporter une sauvegarde avant de changer d’adresse et la restaurer sur le nouveau site.

Voir le [guide des palets](../tournoi-palets/README.md).

Aucune base distante n’est configurée. Le dossier `database/migrations/` accueillera les évolutions du schéma et `database/seeds/` les jeux de données d’initialisation.
