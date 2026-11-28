/* ==========================================================================
   PRIX D'UNE POMPE À CHALEUR AIR/EAU (page prix.html)
   Uniquement des chiffres publiés par une source officielle, jamais une fourchette « du marché » sans origine.
   Source : guide ADEME « Comment choisir sa pompe à chaleur ? », tableau « Coûts moyens d'installation (en € HT) ».
   Les prix du matériel et de la pose y viennent de l'étude Observ'ER de juin 2025 (ventes de 2024).
   Après modification : changer `verifieLe`, puis lancer `node --test tests/simulateur.test.mjs`.
   ========================================================================== */
window.PRIX = {
  verifieLe: "2026-11-28",
  source: {
    titre: "ADEME, guide « Comment choisir sa pompe à chaleur ? », décembre 2025",
    court: "Guide ADEME, décembre 2025",
    url: "https://librairie.ademe.fr/index.php?controller=attachment&id_attachment=8284",
    releve: "prix moyens relevés par Observ’ER sur les ventes de 2024",
  },
  puissance: "10 à 12 kW",
  materielHT: 14900,
  poseHT: 2060,
  tva: 5.5, // pompe à chaleur air/eau dans un logement de plus de 2 ans

  // Champ « Le montant de votre devis » : limites acceptées, en euros TTC.
  devis: { min: 8000, max: 40000 },
};
