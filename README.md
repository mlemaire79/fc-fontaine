# FC Fontaine-le-Comte

Chaque site du club dispose de son propre dossier avec son code, ses tests et sa documentation.

## Sites

- [Tournoi de palets](tournoi-palets/) — inscriptions, organisation des matchs, résultats et affichage public.

## Lancer le tournoi de palets en local

Depuis la racine du dépôt, exécuter les commandes suivantes avec Python 3.

```sh
cd tournoi-palets
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvrir [le site](http://127.0.0.1:8080/) dans le navigateur. Consulter le [guide du tournoi](tournoi-palets/README.md) pour les sauvegardes et les tests.
