/* Page prix.html : le relevé du prix moyen et le reste à payer selon le montant du devis.
   Chiffres : contenu/prix.js et contenu/aides.js ; calculs : assets/js/calcul.js. */
(function () {
  "use strict";
  var P = window.PRIX, A = window.AIDES, C = window.CALCUL;
  if (!P || !A || !C) return;
  var un = function (nom) { return document.querySelector('[data-prix="' + nom + '"]'); };
  var nombre = function (n) { return Number(n).toLocaleString("fr-FR"); };
  var element = function (balise, classe, texte) {
    var e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  };
  var lienVers = function (a, titre, url) { a.textContent = titre; a.href = url; };

  /* Le relevé du prix moyen. */
  var moyen = C.prixMoyen(P);
  un("puissance").textContent = P.puissance;
  [["Matériel, hors taxes", moyen.materielHT], ["Pose, hors taxes", moyen.poseHT], ["TVA à " + nombre(P.tva) + " %", moyen.tva]].forEach(function (ligne) {
    var li = element("li");
    li.appendChild(element("span", "", ligne[0]));
    li.appendChild(element("span", "releve-montant", C.euros(ligne[1])));
    un("lignes").appendChild(li);
  });
  un("total").textContent = C.euros(moyen.ttc);
  lienVers(un("source"), P.source.titre, P.source.url);
  un("releve").textContent = " : " + P.source.releve + ". TVA et total calculés par nous. Votre devis peut être très différent.";
  lienVers(un("source-courte"), "Source : " + P.source.court, P.source.url);
  lienVers(un("bareme"), "Aides : " + A.source.titre, A.source.url);

  /* Notes tirées du barème. */
  var cuve = A.deposeCuveFioul;
  un("cuve").textContent = "Au fioul, le retrait de la cuve ouvre une aide en plus, sur sa propre dépense : " +
    C.euros(cuve.bleu) + ", " + C.euros(cuve.jaune) + " ou " + C.euros(cuve.violet) + " pour les trois premiers profils.";
  var pc = function (x) { return Math.round(x * 100) + " %"; };
  un("plafond").textContent = "MaPrimeRénov’ et prime CEE réunies sont limitées à " + pc(A.ecretement.bleu) + ", " + pc(A.ecretement.jaune) +
    " ou " + pc(A.ecretement.violet) + " de la dépense retenue, elle-même plafonnée à " + C.euros(A.plafondDepensePAC) + ".";

  /* Reste à payer par profil. */
  var form = document.getElementById("reste-form");
  var champ = document.getElementById("montant-devis");
  var erreur = document.getElementById("montant-erreur");
  var liste = un("profils");

  // Les quatre lignes sont créées une fois : seules les valeurs changent, les barres glissent d'une valeur à l'autre.
  var lignes = A.profils.map(function (profil) {
    var li = element("li", "reste-ligne");
    li.style.setProperty("--couleur", profil.couleur);
    var qui = element("p", "reste-profil");
    qui.appendChild(element("strong", "", profil.categorie.charAt(0).toUpperCase() + profil.categorie.slice(1)));
    qui.appendChild(element("span", "", "Profil " + profil.nom));
    var montant = element("p", "reste-montant");
    var legende = element("span", "", "reste à payer");
    var valeur = element("strong", "", "—");
    montant.appendChild(legende);
    montant.appendChild(valeur);
    var barre = element("div", "reste-barre");
    barre.setAttribute("aria-hidden", "true");
    var part = element("i");
    barre.appendChild(part);
    var aide = element("p", "reste-aide");
    [qui, montant, barre, aide].forEach(function (x) { li.appendChild(x); });
    liste.appendChild(li);
    return { li: li, valeur: valeur, part: part, aide: aide };
  });

  function calculer() {
    var devis = Number(champ.value.replace(/[^\d]/g, ""));
    var valide = devis >= P.devis.min && devis <= P.devis.max;
    erreur.hidden = valide || !devis;
    erreur.textContent = valide ? "" : "Indiquez un montant entre " + C.euros(P.devis.min) + " et " + C.euros(P.devis.max) + ".";
    champ.setAttribute("aria-invalid", String(!valide && !!devis));
    liste.classList.toggle("attente", !valide);
    if (!valide) return;
    C.resteACharge(devis, A).forEach(function (r, i) {
      lignes[i].valeur.textContent = C.euros(r.reste);
      lignes[i].part.style.setProperty("--l", Math.round((r.reste / devis) * 1000) / 10 + "%");
      lignes[i].aide.textContent = r.mpr ? "MaPrimeRénov’ déduite : " + C.euros(r.mpr) : "Pas de MaPrimeRénov’ pour ce profil";
    });
  }

  champ.value = nombre(Math.round(moyen.ttc / 100) * 100);
  champ.addEventListener("input", function () {
    var chiffres = champ.value.replace(/[^\d]/g, "").slice(0, 5);
    champ.value = chiffres ? nombre(chiffres) : "";
    calculer();
  });
  champ.addEventListener("focus", function () { setTimeout(function () { champ.select(); }, 0); });
  form.addEventListener("submit", function (e) { e.preventDefault(); champ.blur(); });
  calculer();
})();
