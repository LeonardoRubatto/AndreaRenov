/* ==========================================================================
   SAISON — accroche, photo plein écran et encart du haut de page.
   active: "auto" choisit selon le mois (moisHiver ci-dessous) ; "hiver" ou "ete" force une saison.
   Photos disponibles (assets/img/) : "maison-lierre", "cheminee", "pac-brique", "pac-facade"
   (chacune existe en version verticale « -portrait » pour les téléphones, générée par design/tools/images.py).
   fond : dégradé derrière le questionnaire : "aube" (nuit bleue vers miel), "lumiere" (clair) ou "miel".
   Pour une nouvelle campagne : copier un bloc, le renommer, et mettre son nom dans `active`.
   Titre court : il doit tenir en 3 ou 4 lignes sur un téléphone.
   ========================================================================== */
window.SAISON = {
  active: "auto",
  moisHiver: [10, 11, 12, 1, 2, 3, 4],

  hiver: {
    titre: "Quelles aides pour remplacer votre chaudière ?",
    sousTitre: "Une estimation claire, en six questions.",
    photo: "cheminee",
    photoAlt: "Toit d’une maison à l’aube, la fumée de la chaudière s’élève dans la lumière dorée.",
    photoPosition: "30% 35%",
    photoPositionMobile: "38% 30%",
    photoLegende: "",
    encart: null,
    fond: "aube",
  },

  ete: {
    titre: "Préparez l’hiver : quelles aides pour une pompe à chaleur ?",
    sousTitre: "Une estimation claire, en six questions.",
    // Choisie le 28/11/2026. Ancienne photo : "pac-brique". Autre essai non retenu, gardé au cas où : la maison aux
    // volets bleus (design/photos-sources/PHOTOS-NON-CHOISIES.md).
    photo: "maison-lierre",
    photoAlt: "Maison ancienne couverte de lierre, au fond d’un jardin aux haies taillées, un après-midi d’été.",
    photoPosition: "50% 50%",
    photoPositionMobile: "50% 50%",
    photoLegende: "",
    encart: null,
    fond: "aube",
  },
};
