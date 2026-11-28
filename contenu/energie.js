/* ==========================================================================
   PRIX DE L'ÉNERGIE — calculateur d'économies.
   À vérifier tous les 3 à 6 mois (les prix bougent) ; changer `verifieLe` après mise à jour.
   ========================================================================== */
window.ENERGIE = {
  verifieLe: "2026-11-27",
  sources: [
    "Électricité : tarif réglementé option Base ≤ 6 kVA, 0,2001 €/kWh TTC depuis le 1er août 2026",
    "Gaz : prix repère CRE de novembre 2026, 0,1576 €/kWh TTC",
    "Fioul domestique : relevé DGEC d'octobre 2026, environ 1,95 €/L TTC",
  ],

  prixElectriciteKWh: 0.2001,
  prixGazKWh: 0.1576,
  prixFioulLitre: 1.95,
  kWhParLitreFioul: 10,

  // Rendement des chaudières existantes (part de l'énergie achetée qui chauffe vraiment la maison).
  rendementChaudiere: { gaz: 0.87, fioul: 0.85 },

  // Rendement saisonnier (SCOP) d'une pompe à chaleur air/eau en rénovation :
  // fourchette prudente → les économies s'affichent en fourchette.
  scop: { prudent: 2.5, favorable: 3.2 },

  // Facture annuelle acceptée par le calculateur (€).
  facture: { min: 300, max: 8000 },
};
