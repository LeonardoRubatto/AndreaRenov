# Brancher le formulaire : Google Sheet + emails automatiques

Environ 10 minutes, à faire **une fois**. Aucun serveur, aucun abonnement : tout tourne dans un compte Google.

## Avec quel compte Google ?

| | Compte d'Andreas | Un autre compte (en attendant son accès) |
|---|---|---|
| Notification « Nouveau prospect » | envoyée par Andreas à lui-même (voir étape 6) | arrive chez Andreas comme un email normal, qui sonne |
| Récapitulatif au prospect | part de l'adresse d'Andreas | part de **votre** adresse, au nom « Andreas — Rénov Conseil » ; les réponses vont à Andreas |
| Tableau des demandes | dans son Drive | dans **votre** Drive : le partager avec Andreas (bouton « Partager », droit de modification) |
| Données personnelles | Andreas en est seul gardien | vous les hébergez pour lui : le dire dans `confidentialite.html` (« Qui y a accès ») et le noter entre vous par écrit |

Le script fonctionne sans changement dans les deux cas : les notifications vont à `CONFIG.EMAIL_ANDREAS`.
Pour passer plus tard sur le compte d'Andreas : refaire les étapes 1 à 5 avec son compte, copier les lignes du
tableau (garder les colonnes de preuve), puis supprimer le premier déploiement et l'ancien tableau.

Ce que ça fait, à chaque demande envoyée par le site :

| | |
|---|---|
| Tableau | une ligne de plus dans l'onglet « Demandes » (date, prénom, téléphone, réponses, estimation, publicité d'origine, texte de la case cochée, date limite pour rappeler) |
| Andreas | un email « Nouveau prospect : Prénom · 06… · 4 800 € » avec un bouton « Appeler » → notification Gmail sur son téléphone |
| Prospect | s'il a donné son email : un récapitulatif aux couleurs du site, la suite des étapes et la mention France Rénov' (réponse directe possible) |

## 1. Créer le tableau

