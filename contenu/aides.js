/* ==========================================================================
   BARÈMES DES AIDES — à mettre à jour quand l'État change les règles.
   Source unique du simulateur : aucun montant n'est écrit ailleurs dans le site.

   Comment vérifier : guide Anah « Les aides financières en <année> » (lien ci-dessous),
   pages « Plafonds de ressources » et « MaPrimeRénov' pour une rénovation par geste ».
   Après modification : changer `verifieLe`, puis lancer `node tests/simulateur.test.mjs`.
   ========================================================================== */
window.AIDES = {
  verifieLe: "2026-11-27",
  source: {
    titre: "Guide Anah « Les aides financières en 2026 », édition de septembre 2026",
    court: "Barème Anah au 1er janvier 2026",
    repere: "Montants du barème Anah 2026", // repère affiché sous le bouton d’accueil
    url: "https://www.anah.gouv.fr/document/guide-des-aides-financieres-0226",
  },

  // Départements dont les plafonds « Île-de-France » s'appliquent.
  departementsIDF: ["75", "77", "78", "91", "92", "93", "94", "95"],

  // Plafonds de revenu fiscal de référence (RFR) au 1er janvier 2026.
  // Pour chaque taille de foyer : [très modestes, modestes, intermédiaires]. Au-delà : revenus supérieurs.
  plafonds: {
    IDF: {
      1: [24031, 29253, 40851],
      2: [35270, 42933, 60051],
      3: [42357, 51564, 71846],
      4: [49455, 60208, 84562],
      5: [56580, 68877, 96817],
      parPersonneEnPlus: [7116, 8663, 12257],
    },
    horsIDF: {
      1: [17363, 22259, 31185],
      2: [25393, 32553, 45842],
      3: [30540, 39148, 55196],
      4: [35676, 45735, 64550],
      5: [40835, 52348, 73907],
      parPersonneEnPlus: [5151, 6598, 9357],
    },
  },

  // Profils de revenus, dans l'ordre des plafonds ci-dessus.
  profils: [
    { id: "bleu", nom: "Bleu", categorie: "revenus très modestes", couleur: "#2f55b5" },
    { id: "jaune", nom: "Jaune", categorie: "revenus modestes", couleur: "#d9a800" },
    { id: "violet", nom: "Violet", categorie: "revenus intermédiaires", couleur: "#7a4fb3" },
    { id: "rose", nom: "Rose", categorie: "revenus supérieurs", couleur: "#d8578e" },
  ],

  // MaPrimeRénov' par geste — forfaits (0 = non éligible).
  pompeAChaleurAirEau: { bleu: 5000, jaune: 4000, violet: 3000, rose: 0 },
  deposeCuveFioul: { bleu: 1200, jaune: 800, violet: 400, rose: 0 },
  plafondDepensePAC: 12000,
  // Cumul MaPrimeRénov' + CEE plafonné à ce pourcentage de la dépense éligible.
  ecretement: { bleu: 0.9, jaune: 0.75, violet: 0.6, rose: 0 },

  // Conditions sur le logement.
  ageMinimumLogement: 15,
  exceptionFioulMoinsDe15Ans: true, // un logement plus récent reste éligible s'il remplace une chaudière fioul

  // Prime CEE « Coup de pouce chauffage » : montant fixé par chaque fournisseur d'énergie.
  // Ne JAMAIS inventer de chiffre ici : laisser null.
  ceeMontant: null,

  // Panne de chauffage en hiver : travaux possibles avant le dépôt du dossier.
  panneHiver: { du: "1er octobre", au: "30 avril", delaiDepot: "2 mois" },

  franceRenov: { telephone: "0 808 800 700", site: "https://france-renov.gouv.fr" },
};
