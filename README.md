# Andreas Rénov Conseil — site du simulateur d'aides pompe à chaleur

Page d'atterrissage des publicités Meta (Facebook, Instagram) : le visiteur fait la simulation de ses aides
MaPrimeRénov' pour remplacer sa chaudière par une pompe à chaleur, voit le calcul, et laisse son numéro pour
qu'Andreas le rappelle.

Site **statique** : des fichiers HTML, CSS et JavaScript, sans serveur ni base de données. Il s'ouvre en
double-cliquant sur `index.html` et se publie sur n'importe quel hébergeur de fichiers (Cloudflare Pages,
GitHub Pages, Netlify, OVH…). Les demandes partent vers un Google Sheet via Google Apps Script (`backend/`).

## Ce qu'on modifie, et où

| Je veux changer… | Fichier | Ensuite |
|---|---|---|
| Les montants ou plafonds des aides (nouvelle loi, nouvelle année) | `contenu/aides.js` | changer `verifieLe`, `node design/tools/faq.mjs`, lancer les tests |
| L'accroche, la photo ou l'encart du haut selon la saison | `contenu/saison.js` | rien |
| Les prix de l'énergie (calculateur d'économies) | `contenu/energie.js` | changer `verifieLe` |
| Le prix moyen d'une pompe à chaleur (page Prix) | `contenu/prix.js` | changer `verifieLe`, lancer les tests |
| Les questions fréquentes | `contenu/faq.js` | citer le texte officiel dans `source`, puis `node design/tools/faq.mjs` |
| Le dégradé derrière le questionnaire (`aube`, `lumiere`, `miel`) | `contenu/saison.js`, réglage `fond` | aperçu : `index.html?fond=miel` (et `?saison=ete`) |
| Téléphone, email, domaine | `node design/tools/coordonnees.mjs --email … --domaine … --telephone …` | redéployer le script Google (voir `backend/INSTALLATION.md`, étape 4) |
| SIRET, nom de l'éditeur, adresse, hébergeur, zone, pixel Meta, délai de rappel | `contenu/site.js` | rien |
| Ajouter une photo | `design/photos-sources/` + une ligne dans `design/tools/images.py` | `python -I design/tools/images.py` |

Aucun montant n'est écrit en dur dans les pages : le simulateur, le devis et les emails lisent `contenu/`.

### Mettre à jour les aides (exemple : barème 2027)

1. Ouvrir le guide de l'Anah « Les aides financières en 2027 » (anah.gouv.fr → Anathèque).
2. Dans `contenu/aides.js` : recopier les plafonds de ressources (Île-de-France et hors Île-de-France), les forfaits
   « pompe à chaleur air/eau » et « dépose de cuve à fioul », le plafond de dépense et l'écrêtement. Mettre à jour
   `source` et `verifieLe`.
3. Dans `tests/simulateur.test.mjs` : remplacer les valeurs attendues par celles du nouveau guide.
4. Lancer `node --test tests/simulateur.test.mjs` : tout doit passer.
5. Si une règle change (pas seulement un chiffre), la logique est dans `assets/js/calcul.js`.

### Changer de saison

`contenu/saison.js` → `active: "auto"` bascule seul (hiver d'octobre à avril, été le reste de l'année).
Forcer une saison : `active: "hiver"` ou `active: "ete"`. Nouvelle campagne : copier un bloc, le renommer,
mettre son nom dans `active`.

## Avant la mise en ligne

- [ ] Compléter dans `contenu/site.js` : `editeur.nomComplet`, `editeur.adresse`, `hebergeur` (un bandeau orange
      sur les pages légales liste ce qui manque).
- [ ] Confirmer le domaine : `node design/tools/coordonnees.mjs --domaine https://…`.
- [ ] Brancher le formulaire (`backend/INSTALLATION.md`) et coller l'URL dans `contenu/site.js` → `envoiDemandes.url`.
- [ ] Faire une vraie demande depuis un téléphone et vérifier : ligne dans le Sheet, notification, email récapitulatif.
- [ ] Dans Meta Ads, utiliser l'URL avec les paramètres UTM (`?utm_source=meta&utm_campaign=…&utm_content=…`) :
      ils apparaissent dans le tableau.

## Publicités Meta

Événements envoyés au pixel (après « Accepter » seulement) : `PageView`, `SimulationResult` (résultat vu),
`Lead` (formulaire envoyé), `Contact` (clic sur le numéro de téléphone, une fois par page).
Aucune donnée personnelle n'est transmise à Meta.

URL de destination à coller dans chaque annonce (champ « Paramètres d'URL » de Meta) :

```
utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}
```

Les `{{…}}` sont remplacés par Meta ; les noms arrivent dans les colonnes Campagne et Annonce du tableau.
Les noms de campagne ne doivent contenir ni accent ni espace (utiliser `-`).

## Publier

Le dossier se publie tel quel : racine du dépôt = racine du site, aucune commande de build (Cloudflare Pages,
GitHub Pages, Netlify, OVH…). `backend/`, `design/` et `tests/` ne contiennent rien de secret mais ne servent pas
au site en ligne.

Deux appels réseau sont voulus : l'envoi du formulaire vers Google Apps Script, et le pixel Meta après accord.
Tout le reste (simulateur, calculs, photos, polices) fonctionne sans connexion, y compris en double-cliquant sur
`index.html`.

## Structure

```
index.html                  page principale : ouverture, simulateur, accompagnement, étapes, économies
prix.html                   (masquée pour l'instant, voir la fin de site.css) prix moyen (ADEME) et reste à payer selon le montant du devis
contact.html                page Contact (appel, email, estimation)
mentions-legales.html       éditeur, hébergeur, activité, « ce site n'est pas un site de l'État »
confidentialite.html        données recueillies, durée, droits, pixel Meta
contenu/                    ← les réglages (seuls fichiers à modifier au quotidien)
assets/css/site.css         la feuille de style
assets/js/calcul.js         règles du simulateur (fonctions pures, testées)
assets/js/simulateur.js     questions, devis, résultat, envoi de la demande
assets/js/economies.js      calculateur d'économies
assets/js/page-prix.js      relevé du prix moyen et reste à payer
assets/js/faq-html.js       mise en forme des questions fréquentes (page et outil)
assets/js/rendu.js          remplit les coordonnées et le pied de page depuis contenu/
assets/js/mesure.js         consentement + pixel Meta + origine UTM
assets/js/saison.js         applique la saison (texte, photo, dégradé)
assets/js/ecran.js          hauteur réellement visible (navigateurs d'Instagram et Facebook)
assets/js/guide.js          section « Après votre estimation » en étapes au défilement
assets/js/entete.js         en-tête transparent sur la photo, blanc ensuite
assets/js/lignes.js         lignes d'air chaud derrière le questionnaire
assets/js/mouvement.js      arrivée des blocs au défilement
backend/                    script Google Apps Script + guide d'installation
tests/                      tests des règles contre le guide Anah
design/tools/               changer les coordonnées, régénérer images et icônes
design/photos-sources/      photos pleine résolution
design/logo-source/         logo d'origine
```

## Vérifier

```
node --test tests/simulateur.test.mjs
python -m http.server 8765        puis http://localhost:8765
```
