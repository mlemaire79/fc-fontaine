# Déploiement statique

Depuis la racine, préparer et vérifier le contenu public avec Python 3 et un shell POSIX.

```sh
sh build.sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Ouvrir [le portail](http://127.0.0.1:8080/) et tester les deux liens. Ajouter les nouvelles ressources publiques dans `build.sh` lorsque les sites évoluent.

Avec Wrangler installé et connecté au compte Cloudflare du club, lancer `npx wrangler deploy` depuis la racine. Wrangler exécute le script puis publie le dossier `dist/` sur le Worker `fc-fontaine`. Les tests, la documentation interne et les dossiers API et base de données restent hors du site.
