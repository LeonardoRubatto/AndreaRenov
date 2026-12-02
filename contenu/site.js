/* ==========================================================================
   COORDONNÉES ET RÉGLAGES DU SITE — un seul endroit à modifier.
   Tout ce qui est ici s'affiche automatiquement sur toutes les pages.
   (Le script Google Apps Script a sa propre copie de l'email : voir backend/apps-script.gs, bloc CONFIG.)
   ========================================================================== */
window.SITE = {
  nom: "Andreas Rénov Conseil",
  conseiller: "Andreas",
  activite: "Conseiller indépendant en rénovation énergétique (apporteur d'affaires)",

  telephone: { affiche: "07 79 96 93 52", international: "+33779969352" },
  email: "andreas.miambanzila@gmail.com",
  siret: "10665517800015",

  // ⚠️ À CONFIRMER : nom de domaine définitif (sert aux balises de partage et au plan du site).
  domaine: "https://andreasrenov.fr",

  // ⚠️ À RENSEIGNER pour les mentions légales (obligatoires avant publication).
  editeur: {
    nomComplet: null,            // ex. "Andreas Nom" — nom et prénom de l'entrepreneur
    adresse: null,               // ex. "12 rue …, 91000 Ville"
  },
  hebergeur: {
    nom: null,                   // ex. "Cloudflare, Inc." ou "GitHub, Inc."
    adresse: null,
    site: null,
  },

  // Adresse du script Google Apps Script qui reçoit les demandes (voir backend/INSTALLATION.md).
  // Tant qu'elle est vide, le formulaire affiche une erreur au lieu de faire semblant d'envoyer.
  envoiDemandes: { url: "https://script.google.com/macros/s/AKfycbxhr_9so065J25NN6WJX43Xh8CYfDRivICcDNisvL1CqiVfH1Dqb_-zi1vAaxfvtbc95Q/exec" },

  // Pixel Meta (publicités Facebook / Instagram). Ne se charge qu'après accord du visiteur.
  metaPixel: "1294371442574234",

  accueil: {
    simulationNote: "Gratuit · Aucun numéro de téléphone demandé",
    conseillerCout: "L’accompagnement est gratuit pour vous.",
    conseillerRemuneration: "Si vous signez un devis, l’installateur rémunère le conseiller. Cela ne change pas le prix de votre devis.",
    conseillerEtapeAppel: "Sous 24 h ouvrées, le conseiller vérifie avec vous vos aides et votre installation.",
    relanceTitre: "Faites le point sur vos aides",

    conseillerTitre: "Un accompagnement indépendant",
    conseillerDescription: "Vous pouvez faire vérifier votre estimation et être mis en relation avec un installateur certifié RGE. Votre conseiller indépendant suit le projet jusqu’à la mise en service.",
    estimationLegende: "d’aides publiques, hors prime énergie",
    estimationPrimeEnergie: "Une prime énergie (CEE) versée par un fournisseur peut s’ajouter. Faisons le point sur le total de vos aides lors d’un appel sans engagement.",
    verificationAidesSupplementaires: "Vérifier si je peux obtenir plus",
    verificationEstimation: "Vérifier l’estimation",
    rappelIntro: "En quelques minutes, je vérifie votre estimation et les aides complémentaires qui peuvent s’appliquer à votre projet. Sans engagement.",
    derouleTitre: "Après votre estimation",
  },

  delaiRappel: "sous 24 h ouvrées",

  // Zone d'intervention. restreinte: false → toute la France métropolitaine est acceptée.
  // Passer à true pour n'accepter que les départements listés.
  zone: {
    restreinte: false,
    departements: [
      "01", "02", "03", "05", "08", "10", "14", "15", "19", "21", "23", "25", "27", "28", "38", "39", "42", "43",
      "45", "51", "52", "54", "55", "57", "58", "59", "60", "61", "62", "63", "67", "68", "69", "70", "71", "73",
      "74", "75", "76", "77", "78", "80", "87", "88", "89", "90", "91", "92", "93", "94", "95",
    ],
  },
};