1. Sur [sheets.new](https://sheets.new) (avec le compte choisi), nommer le fichier « Demandes — site Andreas Rénov ».
2. Ne rien remplir : l'onglet « Demandes » et ses colonnes se créent tout seuls à la première demande.

> Vous avez déjà le tableau « Untitled » de l'ancien site Lovable ? Utilisez plutôt un nouveau fichier : les
> colonnes ne sont pas les mêmes. L'ancien reste consultable.

## 2. Coller le script

1. Dans le tableau : **Extensions → Apps Script**.
2. Effacer le contenu de `Code.gs`, puis coller **tout** le contenu de `backend/apps-script.gs`.
3. Vérifier le bloc `CONFIG` en haut (email, téléphone, domaine). Enregistrer (icône disquette).

## 3. Autoriser et tester

1. En haut de l'éditeur, choisir la fonction **`testerUneDemande`**, puis **Exécuter**.
2. Google demande l'autorisation : choisir le même compte → « Paramètres avancés » → « Accéder au projet (non sécurisé) »
   → **Autoriser**. (« Non sécurisé » veut seulement dire que Google n'a pas relu ce script ; c'est le vôtre.)
3. Résultat attendu :
   - une ligne « Test » dans l'onglet « Demandes » ;
   - deux emails dans la boîte d'Andreas (avec le logo en haut) : « Nouveau prospect : Test… » et « Votre simulation d'aides… ».
4. Supprimer la ligne de test.

## 4. Publier l'adresse de réception

1. **Déployer → Nouveau déploiement** → roue dentée → **Application Web**.
2. Description : `Site v1`. Exécuter en tant que : **Moi**. Accès : **Tout le monde**.
3. **Déployer**, puis copier l'**URL de l'application Web** (elle finit par `/exec`).
4. Ouvrir cette URL dans un navigateur : la page doit afficher « OK — réception des demandes… ».

## 5. Relier le site

Dans `contenu/site.js`, coller l'URL :

```js
envoiDemandes: { url: "https://script.google.com/macros/s/……/exec" },
```

Puis faire une vraie demande depuis le site (téléphone d'Andreas, son email) et vérifier la ligne et les deux emails.

> Modifier le script plus tard : après avoir collé la nouvelle version, **Déployer → Gérer les déploiements →
> crayon → Version : Nouvelle version → Déployer**. L'URL reste la même ; rien à changer sur le site.

## 6. La notification sur le téléphone

Sur le téléphone d'Andreas, dans l'application **Gmail** : Paramètres → le compte → Notifications : **Toutes**.

Le message « Nouveau prospect » part de son propre compte vers lui-même. Selon les téléphones, Gmail ne sonne pas
toujours pour un message qu'on s'envoie soi-même. **Faire le test de l'étape 5 téléphone en main.** S'il ne sonne pas :

- **Solution A (Gmail seul)** : dans Gmail sur ordinateur, créer un filtre « De : andreas.miambanzila@gmail.com, Objet :
  Nouveau prospect » → *Ne jamais envoyer dans le spam*, *Toujours marquer comme important*, *Appliquer le libellé
  « Prospects »*. Puis dans l'app Gmail : Paramètres → le compte → Gérer les libellés → Prospects → **Notifier pour
  chaque message**.
- **Solution B (application ntfy, gratuite)** : installer « ntfy » sur le téléphone, s'abonner à un sujet au nom
  impossible à deviner (par exemple `andreas-prospects-7k2q9x`), puis écrire ce même nom dans `NTFY_SUJET` du script
  et redéployer (étape 4, « Nouvelle version »). La notification dit seulement « Nouveau prospect — détails dans
  Gmail » : aucune donnée personnelle ne passe par ntfy.

## 7. Le tableau de bord « Suivi pubs » (optionnel, mais utile dès les premières publicités)

Il relie la dépense Meta aux demandes réellement reçues et aux devis signés, par annonce. Il ne touche ni au site
ni à la réception des demandes. À faire **une fois**, 5 minutes, avec le compte propriétaire du tableau.

1. Dans le tableau : **Extensions → Apps Script**. À gauche, **+ → Script**, nommer le fichier `tableau-de-bord`.
2. Coller **tout** le contenu de `backend/tableau-de-bord.gs`, enregistrer.
3. Choisir la fonction **`suiviCreerTableauDeBord`**, puis **Exécuter**. Autoriser comme à l'étape 3.
   Condition : l'onglet « Demandes » doit exister (il se crée à la première demande ou avec `testerUneDemande`).
4. Résultat : un onglet **« Suivi pubs »** (chiffres clés, tableau par annonce, 3 graphiques), un onglet **« Dépenses Meta »**,
   une colonne **« Devis signé (commission €) »** à droite de « Demandes » et une liste de choix dans « Statut de l'appel ».
5. Après un rechargement de la page, un menu **Suivi pubs** apparaît en haut : il relance la mise à jour (sans effacer les saisies).

Usage :
- **À chaque appel** : choisir le statut dans « Statut de l'appel » (À rappeler, Pas de réponse, Appelé, Non éligible,
  Éligible, Devis envoyé, Signé, Perdu). Après une signature, saisir la commission dans la colonne dédiée.
- **Chaque semaine** : dans « Dépenses Meta », une ligne par annonce (date, campagne, annonce, montant), recopiée de Meta Ads.
  Le nom de l'annonce doit être identique à celui de Meta (c'est lui qui arrive dans « Demandes » via `utm_content`).
- Ne pas renommer les titres de colonnes de « Demandes » : le tableau de bord les lit par leur titre.
- Les colonnes grises à droite de « Suivi pubs » alimentent les graphiques : ne pas les toucher.

## La preuve de la demande de rappel (obligatoire)

Depuis le 11 août 2026, appeler quelqu'un pour des travaux d'économies d'énergie sans sa demande est interdit
(Code de la consommation, article L. 223-1). Un appel qui **répond à sa demande** reste possible s'il est passé dans les
**5 jours ouvrables** et ne porte que sur ce qu'il a demandé, preuve à l'appui (article R. 223-4). Donc :

- ne jamais effacer les colonnes « Date », « Rappeler au plus tard le » et « Demande de rappel : texte coché » ;
- garder cette preuve **3 ans**, même quand le reste de la fiche est supprimé ;
- passé la date limite, ne plus appeler sans une nouvelle demande de la personne.

## Limites à connaître

- Gmail gratuit : 100 emails envoyés par jour par les scripts. Chaque demande en consomme 1 ou 2.
- Le site n'affiche « C'est noté » que si le script a bien répondu. En cas d'échec, le visiteur voit un message et le
  numéro d'Andreas : aucune demande n'est perdue en silence.
- Un même téléphone envoyé deux fois en moins de 10 minutes ne crée qu'une ligne.
