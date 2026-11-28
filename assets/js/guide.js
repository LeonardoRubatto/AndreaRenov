/* Étapes guidées — adapté de examples/guided-steps du design system (œuvre originale de la bibliothèque).
   La piste est haute ; la scène y est collante (position: sticky), donc elle reste à l'écran le temps que la piste
   défile puis repart avec elle. L'étape active est une fonction pure de la position de défilement : un défilement
   rapide, un saut ou un retour en arrière tombent toujours sur la bonne étape. Panneaux inactifs « inert ». */
(function () {
  "use strict";
  document.querySelectorAll("[data-guide]").forEach(function (guide) {
    var piste = guide.querySelector(".guide-piste"), scene = guide.querySelector(".guide-scene");
    var panneaux = Array.prototype.slice.call(guide.querySelectorAll(".guide-panneau"));
    var visuels = Array.prototype.slice.call(guide.querySelectorAll(".guide-visuel"));
    var n = panneaux.length, actif = -1;
    guide.classList.add("guide-actif");
    var tenu = function () { return getComputedStyle(scene).position === "sticky"; };

    function majEtat(i) {
      if (i === actif) return;
      actif = i;
      panneaux.forEach(function (el, k) { el.dataset.etat = k === i ? "actif" : k < i ? "passe" : "suivant"; el.inert = k !== i; });
      visuels.forEach(function (el, k) { el.dataset.etat = k === i ? "actif" : k < i ? "passe" : "suivant"; });
    }
    function maj() {
      if (!tenu()) {
        panneaux.forEach(function (el) { el.dataset.etat = "actif"; el.inert = false; });
        visuels.forEach(function (el) { el.dataset.etat = "actif"; });
        actif = -1;
        return;
      }
      var r = piste.getBoundingClientRect();
      var hauteur = piste.offsetHeight - scene.offsetHeight;
      var p = Math.min(1, Math.max(0, (parseFloat(getComputedStyle(scene).top) - r.top) / Math.max(1, hauteur)));
      majEtat(Math.min(n - 1, Math.floor(p * n)));
    }
    var attente = false;
    window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(function () { attente = false; maj(); }); } }, { passive: true });
    window.addEventListener("resize", maj);
    maj();
  });
})();
