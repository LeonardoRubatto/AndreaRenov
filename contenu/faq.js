/* ==========================================================================
   QUESTIONS FRÉQUENTES (section « Vos questions » de la page d'accueil)
   Classées par thème. Chaque réponse commence par répondre, puis précise.
   Les montants entre accolades viennent de contenu/aides.js (ne pas les écrire en dur) :
   {mprMin} {mprMax} {cuveMax} {plafondDepense} {franceRenov} {panneDu} {panneAu} {panneDelai} {ageMin}
   {remuneration} reprend la phrase de contenu/site.js sur la rémunération du conseiller.
   `source` (facultatif) : le texte officiel qui appuie la réponse. Vérifié le 28/11/2026.
   APRÈS TOUTE MODIFICATION : node design/tools/faq.mjs (recopie les questions dans index.html pour Google).
   ========================================================================== */
(function () {
  var ANAH = { titre: "Guide Anah des aides 2026", url: "https://www.anah.gouv.fr/document/guide-des-aides-financieres-0226" };
  var ADEME = { titre: "Guide ADEME sur les pompes à chaleur", url: "https://librairie.ademe.fr/index.php?controller=attachment&id_attachment=8284" };

  window.FAQ = [
    {
      theme: "L’argent",
      questions: [
        {
          q: "Combien d’aides pour une pompe à chaleur air/eau ?",
          r: "MaPrimeRénov’ va de {mprMin} à {mprMax} selon vos revenus ; les foyers aux revenus supérieurs n’y ont pas droit. Au fioul, le retrait de la cuve peut ajouter jusqu’à {cuveMax}. La prime énergie CEE, versée par un fournisseur d’énergie, s’y ajoute, et la TVA est à taux réduit.",
          source: ANAH,
        },
        {
          q: "Quand les aides sont-elles versées ? Faut-il avancer l’argent ?",
          r: "MaPrimeRénov’ se demande avant les travaux et se verse après, sur présentation de la facture. Les foyers aux revenus très modestes peuvent demander une avance, jusqu’à 50 % de la prime. Le reste à payer peut être financé par un éco-prêt à taux zéro.",
          source: ANAH,
        },
        {
          q: "À quel moment accepter la prime CEE ?",
          r: "Avant de signer le devis : acceptez d’abord l’offre d’un fournisseur d’énergie, puis signez. Si le devis est déjà signé, vérifiez sans attendre : le guide de l’Anah prévoit un rattrapage dans les 14 jours.",
          source: { titre: "Fiche Service-Public", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F35584" },
        },
        {
          q: "L’accompagnement est-il vraiment gratuit ?",
          r: "Oui, il est gratuit pour vous. {remuneration}",
        },
      ],
    },
    {
      theme: "Ma maison",
      questions: [
        {
          q: "Puis-je garder mes radiateurs ?",
          r: "Oui, s’ils sont reliés à une chaudière au gaz ou au fioul et assez grands. Un bilan thermique, normalement proposé par l’installateur, permet de le vérifier et de choisir la puissance.",
          source: ADEME,
        },
        {
          q: "Est-ce que ça chauffe quand il fait très froid ?",
          r: "La pompe est moins performante par grand froid ou par temps très humide. D’après l’ADEME, même à une température négative, elle consomme deux fois moins qu’une chaudière ou que des radiateurs électriques. Le dimensionnement et les réglages comptent beaucoup.",
          source: ADEME,
        },
        {
          q: "Je me chauffe avec des radiateurs électriques. Est-ce possible ?",
          r: "Une pompe air/eau envoie de l’eau chaude dans des radiateurs ou un plancher chauffant. Sans ce circuit, il faut le créer, ce qui coûte nettement plus cher. La pompe air/air, ou climatisation réversible, n’a pas droit à MaPrimeRénov’.",
          source: ADEME,
        },
        {
          q: "Ma maison a moins de {ageMin} ans. Ai-je droit à MaPrimeRénov’ ?",
          r: "En général non : la maison doit avoir au moins {ageMin} ans. Exception : si la pompe remplace une chaudière au fioul avec retrait de la cuve, l’aide reste possible.",
          source: ANAH,
        },
      ],
    },
    {
      theme: "Les travaux",
      questions: [
        {
          q: "Faut-il attendre l’accord avant les travaux ?",
          r: "Le dossier MaPrimeRénov’ se dépose avant les travaux, et il est conseillé d’attendre la réponse : l’aide n’est pas automatique. En cas de panne de chauffage entre le {panneDu} et le {panneAu}, les travaux peuvent commencer avant ; le dossier est alors à déposer sous {panneDelai}.",
          source: ANAH,
        },
        {
          q: "Faut-il une autorisation de la mairie ?",
          r: "Si l’unité extérieure se voit depuis la rue ou depuis un immeuble voisin, une déclaration préalable est en général nécessaire. Depuis mars 2026, une pose en façade qui ne se voit ni de l’un ni de l’autre en est dispensée, sauf en secteur protégé. Vérifiez aussi le plan local d’urbanisme et, en copropriété, l’accord de l’assemblée.",
          source: { titre: "Fiche Service-Public", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F36778" },
        },
        {
          q: "Et le bruit pour les voisins ?",
          r: "L’unité extérieure fait un bruit qui peut gêner si elle est mal placée. Demandez à l’installateur de l’éloigner des chambres, les vôtres comme celles des voisins : un voisin gêné peut agir pour trouble anormal de voisinage.",
          source: { titre: "Fiche Service-Public", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F612" },
        },
        {
          q: "Quel entretien ensuite ?",
          r: "Un entretien par un professionnel est obligatoire tous les 2 ans. Au-delà de 2 kg de fluide frigorigène, un contrôle d’étanchéité s’ajoute chaque année.",
          source: ADEME,
        },
      ],
    },
    {
      theme: "Appels et arnaques",
      questions: [
        {
          q: "On m’appelle pour des travaux sans que j’aie rien demandé. Est-ce normal ?",
          r: "Non. Depuis le 11 août 2026, la loi interdit de vous démarcher par téléphone pour des travaux d’économies d’énergie, sauf si cela concerne un contrat en cours. Ici, le rappel n’a lieu que si vous le demandez.",
          source: { titre: "Code de la consommation, article L223-1", url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000051830285/2026-08-11" },
        },
        {
          q: "Comment vérifier un installateur ?",
          r: "Il doit être certifié RGE pour les travaux concernés : l’annuaire de France Rénov’ permet de le vérifier. Il doit visiter la maison avant d’établir son devis. Pour un avis gratuit et public, un conseiller France Rénov’ répond au {franceRenov}.",
          source: { titre: "Annuaire France Rénov’", url: "https://france-renov.gouv.fr/annuaire-rge" },
        },
        {
          q: "Êtes-vous un service de l’État ?",
          r: "Non. Andreas est un conseiller indépendant. Il ne travaille ni pour l’Anah, ni pour France Rénov’, ni pour un fabricant ou une entreprise d’installation.",
        },
        {
          q: "Que deviennent mes informations ?",
          r: "Elles servent à vous rappeler et à préparer votre dossier. Elles ne sont ni vendues ni cédées, et ne vont à un installateur que si vous demandez une visite technique. Vous pouvez demander leur suppression à tout moment.",
          source: { titre: "Page Confidentialité", url: "confidentialite.html" },
        },
      ],
    },
  ];
})();
