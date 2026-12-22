# Architecture

Le portail `index.html` relie les deux sites. Chaque tournoi conserve ses pages et sa logique métier dans son dossier. Les tests de palets restent dans `tournoi-palets/tests/`.

Les pages chargent `commun/css/club.css` avant leurs styles spécifiques. Le portail utilise aussi `commun/css/portail.css`. Les images du club sont dans `commun/img/`. Réserver `commun/js/` aux scripts utilisés par plusieurs sites.

La future API séparera les points d’entrée HTTP dans `api/routes/`, les traitements métier dans `api/services/` et les contrôles communs aux requêtes dans `api/middleware/`. Aucun serveur applicatif n’est requis actuellement.
