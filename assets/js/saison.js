/* Applique la saison (contenu/saison.js) avant le premier affichage : textes, photo plein écran
   (verticale sur téléphone, horizontale ailleurs), cadrage. Chargé juste après l'ouverture, sans « defer ». */
(function () {
  "use strict";
  var S = window.SAISON;
  if (!S) return;
  var nom = S.active;
  if (nom === "auto") nom = S.moisHiver.indexOf(new Date().getMonth() + 1) !== -1 ? "hiver" : "ete";
  // Aperçu : index.html?saison=ete ou ?saison=hiver affiche l'autre saison sans toucher aux réglages.
  var force = (window.location.search.match(/[?&]saison=([a-z]+)/) || [])[1];
  if (force && S[force]) nom = force;
  var s = S[nom] || S.hiver;
  document.documentElement.setAttribute("data-saison", nom);

  ["titre", "sousTitre", "encart", "photoLegende"].forEach(function (cle) {
    var el = document.querySelector('[data-saison="' + cle + '"]');
    if (!el) return;
    if (s[cle]) el.textContent = s[cle];
    el.hidden = !s[cle];
  });

  var jeu = function (photo, ext, largeurs) {
    return largeurs.map(function (l) { return "assets/img/" + photo + "-" + l + "." + ext + " " + l + "w"; }).join(", ");
  };
  var definir = function (cle, srcset) {
    var el = document.querySelector('[data-photo="' + cle + '"]');
    if (!el) return;
    el.setAttribute("sizes", "100vw");
    el.setAttribute("srcset", srcset);
  };
  var paysage = [640, 960, 1280, 1920], portrait = [480, 720, 960];
  definir("avif-portrait", jeu(s.photo + "-portrait", "avif", portrait));
  definir("webp-portrait", jeu(s.photo + "-portrait", "webp", portrait));
  definir("avif", jeu(s.photo, "avif", paysage));
  definir("webp", jeu(s.photo, "webp", paysage));
  definir("jpg", jeu(s.photo, "jpg", paysage));
  // Dégradé derrière le questionnaire : réglage `fond` de la saison, ou ?fond=… pour un aperçu.
  var fond = (window.location.search.match(/[?&]fond=([a-z]+)/) || [])[1] || s.fond || "aube";
  document.addEventListener("DOMContentLoaded", function () {
    var simulateur = document.getElementById("simulateur");
    if (simulateur) simulateur.setAttribute("data-fond", fond);
  });

  var img = document.querySelector('[data-photo="jpg"]');
  if (img) {
    img.src = "assets/img/" + s.photo + "-1280.jpg";
    img.alt = s.photoAlt || "";
    img.style.setProperty("--position-photo", s.photoPosition || "50% 50%");
    img.style.setProperty("--position-photo-mobile", s.photoPositionMobile || s.photoPosition || "50% 50%");
  }
})();
