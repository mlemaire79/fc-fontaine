# FC Fontaine-le-Comte

Chaque site du club dispose de son propre dossier avec son code, ses tests et sa documentation.

## Sites

- [Tournoi de palets](tournoi-palets/) — inscriptions, organisation des matchs, résultats et affichage public.
- [Tournois de foot](tournoi-foot/) — espace en préparation.

## Lancer le portail en local

Pour travailler avec D1 en local, utiliser Node.js 24, `npm ci` puis `npm run dev`. Consulter le [guide des trois environnements](docs/deploiement.md) avant toute publication.

### Aperçu statique sans D1

Depuis la racine du dépôt, exécuter les commandes suivantes avec Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvrir [le site](http://127.0.0.1:8080/) dans le navigateur. Consulter le [guide du tournoi](tournoi-palets/README.md) pour les sauvegardes et les tests.

## Ajouter un site

Créer un dossier à côté de `tournoi-palets/`. Charger `../commun/css/club.css` avant les styles propres au site et utiliser le blason `../commun/img/logo-fcfc-blanc.png`. Ajouter un lien de retour vers `../index.html` et une entrée dans le portail à la racine.

Servir le dépôt entier pour que les sites accèdent aux ressources communes.

## Repères techniques

- [Architecture et responsabilités des dossiers](docs/architecture.md)
- [Préparation du site et déploiement](docs/deploiement.md)
- [Stockage et sauvegardes](docs/base-de-donnees.md)
