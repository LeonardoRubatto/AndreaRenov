/* Remplit les pages avec les réglages de contenu/*.js : coordonnées, questions, pied de page.
   Les pages ne contiennent pas de copie de ces informations à mettre à jour à la main. */
(function () {
  "use strict";
  var SITE = window.SITE, AIDES = window.AIDES, C = window.CALCUL;

  var echapper = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  };
  var majuscule = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };

  var valeurs = {
    telephone: SITE.telephone.affiche,
    email: SITE.email,
    siret: SITE.siret.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, "$1 $2 $3 $4"),
    nom: SITE.nom,
    delaiRappel: SITE.delaiRappel,
    delaiRappelMaj: majuscule(SITE.delaiRappel),
    domaine: SITE.domaine.replace(/^https?:\/\//, ""),
    editeurNom: SITE.editeur.nomComplet || "[NOM ET PRÉNOM DE L'ENTREPRENEUR]",
    editeurAdresse: SITE.editeur.adresse || "[ADRESSE POSTALE]",
    hebergeurNom: SITE.hebergeur.nom || "[NOM DE L'HÉBERGEUR]",
    hebergeurAdresse: SITE.hebergeur.adresse || "[ADRESSE DE L'HÉBERGEUR]",
    hebergeurSite: SITE.hebergeur.site || "[SITE DE L'HÉBERGEUR]",
    annee: String(new Date().getFullYear()),
  };

  Object.assign(valeurs, SITE.accueil);

  document.querySelectorAll("[data-site]").forEach(function (el) {
    var v = valeurs[el.getAttribute("data-site")];
    if (v !== undefined) el.textContent = v;
  });
  document.querySelectorAll("[data-site-tel]").forEach(function (el) { el.href = "tel:" + SITE.telephone.international; });
  document.querySelectorAll("[data-site-email]").forEach(function (el) { el.href = "mailto:" + SITE.email; });

  if (AIDES) {
    document.querySelectorAll("[data-source-bareme]").forEach(function (a) { a.href = AIDES.source.url; });
    document.querySelectorAll('[data-bareme="repere"]').forEach(function (el) { el.textContent = AIDES.source.repere; });
  }

  /* Questions fréquentes, avec les montants tirés du barème (mise en forme : faq-html.js). */
  var faq = document.getElementById("faq");
  if (faq && window.FAQ && window.FAQHTML && AIDES && C) {
    faq.innerHTML = window.FAQHTML.html(window.FAQ, window.FAQHTML.jetons(AIDES, SITE, C));
    // Un lien « #questions » doit arriver au bon endroit une fois les questions affichées.
    if (location.hash === "#questions") requestAnimationFrame(function () { document.getElementById("questions").scrollIntoView(); });
  }

  /* Mois des prix de l'énergie (calculateur d'économies). */
  var mois = document.querySelector('[data-energie="mois"]');
  if (mois && window.ENERGIE) {
    var d = new Date(window.ENERGIE.verifieLe + "T12:00:00");
    mois.textContent = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  }

  /* Pied de page commun à toutes les pages. */
  var pied = document.querySelector('[data-rendu="pied"]');
  if (pied) {
    pied.innerHTML =
      '<div class="pied-interieur">' +
        '<div class="pied-identite">' +
          "<p><strong>" + echapper(SITE.nom) + "</strong></p>" +
          "<p>" + echapper(SITE.activite) + "</p>" +
          "<p>SIRET " + echapper(valeurs.siret) + "</p>" +
        "</div>" +
        '<div class="pied-contact">' +
          '<p><a href="tel:' + echapper(SITE.telephone.international) + '">' + echapper(SITE.telephone.affiche) + "</a></p>" +
          '<p><a href="mailto:' + echapper(SITE.email) + '">' + echapper(SITE.email) + "</a></p>" +
        "</div>" +
        '<nav class="pied-liens" aria-label="Autres pages">' +
          '<a href="prix.html">Prix d’une pompe à chaleur</a>' +
          '<a href="mentions-legales.html">Mentions légales</a>' +
          '<a href="confidentialite.html">Confidentialité</a>' +
          '<button type="button" class="lien" data-consentement-ouvrir>Gérer les cookies</button>' +
        "</nav>" +
      "</div>" +
      '<p class="pied-credit"><span>© ' + valeurs.annee + " " + echapper(SITE.nom) + '</span><a href="https://telaventis.fr" target="_blank" rel="noopener">Site by Telaventis</a></p>';
  }

  /* Pages légales : bandeau tant qu'une information obligatoire manque. */
  var alerte = document.querySelector("[data-alerte-publication]");
  if (alerte) {
    var manquants = [];
    if (!SITE.editeur.nomComplet) manquants.push("nom et prénom de l'entrepreneur");
    if (!SITE.editeur.adresse) manquants.push("adresse postale de l'éditeur");
    if (!SITE.hebergeur.nom || !SITE.hebergeur.adresse) manquants.push("nom et adresse de l'hébergeur");
    if (/andreasrenov\.fr/.test(SITE.domaine)) manquants.push("nom de domaine à confirmer");
    if (manquants.length) {
      alerte.hidden = false;
      alerte.querySelector("[data-alerte-liste]").textContent = manquants.join(" ; ") + ".";
    }
  }
})();
