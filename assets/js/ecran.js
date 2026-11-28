/* Hauteur d'écran réellement visible — pour les navigateurs intégrés d'Instagram et de Facebook, où « 100vh »
   est souvent plus grand que ce qu'on voit. Chargé dans <head>, avant le premier affichage. Écrit deux variables :
     --ecran-visible : la plus petite hauteur observée (le contenu doit y tenir en entier) ;
     --ecran-plein   : la plus grande (le premier écran et le questionnaire la remplissent, pour que la section
                       suivante ne dépasse pas quand les barres du navigateur se replient).
   Sans ce script, le CSS utilise 100svh / 100lvh. */
(function () {
  "use strict";
  var racine = document.documentElement;
  var tactile = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  var depart = Date.now(), largeur = 0, petit = 0, grand = 0, minuteur = 0;

  if (/Instagram|FBAN|FBAV|FB_IAB/i.test(navigator.userAgent)) racine.classList.add("dans-app");

  function mesurer() {
    var vue = window.visualViewport;
    if (vue && vue.scale > 1.01) return; // zoom à deux doigts : on ne touche à rien
    var h = window.innerHeight, l = window.innerWidth;
    if (vue) h = Math.min(h, Math.round(vue.height));
    if (!h) return;
    var actif = document.activeElement;
    var clavier = tactile && actif && /^(INPUT|TEXTAREA)$/.test(actif.tagName) && actif.type !== "checkbox";
    // Nouvelle largeur, ordinateur, ou ouverture en cours (Instagram redimensionne sa fenêtre en s'ouvrant) : on repart à neuf.
    if (l !== largeur || !tactile || Date.now() - depart < 1500) { largeur = l; petit = grand = h; }
    else if (clavier) return; // le clavier réduit la hauteur : la mise en page ne doit pas sauter
    else if (Math.abs(h - petit) > 180 && Math.abs(h - grand) > 180) { petit = grand = h; }
    else { petit = Math.min(petit, h); grand = Math.max(grand, h); }
    racine.style.setProperty("--ecran-visible", petit + "px");
    racine.style.setProperty("--ecran-plein", grand + "px");
  }
  function plusTard() { window.clearTimeout(minuteur); minuteur = window.setTimeout(mesurer, 120); }

  mesurer();
  window.addEventListener("resize", plusTard);
  window.addEventListener("orientationchange", plusTard);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", plusTard);
  window.addEventListener("pageshow", mesurer);
  window.addEventListener("load", mesurer);
  [300, 800, 1400].forEach(function (d) { window.setTimeout(mesurer, d); });
})();
