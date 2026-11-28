# Photos gardées de côté

| Fichier | Essayée pour | Décision |
|---|---|---|
| `maison-volets-bleus-non-choisie.jpg` (« E2 », Camille La Brequa) | l'accueil d'été | **Non choisie** le 28/11/2026 : Leonardo a préféré la maison au lierre. Gardée au cas où il change d'avis. |

Pour la mettre à la place : dans `design/tools/images.py`, ajouter les deux lignes en commentaire (`maison-volets`),
lancer `python -I design/tools/images.py`, puis écrire `photo: "maison-volets"` dans le bloc `ete` de
`contenu/saison.js` (et adapter `photoAlt`). Sur téléphone, vérifier le cadrage : les volets passaient derrière le texte.

Page d'origine : https://unsplash.com/photos/QAFgjcZz-fI (licence Unsplash).
