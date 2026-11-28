/* Arrivée des blocs secondaires, d'après examples/section-transitions. */
(function () {
  "use strict";
  var desktop = window.matchMedia("(min-width: 960px) and (prefers-reduced-motion: no-preference)");
  if (!desktop.matches || !("IntersectionObserver" in window)) return;

  var groupes = new Map();
  var revelation = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (entree) {
      if (!entree.isIntersecting) return;
      groupes.get(entree.target).forEach(function (bloc) { bloc.classList.remove("a-reveler"); });
      revelation.unobserve(entree.target);
    });
  }, { rootMargin: "0px 0px -48px 0px" });

  document.querySelectorAll("[data-enter]").forEach(function (bloc) {
    if (bloc.getBoundingClientRect().top < window.innerHeight) return;
    var parent = bloc.parentElement;
    if (!groupes.has(parent)) groupes.set(parent, []);
    groupes.get(parent).push(bloc);
    bloc.classList.add("a-reveler");
  });
  groupes.forEach(function (_, parent) { revelation.observe(parent); });

  function rendreVisible(element) {
    var bloc = element.closest && element.closest("[data-enter]");
    if (!bloc) return;
    bloc.style.transition = "none";
    bloc.classList.remove("a-reveler");
  }

  document.addEventListener("focusin", function (event) { rendreVisible(event.target); });
  window.addEventListener("hashchange", function () {
    var section = document.getElementById(location.hash.slice(1));
    if (section) section.querySelectorAll("[data-enter]").forEach(rendreVisible);
  });
})();
