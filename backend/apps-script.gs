/**
 * Andreas Rénov Conseil — réception des demandes du simulateur.
 *
 * Ce script vit dans le Google Sheet des demandes (Extensions → Apps Script) et tourne avec le compte Google d'Andreas.
 * À chaque demande envoyée par le site :
 *   1. une ligne est ajoutée dans l'onglet « Demandes » ;
 *   2. Andreas reçoit un email « Nouveau prospect » (notification Gmail sur son téléphone) ;
 *   3. si le visiteur a donné son email, il reçoit un récapitulatif et la présentation des services.
 *
 * Installation pas à pas : backend/INSTALLATION.md
 * Après toute modification de ce fichier : Déployer → Gérer les déploiements → modifier → Nouvelle version.
 */

/* ======================= RÉGLAGES (à garder alignés avec contenu/site.js) ======================= */
var CONFIG = {
  EMAIL_ANDREAS: "andreas.miambanzila@gmail.com", // reçoit les notifications de nouveaux prospects
  NOM_EXPEDITEUR: "Andreas — Rénov Conseil",
  TELEPHONE: "07 79 96 93 52",
  TELEPHONE_INTERNATIONAL: "+33779969352",
  SITE: "https://andreasrenov.fr", // ⚠️ domaine à confirmer
  DELAI_RAPPEL: "sous 24 h ouvrées",
  ONGLET: "Demandes",
  // Notification de secours sur téléphone via l'application gratuite « ntfy » (laisser vide pour désactiver).
  // Aucune donnée personnelle n'y est envoyée : seulement « Nouveau prospect ». Voir INSTALLATION.md, étape 6.
  NTFY_SUJET: "",
};

/* Colonnes du tableau : [clé envoyée par le site, titre de colonne]. Les deux dernières sont pour le suivi d'Andreas. */
var COLONNES = [
  ["envoyeLe", "Date"],
  ["prenom", "Prénom"],
  ["telephone", "Téléphone"],
  ["email", "Email"],
  ["creneau", "Moment préféré"],
  ["codePostal", "Code postal"],
  ["departement", "Département"],
  ["region", "Barème"],
  ["chauffage", "Chauffage actuel"],
  ["logement", "Logement"],
  ["anciennete", "Ancienneté"],
  ["personnes", "Personnes du foyer"],
  ["revenus", "Revenu fiscal déclaré"],
  ["profil", "Profil MaPrimeRénov'"],
  ["maprimerenov", "MaPrimeRénov' estimée (€)"],
  ["cuveFioul", "Dépose cuve (€)"],
  ["estimation", "Total affiché"],
  ["resultat", "Résultat"],
  ["notes", "Points à vérifier"],
  ["utm_source", "Source pub"],
  ["utm_campaign", "Campagne"],
  ["utm_content", "Annonce"],
  ["saison", "Saison du site"],
  ["bareme", "Barème utilisé"],
  ["emailEnvoye", "Récapitulatif envoyé"],
  ["", "Statut de l'appel"],
  ["", "Notes d'Andreas"],
];

/* ======================= RÉCEPTION ======================= */
function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Champ piège rempli = robot : on répond « ok » sans rien enregistrer.
    if (d.site_web) return reponse({ ok: true });

    var erreur = verifier(d);
    if (erreur) return reponse({ ok: false, erreur: erreur });

    // Double envoi (double clic, réseau lent) : une seule ligne par téléphone toutes les 10 minutes.
    var cache = CacheService.getScriptCache();
    var cle = "tel-" + d.telephone.replace(/\D/g, "");
    if (cache.get(cle)) return reponse({ ok: true, doublon: true });

    var verrou = LockService.getScriptLock();
    verrou.waitLock(15000);
    var feuille, ligne;
    try {
      feuille = onglet();
      var origine = d.origine || {};
      var valeurs = COLONNES.map(function (c) {
        if (!c[0]) return "";
        if (c[0] === "envoyeLe") return new Date();
        if (/^utm_/.test(c[0])) return proteger(origine[c[0]] || "");
        if (c[0] === "emailEnvoye") return d.email ? "en cours" : "pas d'email";
        return proteger(d[c[0]]);
      });
      feuille.appendRow(valeurs);
      ligne = feuille.getLastRow();
    } finally {
      verrou.releaseLock();
    }
    cache.put(cle, "1", 600);

    notifierAndreas(d, ligne);

    if (d.email) {
      var etat = "oui";
      try { envoyerRecapitulatif(d); } catch (err) { etat = "échec : " + err.message; }
      var col = indexColonne("emailEnvoye");
      if (col) feuille.getRange(ligne, col).setValue(etat);
    }
    return reponse({ ok: true });
  } catch (err) {
    console.error(err);
    return reponse({ ok: false, erreur: "serveur" });
  }
}

/* Vérification simple : http(s)://…/exec ouvert dans un navigateur doit afficher « OK ». */
function doGet() {
  return ContentService.createTextOutput("OK — réception des demandes Andreas Rénov Conseil");
}

