# Environnements

| Usage | Adresse ou Worker | Base D1 | Dossier généré |
|---|---|---|---|
| Développement | http://localhost:8787 | fc-fontaine-db-local sur le Mac | dist |
| Préproduction | fc-fontaine-dev | fc-fontaine-db-dev | dist-preproduction |
| Production | fc-fontaine | fc-fontaine-db-prod | dist-production |

Conserver le nom du Worker de production et son adresse habituelle. Utiliser un autre sous-domaine pour la préproduction. Deux chemins sur le même domaine partageraient le stockage du navigateur.

## Sur le Mac

Avec Node.js 24 et npm, exécuter depuis la racine du dépôt les commandes suivantes.

```sh
npm ci
npm test
npm run dev
```

Wrangler utilise la base locale sous `.wrangler/state/`. Pour tester la connexion dans un autre terminal, lancer `npx wrangler d1 execute DB --local --command "SELECT 1"`. Les versions compilées locale et de préproduction affichent un repère jaune. Le serveur Python à la racine sert uniquement les sources statiques sans repère.

## Préparer Cloudflare

Se connecter avec `npx wrangler login`, vérifier le compte du club avec `npx wrangler whoami` puis consulter `npx wrangler d1 list`. Créer uniquement les bases manquantes. Refuser toute proposition de modification automatique de la configuration.

```sh
npx wrangler d1 create fc-fontaine-db-dev
npx wrangler d1 create fc-fontaine-db-prod
```

Le script de publication recherche le nom exact de la base dans le compte actif et remplace l’identifiant provisoire de la cible dans un fichier temporaire. Une base absente ou ambiguë bloque la publication. Aucune migration ni importation automatique.

## Publier

1. Vérifier les tests puis lancer `npm run deploy:preproduction`.
2. Tester sur l’adresse du Worker de préproduction avec des données fictives. Vérifier le repère jaune.
3. Après validation, depuis la même révision et en dehors du tournoi, lancer `npm run deploy:production -- --confirmer-production`.

Utiliser ces scripts pour publier. Une commande Wrangler directe contourne les contrôles du script. Pour vérifier le build seul sans publier, utiliser `npx wrangler deploy --dry-run --env preproduction` ou `npx wrangler deploy --dry-run --env production`. Ces simulations ne vérifient pas les ressources distantes.

La confirmation protège contre les erreurs de commande. Pour contrôler les droits, limiter les accès Cloudflare de production aux responsables habilités et vérifier les éventuels déploiements automatiques configurés dans le tableau de bord.
