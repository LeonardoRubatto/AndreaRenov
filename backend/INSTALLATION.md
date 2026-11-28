# Brancher le formulaire : Google Sheet + emails automatiques

Environ 10 minutes, à faire **une fois**, connecté au compte Google d'Andreas
(`andreas.miambanzila@gmail.com`). Aucun serveur, aucun abonnement : tout tourne dans son compte Google.

Ce que ça fait, à chaque demande envoyée par le site :

| | |
|---|---|
| Tableau | une ligne de plus dans l'onglet « Demandes » (date, prénom, téléphone, réponses, estimation, publicité d'origine) |
| Andreas | un email « Nouveau prospect : Prénom · 06… · 4 800 € » avec un bouton « Appeler » → notification Gmail sur son téléphone |
| Prospect | s'il a donné son email : un récapitulatif + la présentation des services, envoyé depuis la boîte d'Andreas (réponse directe possible) |

## 1. Créer le tableau

1. Sur [sheets.new](https://sheets.new) (compte d'Andreas), nommer le fichier « Demandes — site Andreas Rénov ».
2. Ne rien remplir : l'onglet « Demandes » et ses colonnes se créent tout seuls à la première demande.

> Vous avez déjà le tableau « Untitled » de l'ancien site Lovable ? Utilisez plutôt un nouveau fichier : les
> colonnes ne sont pas les mêmes. L'ancien reste consultable.

## 2. Coller le script

1. Dans le tableau : **Extensions → Apps Script**.
2. Effacer le contenu de `Code.gs`, puis coller **tout** le contenu de `backend/apps-script.gs`.
3. Vérifier le bloc `CONFIG` en haut (email, téléphone, domaine). Enregistrer (icône disquette).

## 3. Autoriser et tester

1. En haut de l'éditeur, choisir la fonction **`testerUneDemande`**, puis **Exécuter**.
2. Google demande l'autorisation : choisir le compte d'Andreas → « Paramètres avancés » → « Accéder au projet (non sécurisé) »
   → **Autoriser**. (« Non sécurisé » veut seulement dire que Google n'a pas relu ce script ; c'est le vôtre.)
3. Résultat attendu :
   - une ligne « Test » dans l'onglet « Demandes » ;
   - deux emails dans la boîte d'Andreas : « Nouveau prospect : Test… » et « Votre simulation d'aides… ».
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

## Limites à connaître

- Gmail gratuit : 100 emails envoyés par jour par les scripts. Chaque demande en consomme 1 ou 2.
- Le site n'affiche « C'est noté » que si le script a bien répondu. En cas d'échec, le visiteur voit un message et le
  numéro d'Andreas : aucune demande n'est perdue en silence.
- Un même téléphone envoyé deux fois en moins de 10 minutes ne crée qu'une ligne.