function verifier(d) {
  if (!d.prenom || String(d.prenom).length > 60) return "prenom";
  if (!/^0[1-9]( \d{2}){4}$/.test(String(d.telephone || ""))) return "telephone";
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return "email";
  if (d.consentement !== true) return "consentement";
  return null;
}

/* Empêche qu'une valeur soit interprétée comme une formule de tableur. */
function proteger(v) {
  if (v === undefined || v === null) return "";
  var s = String(v).slice(0, 500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function onglet() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var f = classeur.getSheetByName(CONFIG.ONGLET);
  if (!f) {
    f = classeur.insertSheet(CONFIG.ONGLET);
    f.appendRow(COLONNES.map(function (c) { return c[1]; }));
    f.setFrozenRows(1);
    f.getRange(1, 1, 1, COLONNES.length).setFontWeight("bold").setBackground("#f5f3ee");
    f.getRange("A:A").setNumberFormat("dd/mm/yyyy hh:mm");
    f.getRange("C:C").setNumberFormat("@");
    f.setColumnWidths(1, COLONNES.length, 150);
  }
  return f;
}

function indexColonne(cle) {
  for (var i = 0; i < COLONNES.length; i++) if (COLONNES[i][0] === cle) return i + 1;
  return 0;
}

function reponse(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

/* ======================= EMAILS ======================= */
function echapper(t) {
  return String(t === undefined || t === null ? "" : t).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function tableau(lignes) {
  return '<table style="border-collapse:collapse;font:15px/1.5 Arial,sans-serif;color:#1a1f2b">' +
    lignes.filter(function (l) { return l[1] !== "" && l[1] !== undefined && l[1] !== null; }).map(function (l) {
      return '<tr><td style="padding:4px 16px 4px 0;color:#4a5160;white-space:nowrap;vertical-align:top">' + echapper(l[0]) +
        '</td><td style="padding:4px 0;font-weight:bold">' + echapper(l[1]) + "</td></tr>";
    }).join("") + "</table>";
}

function notifierAndreas(d, ligne) {
  var sujet = "Nouveau prospect : " + d.prenom + " · " + d.telephone + " · " + (d.estimation || "");
  var lien = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  var html =
    '<div style="font:16px/1.5 Arial,sans-serif;color:#1a1f2b;max-width:560px">' +
    '<p style="font-size:20px;font-weight:bold;margin:0 0 4px">' + echapper(d.prenom) + " veut être rappelé</p>" +
    '<p style="margin:0 0 16px;color:#4a5160">Moment préféré : ' + echapper(d.creneau || "peu importe") + "</p>" +
    '<p style="margin:0 0 20px"><a href="tel:' + echapper(d.telephone.replace(/\s/g, "")) + '" style="display:inline-block;background:#1a1f2b;color:#fff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold">Appeler le ' + echapper(d.telephone) + "</a></p>" +
    tableau([
      ["Email", d.email],
      ["Code postal", d.codePostal + (d.region ? " (" + d.region + ")" : "")],
      ["Chauffage", d.chauffage],
      ["Logement", d.logement],
      ["Ancienneté", d.anciennete],
      ["Foyer", d.personnes ? d.personnes + " pers." : ""],
      ["Revenus déclarés", d.revenus],
      ["Profil", d.profil],
      ["Total affiché", d.estimation],
      ["Résultat", d.resultat],
      ["À vérifier", d.notes],
      ["Publicité", (d.origine && (d.origine.utm_campaign || d.origine.utm_source)) || ""],
    ]) +
    '<p style="margin:20px 0 0"><a href="' + lien + '" style="color:#b8400b">Ouvrir le tableau des demandes</a> (ligne ' + ligne + ")</p></div>";
  MailApp.sendEmail({ to: CONFIG.EMAIL_ANDREAS, subject: sujet, htmlBody: html, body: sujet + "\n" + lien, name: "Site — nouveaux prospects" });

  if (CONFIG.NTFY_SUJET) {
    try {
      UrlFetchApp.fetch("https://ntfy.sh/" + encodeURIComponent(CONFIG.NTFY_SUJET), {
        method: "post", payload: "Nouveau prospect — détails dans Gmail", headers: { Title: "Andreas Rénov Conseil", Priority: "high" }, muteHttpExceptions: true,
      });
    } catch (err) { console.warn("ntfy : " + err.message); }
  }
}

function envoyerRecapitulatif(d) {
  var estimation = d.estimation && d.estimation !== "CEE seule"
    ? "<p style=\"margin:0 0 6px\">Estimation des aides de l'État pour votre pompe à chaleur :</p>" +
      '<p style="font:bold 28px/1.2 Consolas,monospace;color:#b8400b;margin:0 0 16px">' + echapper(d.estimation) + "</p>"
    : "<p>D'après vos réponses, MaPrimeRénov' ne s'applique pas à votre situation, mais la prime énergie CEE peut rester possible. Je regarde votre cas de près lors de notre appel.</p>";
  var html =
    '<div style="font:16px/1.55 Arial,sans-serif;color:#1a1f2b;max-width:560px">' +
    "<p>Bonjour " + echapper(d.prenom) + ",</p>" +
    "<p>Merci d'avoir fait la simulation sur mon site. Voici le récapitulatif de vos réponses.</p>" +
    '<div style="background:#f5f3ee;padding:18px 20px;margin:20px 0">' + estimation +
      tableau([
        ["Chauffage actuel", d.chauffage],
        ["Logement", d.logement],
        ["Ancienneté", d.anciennete],
        ["Foyer", d.personnes ? d.personnes + " personne" + (d.personnes > 1 ? "s" : "") : ""],
        ["Code postal", d.codePostal],
        ["Profil MaPrimeRénov'", d.profil],
      ]) +
      '<p style="font-size:13px;color:#4a5160;margin:14px 0 0">' + echapper(d.bareme || "") + ". Estimation indicative : le montant définitif dépend de votre dossier et du devis.</p>" +
    "</div>" +
    '<p style="font-weight:bold;margin:24px 0 8px">La suite</p>' +
    "<p>Je vous appelle " + echapper(CONFIG.DELAI_RAPPEL) + " depuis le " + echapper(CONFIG.TELEPHONE) + ". Gardez votre dernier avis d'impôt à portée de main : on vérifiera ensemble votre revenu fiscal de référence.</p>" +
    '<p style="font-weight:bold;margin:24px 0 8px">Si besoin, je peux aussi vous accompagner pour</p>' +
    '<ul style="padding-left:20px;margin:0">' +
      "<li>vérifier toutes les aides possibles : MaPrimeRénov', prime énergie CEE, TVA à 5,5 %, éco-prêt à taux zéro ;</li>" +
      "<li>organiser une visite technique gratuite avec un installateur certifié RGE, et comprendre son devis ;</li>" +
      "<li>préparer et déposer les dossiers d'aides dans le bon ordre, avant les travaux ;</li>" +
      "<li>suivre le chantier jusqu'à la mise en service.</li>" +
    "</ul>" +
    "<p style=\"margin-top:20px\">Mon accompagnement est gratuit pour vous. Une question d'ici là ? Répondez simplement à cet email ou appelez-moi au " +
      '<a href="tel:' + CONFIG.TELEPHONE_INTERNATIONAL + '" style="color:#1a1f2b;font-weight:bold">' + echapper(CONFIG.TELEPHONE) + "</a>.</p>" +
    "<p>À très vite,<br>Andreas<br><span style=\"color:#4a5160\">Andreas Rénov Conseil · conseiller indépendant en rénovation énergétique</span></p>" +
    '<p style="font-size:12px;color:#6b717c;margin-top:28px;border-top:1px solid #e4e1da;padding-top:12px">Vous recevez cet email parce que vous avez demandé à être rappelé sur ' + echapper(CONFIG.SITE.replace(/^https?:\/\//, "")) +
      ". Pour faire supprimer vos données, répondez simplement « supprimer » à cet email.</p>" +
    "</div>";
  MailApp.sendEmail({
    to: d.email,
    subject: "Votre simulation d'aides pour une pompe à chaleur",
    htmlBody: html,
    body: "Bonjour " + d.prenom + ", merci pour votre simulation. Estimation : " + (d.estimation || "à vérifier") + ". Je vous appelle " + CONFIG.DELAI_RAPPEL + " depuis le " + CONFIG.TELEPHONE + ". Andreas",
    name: CONFIG.NOM_EXPEDITEUR,
    replyTo: CONFIG.EMAIL_ANDREAS,
  });
}

/* ======================= TEST MANUEL ======================= */
/* Dans l'éditeur Apps Script : choisir « testerUneDemande » puis Exécuter. Une ligne de test et deux emails partent. */
function testerUneDemande() {
  var faux = {
    postData: {
      contents: JSON.stringify({
        prenom: "Test", telephone: "06 00 00 00 00", email: CONFIG.EMAIL_ANDREAS, creneau: "Le matin", codePostal: "91230",
        departement: "91", region: "Île-de-France", chauffage: "Chaudière fioul", logement: "Résidence principale", anciennete: "Plus de 15 ans",
        personnes: 3, revenus: "De 42 358 € à 51 564 €", profil: "Jaune", maprimerenov: 4000, cuveFioul: 800, estimation: "4 800 €",
        resultat: "estimation", notes: "ecretement, cuve", saison: "hiver", bareme: "Barème Anah au 1er janvier 2026", origine: { utm_source: "test" },
        consentement: true, site_web: "",
      }),
    },
  };
  CacheService.getScriptCache().remove("tel-0600000000");
  console.log(doPost(faux).getContent());
}
