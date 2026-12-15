/* Mesure publicitaire (pixel Meta) avec consentement, et origine de la visite (UTM).
   Le pixel ne se charge qu'après « Accepter » ; le choix est gardé 6 mois (recommandation CNIL : 13 mois max). */
(function () {
  "use strict";
  var SITE = window.SITE;
  var CLE = "arc-consentement", DUREE = 182 * 24 * 3600 * 1000;
  var fileAttente = [];
  var pixelCharge = false;
  var choixPage = null;

  var lire = function (store, cle) { try { return window[store].getItem(cle); } catch (e) { return null; } };
  var ecrire = function (store, cle, v) { try { window[store].setItem(cle, v); } catch (e) { /* navigation privée */ } };

  /* Origine : paramètres utm_* et fbclid de l'adresse, gardés pour la visite. */
  var origine = {};
  try {
    var params = new URLSearchParams(window.location.search);
    params.forEach(function (v, k) { if (/^utm_[a-z_]{1,40}$/.test(k) || k === "fbclid") origine[k] = v.slice(0, 300); });
    if (Object.keys(origine).length) ecrire("sessionStorage", "arc-origine", JSON.stringify(origine));
    else origine = JSON.parse(lire("sessionStorage", "arc-origine") || "{}");
  } catch (e) { origine = {}; }

  function choix() {
    if (choixPage !== null) return choixPage;
    try {
      var c = JSON.parse(lire("localStorage", CLE) || "null");
      if (c && Date.now() - c.le < DUREE) return c.v;
    } catch (e) { /* ignoré */ }
    return null;
  }

  function chargerPixel() {
    if (pixelCharge || !SITE.metaPixel) return;
    pixelCharge = true;
    /* Code de base du pixel Meta. */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/fr_FR/fbevents.js");
    window.fbq("init", SITE.metaPixel);
    window.fbq("track", "PageView");
    fileAttente.splice(0).forEach(function (ev) { envoyer(ev[0], ev[1]); });
  }

  function envoyer(nom, perso) {
    try { window.fbq(perso ? "trackCustom" : "track", nom); } catch (e) { /* la mesure ne bloque jamais le visiteur */ }
  }

  var bandeau = document.getElementById("consentement");
  var boutonGestion = null;

  function cacherBandeau() {
    if (!bandeau) return;
    bandeau.hidden = true;
    if (boutonGestion) boutonGestion.focus();
    boutonGestion = null;
  }

  function decider(v) {
    choixPage = v;
    ecrire("localStorage", CLE, JSON.stringify({ v: v, le: Date.now() }));
    cacherBandeau();
    if (v === "oui") {
      if (pixelCharge) window.fbq("consent", "grant");
      else chargerPixel();
    } else {
      if (pixelCharge) window.fbq("consent", "revoke");
      fileAttente.length = 0;
    }
  }

  if (bandeau) bandeau.querySelectorAll("[data-consentement]").forEach(function (b) {
    b.addEventListener("click", function () { decider(b.getAttribute("data-consentement")); });
  });
  document.addEventListener("click", function (e) {
    var cible = e.target.closest && e.target.closest("[data-consentement-ouvrir]");
    if (!cible || !bandeau) return;
    boutonGestion = cible;
    bandeau.hidden = false;
    bandeau.querySelector("button").focus();
  });

  var c = choix();
  if (c === "oui") chargerPixel();
  else if (c === null && bandeau && SITE.metaPixel) bandeau.hidden = false;

  /* Clic sur un numéro de téléphone = prise de contact (une seule fois par page).
     Écouteur sur le document : couvre aussi les liens créés après coup par rendu.js et le simulateur. */
  var contactEnvoye = false;
  document.addEventListener("click", function (e) {
    var lien = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (!lien || contactEnvoye) return;
    contactEnvoye = true;
    window.MESURE.evenement("Contact");
  });

  window.MESURE = {
    evenement: function (nom, perso) {
      var decision = choix();
      if (pixelCharge && decision === "oui") envoyer(nom, perso);
      else if (decision === null) fileAttente.push([nom, perso]);
    },
    origine: function () { return origine; },
  };
})();
