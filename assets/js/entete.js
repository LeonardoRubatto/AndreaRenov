/* En-tête : transparent sur la photo d'ouverture, blanc dès qu'on la quitte (P1). */
(function () {
  "use strict";
  var entete = document.querySelector(".entete");
  var ouverture = document.querySelector(".ouverture");
  if (!entete || !ouverture || !("IntersectionObserver" in window)) { if (entete) entete.classList.add("solide"); return; }
  new IntersectionObserver(function (e) { entete.classList.toggle("solide", !e[0].isIntersecting); }, { rootMargin: "-80px 0px 0px 0px" }).observe(ouverture);
})();
