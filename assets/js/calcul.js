/* Règles de calcul du simulateur — fonctions pures, sans affichage.
   Tous les chiffres viennent de contenu/aides.js et contenu/energie.js.
   Testé par tests/simulateur.test.mjs. */
(function (racine) {
  "use strict";

  // Espaces fines insécables (U+202F) entre milliers et avant « € », comme en typographie française.
  var euros = function (n) {
    return Math.round(n).toLocaleString("fr-FR").replace(/\s/g, " ") + " €";
  };

  function departement(codePostal) {
    if (!/^\d{5}$/.test(codePostal)) return null;
    if (/^9[78]/.test(codePostal)) return codePostal.slice(0, 3);
    if (/^20/.test(codePostal)) return Number(codePostal) < 20200 ? "2A" : "2B";
    return codePostal.slice(0, 2);
  }

  function region(codePostal, aides) {
    var dep = departement(codePostal);
    if (!dep) return null;
    if (dep.length === 3) return "outremer";
    return aides.departementsIDF.indexOf(dep) !== -1 ? "IDF" : "horsIDF";
  }

  function plafonds(nomRegion, personnes, aides) {
    var bareme = aides.plafonds[nomRegion];
    var n = Math.max(1, Math.floor(personnes));
    if (n <= 5) return bareme[n].slice();
    return bareme[5].map(function (valeur, i) {
      return valeur + (n - 5) * bareme.parPersonneEnPlus[i];
    });
  }

  // Les quatre tranches de revenu proposées au visiteur, avec le profil correspondant.
  function tranches(nomRegion, personnes, aides) {
    var p = plafonds(nomRegion, personnes, aides);
    var f = function (n) { return euros(n); };
    return [
      { profil: "bleu", libelle: "Jusqu'à " + f(p[0]) },
      { profil: "jaune", libelle: "De " + f(p[0] + 1) + " à " + f(p[1]) },
      { profil: "violet", libelle: "De " + f(p[1] + 1) + " à " + f(p[2]) },
      { profil: "rose", libelle: "Plus de " + f(p[2]) },
    ];
  }

  function profilDepuisRevenu(nomRegion, personnes, revenu, aides) {
    var p = plafonds(nomRegion, personnes, aides);
    if (revenu <= p[0]) return "bleu";
    if (revenu <= p[1]) return "jaune";
    if (revenu <= p[2]) return "violet";
    return "rose";
  }

  function trouverProfil(id, aides) {
    for (var i = 0; i < aides.profils.length; i++) if (aides.profils[i].id === id) return aides.profils[i];
    return null;
  }

  var FOSSILE = { gaz: true, fioul: true };

  /* r = { chauffage: gaz|fioul|electrique|autre, circuitEau: oui|non|nsp|undefined,
           statut: occupant|bailleur|secondaire|locataire, age: plus15|moins15|nsp,
           personnes: nombre, codePostal: "91000", profil: bleu|jaune|violet|rose|inconnu }
     site = { zone: { restreinte, departements } } (facultatif) */
  function evaluer(r, aides, site) {
    var res = { issue: "estimation", raison: null, profil: null, lignes: [], total: null, totalMin: null, totalMax: null, notes: [], formulaire: true };

    if (r.statut === "locataire") {
      res.issue = "arret"; res.raison = "locataire"; res.formulaire = false;
      return res;
    }
    var dep = departement(r.codePostal || "");
    var nomRegion = region(r.codePostal || "", aides);
    if (site && site.zone && site.zone.restreinte && dep && site.zone.departements.indexOf(dep) === -1) {
      res.issue = "arret"; res.raison = "hors-zone"; res.formulaire = false;
      return res;
    }
    if (nomRegion === "outremer") { res.issue = "rappel"; res.raison = "outremer"; return res; }
    // Sans radiateurs à eau, la PAC air/eau reste aidée mais demande de créer un circuit : estimation + avertissement.
    if (r.chauffage === "electrique" || r.chauffage === "autre") {
      if (r.circuitEau === "non") res.notes.push("creation-circuit");
      if (r.circuitEau === "nsp") res.notes.push("circuit-a-verifier");
    }
    if (r.statut === "secondaire") { res.issue = "sans-mpr"; res.raison = "secondaire"; ajouterCee(res, r); return res; }
    if (r.age === "moins15" && !(aides.exceptionFioulMoinsDe15Ans && r.chauffage === "fioul")) {
      res.issue = "sans-mpr"; res.raison = "recent"; ajouterCee(res, r); return res;
    }

    var fioul = r.chauffage === "fioul";
    if (r.profil === "inconnu" || !r.profil) {
      var ids = ["bleu", "jaune", "violet"];
      var pac = ids.map(function (id) { return aides.pompeAChaleurAirEau[id]; });
      res.lignes.push({ libelle: "MaPrimeRénov' — pompe à chaleur air/eau", min: Math.min.apply(null, pac), max: Math.max.apply(null, pac) });
      res.totalMin = Math.min.apply(null, pac); res.totalMax = Math.max.apply(null, pac);
      if (fioul) {
        var cuve = ids.map(function (id) { return aides.deposeCuveFioul[id]; });
        res.lignes.push({ libelle: "Dépose de la cuve à fioul", min: Math.min.apply(null, cuve), max: Math.max.apply(null, cuve) });
        res.totalMin += Math.min.apply(null, cuve); res.totalMax += Math.max.apply(null, cuve);
        res.notes.push("cuve");
      }
      res.notes.push("revenu-inconnu");
      res.notes.push("rose-exclu");
    } else {
      res.profil = trouverProfil(r.profil, aides);
      var mpr = aides.pompeAChaleurAirEau[r.profil];
      if (!mpr) { res.issue = "sans-mpr"; res.raison = "revenus-superieurs"; ajouterCee(res, r); return res; }
      res.lignes.push({ libelle: "MaPrimeRénov' — pompe à chaleur air/eau", montant: mpr });
      res.total = mpr;
      if (fioul && aides.deposeCuveFioul[r.profil]) {
        res.lignes.push({ libelle: "Dépose de la cuve à fioul", montant: aides.deposeCuveFioul[r.profil] });
        res.total += aides.deposeCuveFioul[r.profil];
        res.notes.push("cuve");
      }
      res.notes.push("ecretement");
    }
    ajouterCee(res, r);
    if (r.age === "nsp") res.notes.push("age-a-verifier");
    if (r.statut === "bailleur") res.notes.push("bailleur");
    if (fioul && r.age === "moins15") res.notes.push("exception-fioul");
    return res;
  }

  function ajouterCee(res, r) {
    res.lignes.push({
      libelle: FOSSILE[r.chauffage] ? "Prime énergie CEE « Coup de pouce »" : "Prime énergie CEE",
      texte: "en plus, selon le fournisseur",
    });
  }

  /* Prix moyen toutes taxes à partir des montants hors taxes de contenu/prix.js. */
  function prixMoyen(prix) {
    var ht = prix.materielHT + prix.poseHT;
    var tva = Math.round(ht * prix.tva / 100);
    return { materielHT: prix.materielHT, poseHT: prix.poseHT, tva: tva, ttc: ht + tva };
  }

  /* Pour un montant de devis : MaPrimeRénov' de chaque profil et reste à payer AVANT la prime CEE.
     L'aide ne dépasse jamais le taux d'écrêtement appliqué à la dépense retenue (plafonnée). */
  function resteACharge(devis, aides) {
    var retenue = Math.min(devis, aides.plafondDepensePAC);
    return aides.profils.map(function (profil) {
      var forfait = aides.pompeAChaleurAirEau[profil.id] || 0;
      var mpr = Math.min(forfait, Math.round(retenue * (aides.ecretement[profil.id] || 0)));
      return { profil: profil, mpr: mpr, reste: devis - mpr };
    });
  }

  /* Économies annuelles estimées, en fourchette (euros arrondis à la dizaine). */
  function economies(chauffage, facture, energie) {
    if (!(chauffage === "gaz" || chauffage === "fioul")) return null;
    if (!(facture >= energie.facture.min && facture <= energie.facture.max)) return null;
    var prixUtile = chauffage === "gaz"
      ? energie.prixGazKWh / energie.rendementChaudiere.gaz
      : energie.prixFioulLitre / energie.kWhParLitreFioul / energie.rendementChaudiere.fioul;
    var part = function (scop) { return Math.max(0, 1 - energie.prixElectriciteKWh / scop / prixUtile); };
    var arrondi = function (n) { return Math.round(n / 10) * 10; };
    var min = part(energie.scop.prudent), max = part(energie.scop.favorable);
    return { min: arrondi(facture * min), max: arrondi(facture * max), pourcentMin: Math.round(min * 100), pourcentMax: Math.round(max * 100) };
  }

  /* Téléphone français → "06 12 34 56 78", ou null si invalide. */
  function normaliserTelephone(saisie) {
    var chiffres = String(saisie || "").replace(/[\s.\-()]/g, "");
    chiffres = chiffres.replace(/^(\+33|0033)/, "0");
    if (!/^0[1-9]\d{8}$/.test(chiffres)) return null;
    return chiffres.replace(/(\d{2})(?=\d)/g, "$1 ");
  }

  function emailValide(saisie) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(saisie || "").trim());
  }

  var api = {
    euros: euros, departement: departement, region: region, plafonds: plafonds, tranches: tranches,
    profilDepuisRevenu: profilDepuisRevenu, trouverProfil: trouverProfil, evaluer: evaluer,
    prixMoyen: prixMoyen, resteACharge: resteACharge,
    economies: economies, normaliserTelephone: normaliserTelephone, emailValide: emailValide,
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else racine.CALCUL = api;
})(this);
