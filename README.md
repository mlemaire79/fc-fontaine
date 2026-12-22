# FC Fontaine-le-Comte

Chaque site du club dispose de son propre dossier avec son code, ses tests et sa documentation.

## Sites

- [Tournoi de palets](tournoi-palets/) — inscriptions, organisation des matchs, résultats et affichage public.

## Lancer le portail en local

Depuis la racine du dépôt, exécuter les commandes suivantes avec Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvrir [le site](http://127.0.0.1:8080/) dans le navigateur. Consulter le [guide du tournoi](tournoi-palets/README.md) pour les sauvegardes et les tests.

## Ajouter un site

Créer un dossier à côté de `tournoi-palets/`. Charger `../commun/club.css` avant les styles propres au site et utiliser le blason `../commun/logo-fcfc-blanc.png`. Ajouter un lien de retour vers `../index.html` et une entrée dans le portail à la racine.

Servir le dépôt entier pour que les sites accèdent aux ressources communes.
