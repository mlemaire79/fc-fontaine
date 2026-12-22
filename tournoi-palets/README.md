# Tournoi de palet du FC Fontaine-le-Comte

Application statique pour les inscriptions, les qualifications, les phases finales, l’organisation et les archives PDF.

## Démarrer le site

Lancer le serveur Python 3 à la racine du dépôt pour inclure les ressources de `commun/`.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Ouvrir [le tournoi](http://127.0.0.1:8080/tournoi-palets/) ou [le règlement](http://127.0.0.1:8080/tournoi-palets/reglement.html). Aucune compilation ni installation de paquets JavaScript n’est nécessaire.

Les données sont enregistrées dans le navigateur. Utiliser le même profil et la même adresse, port compris, pour retrouver un tournoi. Télécharger le PDF depuis **Phases finales** avant de démarrer une nouvelle édition. Le PDF sert à consulter les résultats et ne permet pas de restaurer un tournoi.

## Structure

| Emplacement | Contenu |
| --- | --- |
| `index.html`, `reglement.html` | Pages du site |
| `src/css/style.css` | Styles, affichage public et impression |
| `src/js/tournoi.js` | Règles, tirages, classement et terrains |
| `src/js/app.js` | Navigation, sauvegarde locale, équipes et qualifications |
| `src/js/finales.js`, `organisation.js`, `reglement.js` | Interfaces des autres pages et onglets |
| `src/js/archive.js`, `logo-pdf.js` | Export PDF et copie embarquée du logo blanc |
| `src/img/` | Logos du club |
| `src/vendor/` | Bibliothèque pdf-lib et licence |
| `docs/references/` | Visuel de référence et photos des maillots |
| `tests/` | Tests des règles du tournoi |

## Tests

Avec Node.js installé, exécuter depuis `tournoi-palets/`.

```sh
node tests/tournoi.test.cjs
```

## Diffuser sur un deuxième écran

1. Configurer les deux écrans en mode étendu sur le Mac.
2. Dans le site, cliquer sur **Ouvrir l’écran public** et faire glisser le nouvel onglet sur le deuxième écran pour le détacher. Autoriser les fenêtres pop-up pour le site si Chrome le demande.
3. Appuyer sur **F** dans cette fenêtre pour passer en plein écran. Utiliser **Échap** pour en sortir.
4. Sur le poste organisateur, choisir la diffusion et le tour à montrer. Le tour sélectionné pour la saisie reste indépendant. Le mode automatique alterne les matchs et les pages du classement toutes les 20 secondes. Une fois les phases finales générées, **Défilement des tableaux · 20 s** affiche en boucle le Principal, le Challenge Principal s’il existe et la Consolante.

La fenêtre publique reçoit les résultats du poste organisateur sur le même ordinateur. Garder la page principale ouverte. Le mode **Écran d’accueil** permet de masquer les résultats pendant une pause.

## Suivi des inscriptions

Dans **Équipes**, saisir le tarif par doublette en euros. La case **Présente** sert au pointage et ne modifie pas le tirage. Seules les équipes cochées **Inscription réglée** entrent dans les encaissements. Un changement de tarif recalcule le bilan de toutes les équipes. Les paiements et les commentaires restent dans le navigateur et sont exclus de la diffusion publique et du PDF sportif.

Pour vérifier les calculs, exécuter `node tests/inscriptions.test.cjs`.

## Tableau de bord

L’onglet **Accueil** affiche le pointage, les encaissements, les bénévoles, les plaques et la progression des qualifications. Les alertes donnent accès aux éléments à compléter. Le nombre de plaques nécessaires correspond au maximum de rencontres simultanées en qualifications. Les équipes non pointées restent inscrites.

Pour suivre la progression, garder Accueil ouvert dans un deuxième onglet du même navigateur et saisir les modifications depuis un seul onglet. Pour tester les indicateurs, exécuter `node tests/accueil.test.cjs`.

## Sauvegardes de secours

Dans **Accueil → Sauvegardes de secours**, télécharger le JSON avant de changer de poste et régulièrement pendant le tournoi. Le fichier inclut les équipes, les joueurs, le pointage, les paiements, les commentaires, les bénévoles, les plaques, les horaires, les tirages et les résultats. Garder une copie privée sur un autre appareil. Le PDF sert uniquement à consulter les résultats.

Sur le poste de destination, ouvrir le site, choisir **Importer un fichier**, vérifier le résumé puis confirmer. L’import remplace le tournoi entier sans fusion. Fermer les autres onglets de saisie avant une restauration. L’historique local et les préférences de diffusion restent propres à chaque appareil.

Le navigateur conserve jusqu’à 30 copies locales, selon l’espace disponible. Des copies sont créées avant le tirage des qualifications, la première saisie de chaque rotation, le lancement et les tirages des phases finales, les annulations de tirages, la réinitialisation et la restauration. Utiliser **Créer une copie locale** pour ajouter un point de reprise à tout moment. Les copies locales disparaissent si les données du site sont effacées.

Tester la lecture des sauvegardes avec `node tests/sauvegardes.test.cjs`.

Pour projeter le parcours des équipes, sélectionner **Phase finale visuelle** dans **Diffusion**, puis choisir le tableau à présenter. Le Challenge Principal apparaît uniquement si le format le prévoit. Les pointillés indiquent les tours à tirer. Les branches se réorganisent après chaque tirage. Le premier tour spécial à dix équipes est présenté séparément, puisque les cinq gagnants et trois repêchés rejoignent ensemble les quarts.
