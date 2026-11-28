/* Simulateur : questions, devis d'aides qui se remplit, résultat et demande de rappel.
   Les règles de calcul sont dans assets/js/calcul.js ; les chiffres dans contenu/aides.js. */
(function () {
  "use strict";
  var SITE = window.SITE, AIDES = window.AIDES, C = window.CALCUL;
  var zone = document.getElementById("sim-etape");
  var contact = document.getElementById("sim-contact");
  var ticket = document.getElementById("ticket");
  var section = document.getElementById("simulateur");

  if (!zone || !ticket || !C || !AIDES) return;

  var mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  var grandEcran = window.matchMedia("(min-width: 960px)");

  var echapper = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  };

  /* ---------- Icônes (tracés Lucide, licence ISC — voir CREDITS.md) ---------- */
  var ICONES = {
    flamme: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    goutte: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    eclair: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    sapin: '<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/>',
    maison: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    cle: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
    soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    porte: '<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/>',
    radiateur: '<path d="M4 6v12"/><path d="M8 6v12"/><path d="M12 6v12"/><path d="M16 6v12"/><path d="M20 6v12"/><path d="M2 18h20"/><path d="M2 8h20"/>',
    croix: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    question: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    horloge: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    neuf: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  };
  var icone = function (nom) { return nom ? '<span class="tuile-icone" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICONES[nom] + "</svg></span>" : ""; };

  /* ---------- Les questions ---------- */
  var ETAPES = {
    chauffage: {
      titre: "Quel chauffage utilisez-vous ?",
      options: [
        { v: "gaz", t: "Chaudière au gaz", court: "Chaudière gaz", i: "flamme" },
        { v: "fioul", t: "Chaudière au fioul", court: "Chaudière fioul", i: "goutte" },
        { v: "electrique", t: "Électricité", court: "Électricité", i: "eclair" },
        { v: "autre", t: "Autre chauffage", court: "Autre chauffage", i: "sapin" },
      ],
      disposition: "grille",
      suite: function (r) { return r.chauffage === "electrique" || r.chauffage === "autre" ? "circuitEau" : "statut"; },
    },
    circuitEau: {
      titre: "Avez-vous des radiateurs à eau ou un plancher chauffant ?",
      aide: "La pompe à chaleur air/eau chauffe l'eau qui circule dans ces radiateurs.",
      options: [
        { v: "oui", t: "Oui, des radiateurs à eau", court: "radiateurs à eau", i: "radiateur" },
        { v: "non", t: "Non, des radiateurs électriques", court: "sans circuit d'eau", i: "croix" },
        { v: "nsp", t: "Je ne sais pas", court: "circuit à vérifier", i: "question" },
      ],
      suite: function () { return "statut"; },
    },
    statut: {
      titre: "Cette maison, vous en êtes…",
      options: [
        { v: "occupant", t: "Propriétaire, j'y habite", d: "à l'année, c'est ma résidence principale", court: "Résidence principale", i: "maison" },
        { v: "bailleur", t: "Propriétaire, je la loue", d: "ou je vais la louer", court: "Maison louée", i: "cle" },
        { v: "secondaire", t: "Propriétaire, résidence secondaire", court: "Résidence secondaire", i: "soleil" },
        { v: "locataire", t: "Locataire", court: "Locataire", i: "porte" },
      ],
      suite: function (r) {
        if (r.statut === "locataire") return "resultat";
        if (r.statut === "secondaire") return "codePostal";
        return "age";
      },
    },
    age: {
      titre: "La maison a-t-elle plus de 15 ans ?",
      aide: "C'est une condition de MaPrimeRénov' (sauf pour remplacer une chaudière fioul).",
      options: [
        { v: "plus15", t: "Oui, plus de 15 ans", court: "Plus de 15 ans", i: "horloge" },
        { v: "moins15", t: "Non, moins de 15 ans", court: "Moins de 15 ans", i: "neuf" },
        { v: "nsp", t: "Je ne sais pas", court: "À vérifier", i: "question" },
      ],
      suite: function (r) { return r.age === "moins15" && r.chauffage !== "fioul" ? "codePostal" : "personnes"; },
    },
    personnes: {
      titre: "Combien de personnes compte votre foyer ?",
      aide: "Toutes les personnes inscrites sur votre ou vos avis d'impôt, vous compris.",
      type: "personnes",
      suite: function () { return "codePostal"; },
    },
    codePostal: {
      titre: "Quel est le code postal de la maison ?",
      aide: "Les plafonds de revenus sont plus élevés en Île-de-France.",
      type: "codePostal",
      suite: function (r) { return r.personnes ? "revenus" : "resultat"; },
    },
    revenus: {
      titre: "Votre revenu fiscal de référence\u00a0?",
      aide: "En haut de votre dernier avis d'impôt. Plusieurs avis\u00a0: additionnez-les.",
      type: "revenus",
      suite: function () { return "resultat"; },
    },
  };

  // Les six lignes du devis, dans l'ordre.
  var LIGNES = [
    { cle: "chauffage", libelle: "Chauffage actuel" },
    { cle: "statut", libelle: "Logement" },
    { cle: "age", libelle: "Ancienneté" },
    { cle: "personnes", libelle: "Foyer" },
    { cle: "codePostal", libelle: "Code postal" },
    { cle: "revenus", libelle: "Revenus" },
  ];

  var reponses = {};
  var historique = [];
  var etape = "chauffage";
  var dejaImprimees = {};
  var mesureFaite = false;

  /* ---------- Parcours ---------- */
  function parcoursPrevu() {
    // Nombre de questions du chemin en cours, pour « Question 2 sur 6 ».
    var cle = "chauffage", n = 0, r = Object.assign({ chauffage: "gaz", statut: "occupant", age: "plus15", personnes: 1 }, reponses);
    while (cle !== "resultat" && n < 12) { n++; cle = ETAPES[cle].suite(r); }
    return n;
  }

  function aller(cible, retour) {
    if (!retour) historique.push(etape);
    etape = cible;
    if (cible === "resultat") afficherResultat();
    else {
      afficherQuestion(cible);
      majTicket();
    }
    placerVue();
  }

  function revenir() {
    if (!historique.length) return;
    var precedente = historique.pop();
    // On efface les réponses données après cette question ; la sienne reste cochée.
    var aGarder = historique.concat([precedente]);
    Object.keys(ETAPES).forEach(function (cle) {
      if (aGarder.indexOf(cle) === -1) {
        delete reponses[cle];
        if (cle === "revenus") delete reponses.profil;
      }
    });
    section.classList.remove("fini");
    section.removeAttribute("data-resultat");
    contact.hidden = true;
    contact.innerHTML = "";
    aller(precedente, true);
  }

  // Cale le haut du simulateur juste sous l'en-tête : le questionnaire occupe alors tout l'écran.
  function cadrer() {
    var haut = section.getBoundingClientRect().top - document.querySelector(".entete").offsetHeight;
    if (Math.abs(haut) < 2) return;
    window.scrollTo({ top: Math.ceil(window.pageYOffset + haut), behavior: mouvementReduit.matches ? "instant" : "smooth" });
  }
  function placerVue() {
    var titre = zone.querySelector("[data-titre]");
    if (!titre) return;
    cadrer();
    titre.focus({ preventScroll: true });
  }

  /* ---------- Affichage d'une question ---------- */
  function enTete(def) {
    var n = historique.length + 1, total = parcoursPrevu();
    // Pagination en points (feedback/onboarding) : pas de surtitre, le texte reste pour les lecteurs d'écran.
    var points = "";
    for (var i = 1; i <= total; i++) points += '<span class="point' + (i < n ? " fait" : i === n ? " actuel" : "") + '" aria-hidden="true"></span>';
    return '<p class="etapes"><span class="sr">Étape ' + n + " sur " + total + "</span>" + points + "</p>" +
      '<h2 class="question-titre" id="question-titre" tabindex="-1" data-titre>' + echapper(def.titre) + "</h2>" +
      (def.aide ? '<p class="question-aide">' + echapper(def.aide) + "</p>" : "");
  }

  function boutonRetour() {
    return historique.length
      ? '<button type="button" class="retour" data-retour><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>Question précédente</button>'
      : "";
  }

  function choix(liste, valeurCourante, disposition) {
    return '<div class="tuiles tuiles--' + (disposition || "liste") + '" role="group" aria-labelledby="question-titre">' + liste.map(function (o, i) {
      return '<button type="button" class="tuile" style="--i:' + i + '" data-valeur="' + echapper(o.v) + '" aria-pressed="' + (o.v === valeurCourante) + '">' +
        icone(o.i) +
        '<span class="tuile-texte"><span class="tuile-libelle">' + echapper(o.t) + "</span>" +
        (o.d ? '<span class="tuile-detail">' + echapper(o.d) + "</span>" : "") + "</span></button>";
    }).join("") + "</div>";
  }

  function afficherQuestion(cle) {
    var def = ETAPES[cle], html = '<div class="question entre">' + enTete(def);

    if (def.options) {
      html += choix(def.options, reponses[cle], def.disposition);
    } else if (def.type === "personnes") {
      var opts = [1, 2, 3, 4, 5].map(function (n) { return { v: String(n), t: String(n) }; });
      opts.push({ v: "6", t: "6 ou plus" });
      html += '<div class="tuiles tuiles--nombres" role="group" aria-labelledby="question-titre">' + opts.map(function (o, i) {
        return '<button type="button" class="tuile" style="--i:' + i + '" data-valeur="' + o.v + '" aria-pressed="' + (String(Math.min(reponses.personnes || 0, 6)) === o.v) + '">' + o.t + "</button>";
      }).join("") + "</div>" +
        '<form class="saisie" data-saisie="personnes" hidden novalidate>' +
          '<label for="nb-personnes">Nombre exact de personnes</label>' +
          '<div class="saisie-ligne"><input id="nb-personnes" type="number" inputmode="numeric" min="6" max="20" value="' + (reponses.personnes >= 6 ? reponses.personnes : 6) + '">' +
          '<button class="bouton-sim" type="submit">Continuer</button></div>' +
          '<p class="erreur-champ" id="erreur-personnes" role="alert"></p></form>';
    } else if (def.type === "codePostal") {
      html += '<form class="saisie" data-saisie="codePostal" novalidate>' +
        '<label class="sr" for="code-postal">Code postal</label>' +
        '<div class="saisie-ligne"><input id="code-postal" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="Ex. 91230" value="' + echapper(reponses.codePostal || "") + '" aria-describedby="erreur-cp">' +
        '<button class="bouton-sim" type="submit">Continuer</button></div>' +
        '<p class="erreur-champ" id="erreur-cp" role="alert"></p></form>';
    } else if (def.type === "revenus") {
      var region = C.region(reponses.codePostal, AIDES);
      var tranches = C.tranches(region, reponses.personnes, AIDES).map(function (t) { return { v: t.profil, t: t.libelle }; });
      tranches.push({ v: "inconnu", t: "Je ne sais pas", d: "on le vérifiera ensemble au téléphone", i: "question" });
      html += choix(tranches, reponses.profil, "liste");
      html += '<p class="question-note">Plafonds ' + (region === "IDF" ? "Île-de-France" : "hors Île-de-France") + " pour " + reponses.personnes + " personne" + (reponses.personnes > 1 ? "s" : "") + ", " + echapper(AIDES.source.court.replace("Barème Anah", "barème Anah")) + ".</p>";
    }
    html += boutonRetour() + "</div>";
    zone.innerHTML = html;
    brancherQuestion(cle);
  }

  function brancherQuestion(cle) {
    var def = ETAPES[cle];
    var transition = false;
    zone.querySelectorAll(".tuile").forEach(function (b) {
      b.addEventListener("click", function () {
        if (transition) return;
        var v = b.getAttribute("data-valeur");
        zone.querySelectorAll("[aria-pressed]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        if (def.type === "personnes" && v === "6") {
          var f = zone.querySelector('[data-saisie="personnes"]');
          f.hidden = false; f.querySelector("input").focus();
          return;
        }
        if (def.type === "personnes") reponses.personnes = Number(v);
        else if (def.type === "revenus") reponses.profil = v;
        else reponses[cle] = v;
        if (cle === "revenus") reponses.revenus = v;
        transition = true;
        window.setTimeout(function () { aller(def.suite(reponses)); }, mouvementReduit.matches ? 0 : 160);
      });
    });

    var fPers = zone.querySelector('[data-saisie="personnes"]');
    if (fPers) fPers.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = Number(fPers.querySelector("input").value);
      var err = fPers.querySelector(".erreur-champ");
      if (!Number.isInteger(n) || n < 6 || n > 20) { err.textContent = "Indiquez un nombre entre 6 et 20."; return; }
      err.textContent = ""; reponses.personnes = n; aller(def.suite(reponses));
    });

    var fCp = zone.querySelector('[data-saisie="codePostal"]');
    if (fCp) {
      var champ = fCp.querySelector("input");
      champ.addEventListener("input", function () { champ.value = champ.value.replace(/\D/g, "").slice(0, 5); });
      fCp.addEventListener("submit", function (e) {
        e.preventDefault();
        var err = fCp.querySelector(".erreur-champ");
        if (!C.region(champ.value, AIDES)) {
          err.textContent = "Saisissez les 5 chiffres du code postal.";
          champ.setAttribute("aria-invalid", "true"); champ.focus(); return;
        }
        champ.removeAttribute("aria-invalid"); err.textContent = "";
        reponses.codePostal = champ.value;
        aller(def.suite(reponses));
      });
    }

    var r = zone.querySelector("[data-retour]");
    if (r) r.addEventListener("click", revenir);
  }

  /* ---------- Le devis ---------- */
  function valeurLigne(cle) {
    var o;
    if (cle === "chauffage" && reponses.chauffage) {
      o = trouver(ETAPES.chauffage.options, reponses.chauffage).court;
      if (reponses.circuitEau) o += " · " + trouver(ETAPES.circuitEau.options, reponses.circuitEau).court;
      return o;
    }
    if (cle === "statut" && reponses.statut) return trouver(ETAPES.statut.options, reponses.statut).court;
    if (cle === "age" && reponses.age) return trouver(ETAPES.age.options, reponses.age).court;
    if (cle === "personnes" && reponses.personnes) return reponses.personnes + " personne" + (reponses.personnes > 1 ? "s" : "");
    if (cle === "codePostal" && reponses.codePostal) {
      var reg = C.region(reponses.codePostal, AIDES);
      return reponses.codePostal + (reg === "IDF" ? " · Île-de-France" : reg === "outremer" ? " · Outre-mer" : "");
    }
    if (cle === "revenus" && reponses.profil) {
      if (reponses.profil === "inconnu") return "À vérifier";
      var p = C.trouverProfil(reponses.profil, AIDES);
      return '<span class="pastille" style="--profil:' + p.couleur + '" aria-hidden="true"></span>Profil ' + p.nom;
    }
    return null;
  }
  function trouver(liste, v) { for (var i = 0; i < liste.length; i++) if (liste[i].v === v) return liste[i]; return { court: v }; }

  function majTicket(resultat) {
    var fini = etape === "resultat";
    var remplies = 0, derniere = "";
    var html = LIGNES.map(function (l) {
      var v = valeurLigne(l.cle);
      if (v) remplies++;
      var classe = "ticket-ligne", contenu;
      if (v) {
        contenu = v;
        if (!dejaImprimees[l.cle + v]) { classe += " imprime"; dejaImprimees[l.cle + v] = true; }
      } else {
        classe += " vide";
        contenu = fini ? "non requis" : "—";
      }
      if (v) derniere = l.libelle + " : " + v.replace(/<[^>]+>/g, "");
      return '<li class="' + classe + '"><span class="ticket-lib">' + l.libelle + '</span><span class="ticket-points" aria-hidden="true"></span><span class="ticket-val">' + (v ? contenu : '<span class="sr">' + (fini ? "non requis" : "pas encore répondu") + '</span><span aria-hidden="true">' + contenu + "</span>") + "</span></li>";
    }).join("");
    ticket.querySelector('[data-ticket="reponses"]').innerHTML = html;
    var total = fini ? LIGNES.length : Math.min(parcoursPrevu(), LIGNES.length);
    ticket.querySelector('[data-ticket="avancee"]').textContent = (fini ? "Terminé" : remplies + " sur " + total);
    ticket.querySelector('[data-ticket="derniere"]').textContent = derniere;
    ticket.classList.toggle("actif", remplies > 0 || fini);
    section.classList.toggle("en-cours", remplies > 0 && !fini);

    var montants = ticket.querySelector('[data-ticket="montants"]');
    var totalEl = ticket.querySelector('[data-ticket="total"]');
    var court = ticket.querySelector('[data-ticket="total-court"]');
    if (resultat && resultat.issue !== "arret") {
      montants.hidden = false;
      montants.innerHTML = resultat.lignes.map(function (l) {
        var val = l.montant !== undefined ? C.euros(l.montant) : l.min !== undefined ? C.euros(l.min) + " à " + C.euros(l.max) : l.texte;
        return '<li class="ticket-ligne ticket-montant imprime' + (l.texte ? " ticket-texte" : "") + '"><span class="ticket-lib">' + echapper(l.libelle) + '</span><span class="ticket-points" aria-hidden="true"></span><span class="ticket-val">' + echapper(val) + "</span></li>";
      }).join("");
      if (resultat.total !== null) { compter(totalEl, resultat.total); court.textContent = C.euros(resultat.total); }
      else if (resultat.totalMin !== null) { totalEl.textContent = C.euros(resultat.totalMin) + " à " + C.euros(resultat.totalMax); court.textContent = C.euros(resultat.totalMax); }
      else { totalEl.textContent = "Prime CEE"; court.textContent = "CEE"; }
    } else {
      montants.hidden = true; montants.innerHTML = "";
      annulerCompte(totalEl);
      totalEl.textContent = "—"; court.textContent = "";
    }
  }

  var animationsTotal = new WeakMap();

  function annulerCompte(el) {
    cancelAnimationFrame(animationsTotal.get(el));
    animationsTotal.delete(el);
  }

  function compter(el, cible) {
    annulerCompte(el);
    if (mouvementReduit.matches) { el.textContent = C.euros(cible); return; }
    var debut = performance.now(), duree = 600;
    function pas(t) {
      if (!el.isConnected) return;
      var p = Math.min(1, (t - debut) / duree);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = C.euros(p === 1 ? cible : Math.round((cible * e) / 100) * 100);
      if (p < 1) animationsTotal.set(el, requestAnimationFrame(pas));
      else animationsTotal.delete(el);
    }
    pas(debut);
  }

  /* ---------- Résultat ---------- */
  var NOTES = {
    "ecretement": function (r) { return "Toutes aides confondues (MaPrimeRénov' et prime CEE), le total ne peut pas dépasser " + Math.round(AIDES.ecretement[r.profil.id] * 100) + " % du prix des travaux, retenu dans la limite de " + C.euros(AIDES.plafondDepensePAC) + "."; },
    "revenu-inconnu": function () { return "Le montant exact dépend de votre revenu fiscal de référence : je le vérifie avec vous."; },
    "rose-exclu": function () { return "Au-dessus des plafonds « intermédiaires », MaPrimeRénov' ne finance plus la pompe à chaleur ; la prime CEE reste possible."; },
    "age-a-verifier": function () { return "La maison doit avoir au moins " + AIDES.ageMinimumLogement + " ans (sauf remplacement d'une chaudière fioul) : on le vérifiera."; },
    "bailleur": function () { return "Propriétaire bailleur : vous vous engagez à louer le logement en résidence principale pendant au moins 6 ans."; },
    "exception-fioul": function () { return "Votre maison a moins de " + AIDES.ageMinimumLogement + " ans, mais le remplacement d'une chaudière fioul reste aidé."; },
    "cuve": function () { return "La prime « dépose de cuve » est versée si la cuve à fioul est retirée ou neutralisée pendant les travaux."; },
    "creation-circuit": function () { return "Sans radiateurs à eau, il faut créer un circuit de chauffage : c'est un chantier en plus, on en parle au téléphone."; },
    "circuit-a-verifier": function () { return "Il faudra vérifier si la maison a des radiateurs à eau : sinon, un circuit de chauffage est à créer."; },
  };

  function textesResultat(r) {
    var fossile = reponses.chauffage === "gaz" || reponses.chauffage === "fioul";
    var cee = fossile
      ? "La prime énergie CEE « Coup de pouce chauffage » s'ajoute : son montant dépend du fournisseur d'énergie, je la calcule avec vous."
      : "Une prime énergie CEE peut s'ajouter : son montant dépend du fournisseur d'énergie, je la calcule avec vous.";
    if (r.issue === "estimation") {
      if (r.total !== null) {
        return {
          titre: "Vous pouvez recevoir",
          montant: '<span data-compte="' + r.total + '">' + C.euros(r.total) + "</span><small>d'aides publiques pour votre pompe à chaleur</small>",
          profil: '<span class="profil"><span class="pastille" style="--profil:' + r.profil.couleur + '" aria-hidden="true"></span>Profil ' + r.profil.nom + " · " + r.profil.categorie + "</span>",
          texte: cee,
        };
      }
      return {
        titre: "Selon vos revenus, vous pouvez recevoir",
        montant: C.euros(r.totalMin) + " à " + C.euros(r.totalMax) + "<small>d'aides publiques pour votre pompe à chaleur</small>",
        texte: cee,
      };
    }
    var t = {
      "revenus-superieurs": { titre: "Pas de MaPrimeRénov' à votre niveau de revenus, mais une prime reste possible", texte: fossile ? "La prime énergie « Coup de pouce chauffage » est versée quels que soient vos revenus quand une pompe à chaleur remplace une chaudière gaz ou fioul. Son montant dépend du fournisseur : je le calcule avec vous." : cee },
      "recent": { titre: "Maison de moins de " + AIDES.ageMinimumLogement + " ans : pas de MaPrimeRénov'", texte: "MaPrimeRénov' demande un logement d'au moins " + AIDES.ageMinimumLogement + " ans, sauf pour remplacer une chaudière fioul. " + cee },
      "secondaire": { titre: "MaPrimeRénov' est réservée aux résidences principales", texte: "Pour une résidence secondaire, seule la prime énergie CEE peut s'appliquer. Je vous dis ce qu'elle représente pour votre projet." },
      "outremer": { titre: "En outre-mer, les aides sont différentes", texte: "Les plafonds et les montants ne sont pas ceux de la métropole. Laissez-moi votre numéro : je vous dis ce qui s'applique chez vous." },
      "locataire": { titre: "Les aides sont réservées aux propriétaires", texte: "Votre propriétaire peut, lui, en bénéficier en tant que propriétaire bailleur : parlez-lui-en, ou envoyez-lui le lien de cette page. Pour un conseil gratuit, France Rénov' répond au " + AIDES.franceRenov.telephone + "." },
      "hors-zone": { titre: "Je n'interviens pas encore dans votre département", texte: "Pour un conseil gratuit près de chez vous, France Rénov' répond au " + AIDES.franceRenov.telephone + "." },
    }[r.raison];
    return t;
  }

  var dernierResultat = null;
  function afficherResultat() {
    var r = C.evaluer({
      chauffage: reponses.chauffage, circuitEau: reponses.circuitEau, statut: reponses.statut, age: reponses.age,
      personnes: reponses.personnes, codePostal: reponses.codePostal || "", profil: reponses.profil,
    }, AIDES, SITE);
    dernierResultat = r;
    var t = textesResultat(r);
    var notes = r.notes.filter(function (n) { return NOTES[n] && !(n === "ecretement" && !r.profil); });
    zone.innerHTML = '<div class="resultat entre resultat-' + r.issue + '">' +
      '<h2 class="resultat-titre" tabindex="-1" data-titre>' + t.titre + "</h2>" +
      (t.montant ? '<p class="resultat-montant">' + t.montant + "</p>" : "") +
      (t.profil || "") +
      '<p class="resultat-texte">' + t.texte + "</p>" +
      (notes.length ? '<ul class="resultat-notes">' + notes.map(function (n) { return "<li>" + echapper(NOTES[n](r)) + "</li>"; }).join("") + "</ul>" : "") +
      '<button type="button" class="retour" data-retour><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>Modifier mes réponses</button>' +
      "</div>";
    zone.querySelector("[data-retour]").addEventListener("click", revenir);
    var compte = zone.querySelector("[data-compte]");
    if (compte) compter(compte, Number(compte.getAttribute("data-compte")));
    section.classList.add("fini");
    // Le fond du simulateur prend la couleur du résultat (profil MaPrimeRénov' ou issue sans prime).
    section.setAttribute("data-resultat", r.profil ? r.profil.id : (r.issue === "estimation" ? "fourchette" : r.issue));
    if (r.profil) section.style.setProperty("--couleur-resultat", r.profil.couleur); else section.style.removeProperty("--couleur-resultat");
    ticket.classList.remove("ouvert");
    majTicket(r);
    if (r.formulaire) afficherFormulaire(r); else { contact.hidden = true; contact.innerHTML = ""; }
    if (!mesureFaite && window.MESURE) { window.MESURE.evenement("SimulationResult", true); mesureFaite = true; }
  }

  /* ---------- Demande de rappel ---------- */
  function afficherFormulaire(r) {
    var titre = r.issue === "estimation"
      ? "Faire vérifier mon estimation"
      : "Faire le point sur mon projet";
    contact.innerHTML =
      '<form class="contact" novalidate>' +
        '<h3 class="contact-titre">' + titre + "</h3>" +
        '<p class="contact-intro">' + echapper(SITE.accueil.rappelIntro) + "</p>" +
        '<div class="champ"><label for="c-prenom">Prénom</label><input id="c-prenom" name="prenom" autocomplete="given-name" maxlength="60" required aria-describedby="e-prenom"><p class="erreur-champ" id="e-prenom"></p></div>' +
        '<div class="champ"><label for="c-tel">Téléphone</label><input id="c-tel" name="telephone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required aria-describedby="e-tel"><p class="erreur-champ" id="e-tel"></p></div>' +
        '<div class="champ"><label for="c-email">Email <span class="facultatif">facultatif, pour recevoir ce récapitulatif</span></label><input id="c-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" aria-describedby="e-email"><p class="erreur-champ" id="e-email"></p></div>' +
        '<fieldset class="champ"><legend>Le meilleur moment pour vous appeler <span class="facultatif">facultatif</span></legend>' +
          '<div class="bascule bascule-quatre" role="group">' +
            ["Peu importe", "Le matin", "Le midi", "Après 17 h"].map(function (m, i) { return '<button type="button" class="bascule-choix" data-creneau="' + m + '" aria-pressed="' + (i === 0) + '">' + m + "</button>"; }).join("") +
          "</div></fieldset>" +
        '<div class="piege" aria-hidden="true"><label>Laissez ce champ vide <input name="site_web" tabindex="-1" autocomplete="off"></label></div>' +
        '<div class="accord"><input id="c-accord" type="checkbox" required aria-describedby="e-accord"><label for="c-accord">Je demande à être rappelé au sujet de mon projet de pompe à chaleur. Mes réponses sont conservées pour préparer cet appel (<a href="confidentialite.html" target="_blank" rel="noopener">confidentialité</a>).</label></div>' +
        '<p class="erreur-champ" id="e-accord"></p>' +
        '<button class="bouton-sim bouton-large bouton-pan" type="submit"><span>Demander un rappel</span></button>' +
        '<p class="contact-rassurance"><svg aria-hidden="true" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg><span>Votre numéro reste entre nous : il n\'est ni vendu ni cédé. Andreas appelle depuis le <span class="nowrap">' + echapper(SITE.telephone.affiche) + "</span>.</span></p>" +
        '<div class="envoi-erreur" role="alert" hidden></div>' +
      "</form>";
    contact.hidden = false;
    var form = contact.querySelector("form");
    var creneau = "Peu importe";
    form.querySelectorAll("[data-creneau]").forEach(function (b) {
      b.addEventListener("click", function () {
        form.querySelectorAll("[data-creneau]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true"); creneau = b.getAttribute("data-creneau");
      });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); envoyer(form, r, creneau); });
  }

  function erreur(form, id, champId, message) {
    var p = form.querySelector("#" + id), champ = form.querySelector("#" + champId);
    p.textContent = message || "";
    if (message) champ.setAttribute("aria-invalid", "true"); else champ.removeAttribute("aria-invalid");
    return !message;
  }

  var envoiEnCours = false;
  function envoyer(form, r, creneau) {
    if (envoiEnCours) return;
    var prenom = form.prenom.value.trim();
    var tel = C.normaliserTelephone(form.telephone.value);
    var email = form.email.value.trim();
    var ok = [
      erreur(form, "e-prenom", "c-prenom", prenom ? "" : "Indiquez votre prénom."),
      erreur(form, "e-tel", "c-tel", tel ? "" : "Saisissez un numéro français à 10 chiffres, par exemple 06 12 34 56 78."),
      erreur(form, "e-email", "c-email", !email || C.emailValide(email) ? "" : "Cette adresse email semble incomplète."),
      erreur(form, "e-accord", "c-accord", form.querySelector("#c-accord").checked ? "" : "Cochez la case pour demander ce rappel."),
    ].every(Boolean);
    if (!ok) { var premier = form.querySelector('[aria-invalid="true"]'); if (premier) premier.focus(); return; }

    var boite = form.querySelector(".envoi-erreur");
    boite.hidden = true;
    if (!SITE.envoiDemandes.url) {
      boite.innerHTML = "Le formulaire n'est pas encore relié à la boîte de réception. Appelez-moi directement au <a href=\"tel:" + SITE.telephone.international + "\">" + SITE.telephone.affiche + "</a>.";
      boite.hidden = false; return;
    }

    var p = r.profil, region = C.region(reponses.codePostal || "", AIDES);
    var estimation = r.total !== null ? C.euros(r.total) : r.totalMin !== null ? C.euros(r.totalMin) + " à " + C.euros(r.totalMax) : "CEE seule";
    var lignePac = r.lignes.filter(function (l) { return /MaPrimeRénov/.test(l.libelle); })[0];
    var ligneCuve = r.lignes.filter(function (l) { return /cuve/.test(l.libelle); })[0];
    var donnees = {
      version: 1,
      envoyeLe: new Date().toISOString(),
      prenom: prenom, telephone: tel, email: email, creneau: creneau,
      codePostal: reponses.codePostal || "", departement: C.departement(reponses.codePostal || "") || "",
      region: region === "IDF" ? "Île-de-France" : region === "outremer" ? "Outre-mer" : "Hors Île-de-France",
      chauffage: valeurLigne("chauffage") || "",
      logement: valeurLigne("statut") || "",
      anciennete: valeurLigne("age") || "",
      personnes: reponses.personnes || "",
      revenus: reponses.profil === "inconnu" ? "Ne sait pas" : (reponses.profil ? C.tranches(region, reponses.personnes, AIDES).filter(function (t) { return t.profil === reponses.profil; })[0].libelle : ""),
      profil: p ? p.nom : "",
      maprimerenov: lignePac ? (lignePac.montant !== undefined ? lignePac.montant : lignePac.min + "-" + lignePac.max) : 0,
      cuveFioul: ligneCuve ? (ligneCuve.montant !== undefined ? ligneCuve.montant : ligneCuve.min + "-" + ligneCuve.max) : "",
      estimation: estimation,
      resultat: r.issue + (r.raison ? " (" + r.raison + ")" : ""),
      notes: r.notes.join(", "),
      saison: document.documentElement.getAttribute("data-saison") || "",
      bareme: AIDES.source.court + " (vérifié le " + AIDES.verifieLe + ")",
      origine: window.MESURE ? window.MESURE.origine() : {},
      consentement: true,
      // Preuve de la demande de rappel : le texte exact que le visiteur a coché.
      demandeTexte: form.querySelector('label[for="c-accord"]').textContent.trim(),
      site_web: form.site_web.value,
    };

    envoiEnCours = true;
    var bouton = form.querySelector('button[type="submit"]');
    bouton.disabled = true; bouton.textContent = "Envoi en cours…";
    var arret = typeof AbortController === "function" ? new AbortController() : null;
    var minuteur = window.setTimeout(function () { if (arret) arret.abort(); }, 20000);

    fetch(SITE.envoiDemandes.url, { method: "POST", body: JSON.stringify(donnees), signal: arret ? arret.signal : undefined })
      .then(function (rep) { return rep.json(); })
      .then(function (rep) {
        if (!rep || rep.ok !== true) throw new Error((rep && rep.erreur) || "refus");
        if (window.MESURE) window.MESURE.evenement("Lead");
        merci(prenom, email);
      })
      .catch(function () {
        boite.innerHTML = "Votre demande n'est pas partie (connexion interrompue). Réessayez dans un instant, ou appelez-moi au <a href=\"tel:" + SITE.telephone.international + "\">" + SITE.telephone.affiche + "</a>.";
        boite.hidden = false;
        bouton.disabled = false; bouton.textContent = "Réessayer l'envoi";
      })
      .then(function () { envoiEnCours = false; window.clearTimeout(minuteur); });
  }

  function merci(prenom, email) {
    contact.innerHTML =
      '<div class="merci" tabindex="-1">' +
        '<span class="merci-coche" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
        '<h3 class="contact-titre">C\'est noté, ' + echapper(prenom) + ".</h3>" +
        "<p>Je vous appelle " + echapper(SITE.delaiRappel) + ' depuis le <span class="nowrap">' + echapper(SITE.telephone.affiche) + "</span>. Gardez votre dernier avis d'impôt à portée de main : on vérifiera ensemble votre revenu fiscal de référence.</p>" +
        (email ? "<p>Un récapitulatif de votre simulation part à <strong>" + echapper(email) + "</strong>.</p>" : "") +
        "<p>" + echapper(SITE.nom) + "</p>" +
      "</div>";
    contact.querySelector(".merci").focus();
  }

  /* Accès direct et ouverture explicite depuis la page de présentation. */
  function ouvrirSimulation(placerFocus) {
    section.hidden = false;
    if (placerFocus) {
      zone.querySelector("[data-titre]").focus({ preventScroll: true });
      cadrer();
    }
  }

  section.hidden = location.hash !== "#simulateur";
  document.querySelectorAll('a[href="#simulateur"]').forEach(function (lien) {
    lien.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (location.hash !== "#simulateur") history.pushState(null, "", "#simulateur");
      ouvrirSimulation(true);
    });
  });
  window.addEventListener("hashchange", function () {
    if (location.hash === "#simulateur") ouvrirSimulation(true);
  });

  /* ---------- Devis sur téléphone : bande repliable ---------- */
  var tete = ticket.querySelector(".ticket-tete");
  function regleTete() {
    if (grandEcran.matches || section.classList.contains("fini")) {
      tete.setAttribute("aria-expanded", "true"); tete.setAttribute("tabindex", "-1"); ticket.classList.remove("ouvert");
    } else {
      tete.setAttribute("aria-expanded", String(ticket.classList.contains("ouvert"))); tete.removeAttribute("tabindex");
    }
  }
  tete.addEventListener("click", function () {
    if (grandEcran.matches || section.classList.contains("fini")) return;
    ticket.classList.toggle("ouvert");
    regleTete();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && ticket.classList.contains("ouvert")) { ticket.classList.remove("ouvert"); regleTete(); tete.focus(); }
  });
  (grandEcran.addEventListener ? grandEcran.addEventListener.bind(grandEcran, "change") : grandEcran.addListener.bind(grandEcran))(regleTete);
  new MutationObserver(regleTete).observe(section, { attributes: true, attributeFilter: ["class"] });
  section.classList.add("dans-la-vue");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entrees) {
      var visible = entrees[0].isIntersecting;
      section.classList.toggle("dans-la-vue", visible);
      if (!visible) ticket.classList.remove("ouvert");
    }, { rootMargin: "-64px 0px 0px 0px" }).observe(section);
  }

  /* ---------- Démarrage ---------- */
  var d = new Date();
  ticket.querySelector('[data-ticket="date"]').textContent = "Simulation du " + d.toLocaleDateString("fr-FR");
  var lienSource = ticket.querySelector('[data-ticket="source"]');
  lienSource.textContent = AIDES.source.court + " (guide Anah), vérifié le " + new Date(AIDES.verifieLe + "T12:00:00").toLocaleDateString("fr-FR");
  lienSource.href = AIDES.source.url;
  afficherQuestion("chauffage");
  majTicket();
  regleTete();

  // Le calculateur d'économies reprend l'énergie choisie ici.
  window.SIMULATEUR = { reponses: reponses };
})();
