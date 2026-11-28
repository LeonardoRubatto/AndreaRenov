/* Mise en forme des questions fréquentes (contenu/faq.js). Utilisé deux fois :
   - dans la page, par rendu.js ;
   - par `node design/tools/faq.mjs`, qui écrit les mêmes questions en dur dans index.html pour les moteurs de recherche. */
(function (racine) {
  "use strict";
  var echapper = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  };

  function jetons(aides, site, calcul) {
    var pac = aides.pompeAChaleurAirEau, cuve = aides.deposeCuveFioul;
    var montants = [pac.bleu, pac.jaune, pac.violet];
    return {
      mprMin: calcul.euros(Math.min.apply(null, montants)),
      mprMax: calcul.euros(Math.max.apply(null, montants)),
      cuveMax: calcul.euros(Math.max(cuve.bleu, cuve.jaune, cuve.violet)),
      plafondDepense: calcul.euros(aides.plafondDepensePAC),
      franceRenov: aides.franceRenov.telephone,
      panneDu: aides.panneHiver.du,
      panneAu: aides.panneHiver.au,
      panneDelai: aides.panneHiver.delaiDepot,
      ageMin: String(aides.ageMinimumLogement),
      remuneration: site.accueil.conseillerRemuneration,
    };
  }

  /* Les thèmes et leurs questions, montants remplacés. */
  function resoudre(faq, valeurs) {
    var remplir = function (t) { return t.replace(/\{(\w+)\}/g, function (m, cle) { return valeurs[cle] !== undefined ? valeurs[cle] : m; }); };
    return faq.map(function (groupe) {
      return { theme: groupe.theme, questions: groupe.questions.map(function (x) { return { q: remplir(x.q), r: remplir(x.r), source: x.source }; }) };
    });
  }

  function html(faq, valeurs) {
    var question = function (x) {
      var source = x.source
        ? '<p class="faq-source"><a href="' + echapper(x.source.url) + '"' + (/^https?:/.test(x.source.url) ? ' target="_blank" rel="noopener"' : "") + ">" + echapper(x.source.titre) + "</a></p>"
        : "";
      // `name` commun : ouvrir une question referme la précédente (navigateurs récents ; ailleurs elles restent ouvertes).
      return '<details class="faq-item" name="faq"><summary><h4>' + echapper(x.q) + '</h4></summary><div class="faq-reponse"><p>' + echapper(x.r) + "</p>" + source + "</div></details>";
    };
    return resoudre(faq, valeurs).map(function (groupe) {
      return '<div class="faq-groupe"><h3>' + echapper(groupe.theme) + "</h3>" + groupe.questions.map(question).join("") + "</div>";
    }).join("\n");
  }

  /* Données structurées schema.org « FAQPage », avec exactement les textes affichés. */
  function donnees(faq, valeurs) {
    var questions = [];
    resoudre(faq, valeurs).forEach(function (groupe) {
      groupe.questions.forEach(function (x) {
        questions.push({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.r } });
      });
    });
    return JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions }).replace(/</g, "\\u003c");
  }

  var api = { jetons: jetons, html: html, donnees: donnees };
  if (typeof module === "object" && module.exports) module.exports = api;
  else racine.FAQHTML = api;
})(this);
