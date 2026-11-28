/* Calculateur d'économies : facture actuelle → fourchette d'économies par an avec une pompe à chaleur.
   Prix et rendements dans contenu/energie.js. */
(function () {
  "use strict";
  var E = window.ENERGIE, C = window.CALCUL;
  var form = document.getElementById("economies-form");
  if (!form || !E || !C) return;
  var champ = form.querySelector("#facture");
  var sortie = document.getElementById("economies-resultat");
  var energie = "gaz";

  function calculer() {
    var brut = champ.value.replace(/[^\d]/g, "");
    var facture = Number(brut);
    if (!brut) {
      sortie.innerHTML = '<p class="economies-attente">Votre estimation s\'affichera ici.</p>';
      return;
    }
    var r = C.economies(energie, facture, E);
    if (!r) {
      sortie.innerHTML = '<p class="erreur-champ">Indiquez un montant entre ' + C.euros(E.facture.min) + " et " + C.euros(E.facture.max) + " par an.</p>";
      return;
    }
    var apresMin = facture - r.max, apresMax = facture - r.min;
    var part = Math.round((apresMax / facture) * 100);
    sortie.innerHTML =
      '<div class="economies-barres">' +
        '<div class="barre-ligne"><p class="barre-legende"><span>Aujourd\'hui, au ' + energie + "</span><strong>" + C.euros(facture) + ' / an</strong></p><div class="barre"><i style="--l:100%"></i></div></div>' +
        '<div class="barre-ligne barre-pac"><p class="barre-legende"><span>Avec une pompe à chaleur</span><strong>' + C.euros(apresMin) + " à " + C.euros(apresMax) + '</strong></p><div class="barre"><i data-l="' + part + '%"></i></div></div>' +
      "</div>" +
      '<div class="economies-gain"><p>Vous économiseriez chaque année</p><p class="economies-gain-montant">' + C.euros(r.min) + " à " + C.euros(r.max) + "</p></div>" +
      '<p class="economies-note">Soit ' + r.pourcentMin + " à " + r.pourcentMax + " % de moins, hors abonnement. Hypothèses : pompe à chaleur produisant " +
        String(E.scop.prudent).replace(".", ",") + " à " + String(E.scop.favorable).replace(".", ",") + " fois l'électricité consommée, prix de l'énergie vérifiés le " +
        new Date(E.verifieLe + "T12:00:00").toLocaleDateString("fr-FR") + ". Le gain réel dépend de l'isolation et des réglages.</p>";
    // La barre « avec une pompe à chaleur » se raccourcit sous les yeux.
    var barre = sortie.querySelector("[data-l]");
    requestAnimationFrame(function () { requestAnimationFrame(function () { barre.style.setProperty("--l", barre.getAttribute("data-l")); }); });
  }

  form.querySelectorAll("[data-energie-choix]").forEach(function (b) {
    b.addEventListener("click", function () {
      energie = b.getAttribute("data-energie-choix");
      form.querySelectorAll("[data-energie-choix]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      calculer();
    });
  });
  champ.addEventListener("input", function () {
    var chiffres = champ.value.replace(/[^\d]/g, "").slice(0, 5);
    champ.value = chiffres ? Number(chiffres).toLocaleString("fr-FR").replace(/\s/g, " ") : "";
    calculer();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  // Reprend l'énergie choisie dans le simulateur quand on arrive sur cette section.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entrees) {
      var r = window.SIMULATEUR && window.SIMULATEUR.reponses;
      if (entrees[0].isIntersecting && r && (r.chauffage === "gaz" || r.chauffage === "fioul") && !champ.value) {
        var b = form.querySelector('[data-energie-choix="' + r.chauffage + '"]');
        if (b) b.click();
      }
    }).observe(form);
  }
  calculer();
})();
