/**
 * Andreas Rénov Conseil — réception des demandes du simulateur.
 *
 * Ce script vit dans le Google Sheet des demandes (Extensions → Apps Script) et tourne avec le compte Google qui
 * le déploie. Les notifications vont à CONFIG.EMAIL_ANDREAS, quel que soit ce compte.
 * À chaque demande envoyée par le site :
 *   1. une ligne est ajoutée dans l'onglet « Demandes », avec la preuve de la demande de rappel (date, texte coché)
 *      et la date limite pour rappeler (à conserver 3 ans : Code de la consommation, article R. 223-4) ;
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
  ["rappelAvant", "Rappeler au plus tard le"],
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
  ["demandeTexte", "Demande de rappel : texte coché par le visiteur"],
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

    var recuLe = new Date();
    d.rappelAvant = dateLimiteRappel(recuLe);

    var verrou = LockService.getScriptLock();
    verrou.waitLock(15000);
    var feuille, ligne;
    try {
      feuille = onglet();
      var origine = d.origine || {};
      var valeurs = COLONNES.map(function (c) {
        if (!c[0]) return "";
        if (c[0] === "envoyeLe") return recuLe;
        if (c[0] === "rappelAvant") return d.rappelAvant;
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
  if (d.consentement !== true || !String(d.demandeTexte || "").trim()) return "consentement";
  return null;
}

/* Un rappel demandé doit être passé dans les 5 jours ouvrables (R. 223-4). On compte du lundi au samedi sans retirer
   les jours fériés : la date obtenue n'est jamais plus tardive que la limite légale. */
function dateLimiteRappel(depuis) {
  var jour = new Date(depuis.getTime()), restant = 5;
  while (restant > 0) {
    jour.setDate(jour.getDate() + 1);
    if (jour.getDay() !== 0) restant--;
  }
  return jour;
}

function dateEnClair(date) {
  var jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  return jours[date.getDay()] + " " + (date.getDate() === 1 ? "1er" : date.getDate()) + " " + mois[date.getMonth()];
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
    f.getRange(2, indexColonne("rappelAvant"), f.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy");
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

/* Couleurs du site. Les emails sont mis en page avec des tableaux et des styles en ligne : c'est ce que les
   messageries savent afficher. Bodoni n'y est pas disponible : Georgia le remplace pour les titres. */
var NUIT = "#1b2738", BLEU = "#2e4f7d", OR = "#e8a64a", GRIS = "#f4f6f9", TRAIT = "#e2e7ee", DOUX = "#4a5667";
var SANS = "font-family:Helvetica,Arial,sans-serif;", SERIF = "font-family:Georgia,'Times New Roman',serif;";

/* Le cadre commun : bandeau nuit avec le logo, filet or, feuille blanche, mention en dessous. */
function gabarit(apercu, corps, pied) {
  return '<div style="display:none;max-height:0;overflow:hidden">' + echapper(apercu) + "</div>" +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + GRIS + ';' + SANS + '">' +
    '<tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">' +
    '<tr><td style="background:' + NUIT + ';padding:20px 28px;border-bottom:4px solid ' + OR + '">' +
      '<img src="cid:logo" width="62" height="32" alt="A.R.C" style="display:inline-block;vertical-align:middle;border:0">' +
      '<span style="display:inline-block;vertical-align:middle;margin-left:12px;color:#ffffff;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase">' + echapper("Andreas Rénov Conseil") + "</span>" +
    "</td></tr>" +
    '<tr><td style="padding:28px;font-size:16px;line-height:1.6;color:' + NUIT + '">' + corps + "</td></tr>" +
    "</table>" +
    (pied ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="padding:16px 28px;font-size:12px;line-height:1.55;color:#6f7a89">' + pied + "</td></tr></table>" : "") +
    "</td></tr></table>";
}

function titreEmail(texte) {
  return '<h1 style="' + SERIF + 'font-weight:normal;font-size:28px;line-height:1.2;margin:0 0 14px;color:' + NUIT + '">' + echapper(texte) + "</h1>";
}

function sousTitreEmail(texte) {
  return '<p style="font-weight:bold;font-size:17px;margin:28px 0 8px;color:' + BLEU + '">' + echapper(texte) + "</p>";
}

function boutonEmail(href, texte) {
  return '<a href="' + echapper(href) + '" style="display:inline-block;background:' + BLEU + ';color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 26px;border-radius:999px">' + echapper(texte) + "</a>";
}

/* Les lignes d'un relevé : libellé à gauche, valeur à droite, filets en pointillés. */
function tableau(lignes) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:1.45">' +
    lignes.filter(function (l) { return l[1] !== "" && l[1] !== undefined && l[1] !== null; }).map(function (l) {
      return '<tr><td style="padding:9px 12px 9px 0;border-top:1px dashed #c3cad5;color:' + DOUX + ';vertical-align:top">' + echapper(l[0]) +
        '</td><td align="right" style="padding:9px 0;border-top:1px dashed #c3cad5;font-weight:bold;vertical-align:top;word-break:break-word;overflow-wrap:anywhere">' + echapper(l[1]) + "</td></tr>";
    }).join("") + "</table>";
}

/* Les points à vérifier envoyés par le simulateur (codes de assets/js/calcul.js), en clair pour Andreas. */
var POINTS = {
  "creation-circuit": "circuit d'eau à créer", "circuit-a-verifier": "circuit de radiateurs à vérifier",
  cuve: "retrait de la cuve à fioul", ecretement: "plafond MaPrimeRénov' + CEE", "revenu-inconnu": "revenu à vérifier",
  "rose-exclu": "pas d'aide si revenus supérieurs", "age-a-verifier": "ancienneté de la maison à vérifier",
  bailleur: "propriétaire bailleur", "exception-fioul": "maison récente : exception fioul",
};
function enMots(codes) {
  return String(codes || "").split(",").map(function (c) { return c.trim(); }).filter(String).map(function (c) { return POINTS[c] || c; }).join(" ; ");
}

function logoEnPiece() {
  return { logo: Utilities.newBlob(Utilities.base64Decode(LOGO_BASE64), "image/png", "logo.png") };
}

function notifierAndreas(d, ligne) {
  var sujet = "Nouveau prospect : " + d.prenom + " · " + d.telephone + " · " + (d.estimation || "");
  var lien = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  var limite = dateEnClair(d.rappelAvant);
  var corps =
    titreEmail(d.prenom + " veut être rappelé") +
    '<p style="margin:0 0 20px;color:' + DOUX + '">Moment préféré : ' + echapper(d.creneau || "peu importe") + "</p>" +
    '<p style="margin:0 0 20px">' + boutonEmail("tel:" + d.telephone.replace(/\s/g, ""), "Appeler le " + d.telephone) + "</p>" +
    '<p style="margin:0 0 24px;padding:12px 16px;background:#fbefdc;border-radius:10px;font-size:15px">À rappeler au plus tard <strong>' + echapper(limite) + "</strong>. Passé ce délai (5 jours ouvrables), l'appel devient du démarchage, interdit pour les travaux d'économies d'énergie.</p>" +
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
      ["À vérifier", enMots(d.notes)],
      ["Publicité", (d.origine && (d.origine.utm_campaign || d.origine.utm_source)) || ""],
    ]) +
    '<p style="margin:22px 0 0"><a href="' + lien + '" style="color:' + BLEU + ';font-weight:bold">Ouvrir le tableau des demandes</a> (ligne ' + ligne + ")</p>";
  MailApp.sendEmail({
    to: CONFIG.EMAIL_ANDREAS, subject: sujet, name: "Site — nouveaux prospects",
    htmlBody: gabarit("À rappeler au plus tard " + limite, corps, ""),
    body: sujet + "\nÀ rappeler au plus tard " + limite + "\n" + lien,
    inlineImages: logoEnPiece(),
  });

  if (CONFIG.NTFY_SUJET) {
    try {
      UrlFetchApp.fetch("https://ntfy.sh/" + encodeURIComponent(CONFIG.NTFY_SUJET), {
        method: "post", payload: "Nouveau prospect — détails dans Gmail", headers: { Title: "Andreas Rénov Conseil", Priority: "high" }, muteHttpExceptions: true,
      });
    } catch (err) { console.warn("ntfy : " + err.message); }
  }
}

function envoyerRecapitulatif(d) {
  var chiffre = d.estimation && d.estimation !== "CEE seule";
  var estimation = chiffre
    ? '<p style="margin:0 0 4px;color:' + DOUX + ';font-size:15px">Aides estimées pour votre pompe à chaleur</p>' +
      '<p style="margin:0 0 14px;font-size:34px;line-height:1.15;font-weight:bold;color:' + BLEU + '">' + echapper(d.estimation) + "</p>"
    : '<p style="margin:0 0 14px">D\'après vos réponses, MaPrimeRénov\' ne s\'applique pas à votre situation, mais la prime énergie CEE peut rester possible. Je regarde votre cas de près lors de notre appel.</p>';
  var etape = function (n, texte) {
    return '<tr><td width="40" style="padding:6px 0;vertical-align:top"><span style="display:inline-block;width:28px;height:28px;line-height:28px;border-radius:14px;background:' + OR + ';text-align:center;font-weight:bold;font-size:14px;color:' + NUIT + '">' + n + '</span></td><td style="padding:8px 0;vertical-align:top">' + echapper(texte) + "</td></tr>";
  };
  var corps =
    titreEmail("Bonjour " + d.prenom + ",") +
    '<p style="margin:0 0 20px">Merci pour votre simulation. En voici le récapitulatif.</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ' + TRAIT + ';border-radius:14px"><tr><td style="padding:20px 20px 16px">' + estimation +
      tableau([
        ["Chauffage actuel", d.chauffage],
        ["Logement", d.logement],
        ["Ancienneté", d.anciennete],
        ["Foyer", d.personnes ? d.personnes + " personne" + (d.personnes > 1 ? "s" : "") : ""],
        ["Code postal", d.codePostal],
        ["Profil MaPrimeRénov'", d.profil],
      ]) +
      '<p style="font-size:13px;line-height:1.5;color:' + DOUX + ';margin:14px 0 0">' + echapper(d.bareme || "") + ". Estimation indicative : le montant définitif dépend de votre dossier et du devis.</p>" +
    "</td></tr></table>" +
    sousTitreEmail("La suite") +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
      etape(1, "Je vous appelle " + CONFIG.DELAI_RAPPEL + " depuis le " + CONFIG.TELEPHONE + ". Gardez votre dernier avis d'impôt à portée de main.") +
      etape(2, "Si vous le souhaitez, un installateur certifié RGE vient voir la maison et établit un devis détaillé.") +
      etape(3, "Les dossiers d'aides partent avant les travaux. Je suis le projet jusqu'à la mise en service.") +
    "</table>" +
    '<p style="margin:18px 0 0;padding:12px 16px;background:#fbefdc;border-radius:10px;font-size:15px"><strong>Avant de signer un devis :</strong> acceptez d\'abord l\'offre de prime CEE d\'un fournisseur d\'énergie.</p>' +
    '<p style="margin:24px 0 12px">Une question d\'ici là ? Répondez à cet email ou appelez-moi.</p>' +
    "<p style=\"margin:0 0 22px\">" + boutonEmail("tel:" + CONFIG.TELEPHONE_INTERNATIONAL, CONFIG.TELEPHONE) + "</p>" +
    '<p style="margin:0">À très vite,<br><span style="' + SERIF + 'font-size:20px">Andreas</span><br><span style="font-size:14px;color:' + DOUX + '">Conseiller indépendant en rénovation énergétique</span></p>' +
    '<p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:' + DOUX + '">L\'accompagnement est gratuit pour vous. Si vous signez un devis, l\'installateur rémunère le conseiller. Cela ne change pas le prix de votre devis.</p>' +
    /* Mention obligatoire France Rénov' : texte et adresse à ne pas reformuler. */
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;border:1px solid ' + TRAIT + '"><tr><td style="padding:4px"><div style="border-top:2px solid #000000;border-bottom:2px solid #000000;padding:12px;text-align:center;font-size:14px;line-height:1.45;color:#161616">' +
      'Avant de vous engager, le service public vous informe gratuitement pour préparer et sécuriser votre projet :<br><a href="https://france-renov.gouv.fr/servicepublic" style="color:#161616;font-weight:bold;text-decoration:none">france-renov.gouv.fr</a>' +
    "</div></td></tr></table>";
  var pied = "Vous recevez cet email parce que vous avez demandé à être rappelé sur " + echapper(CONFIG.SITE.replace(/^https?:\/\//, "")) +
    ". Pour faire supprimer vos données, répondez simplement « supprimer » à cet email.";
  MailApp.sendEmail({
    to: d.email,
    subject: "Votre simulation d'aides pour une pompe à chaleur",
    htmlBody: gabarit(chiffre ? "Aides estimées : " + d.estimation : "Le récapitulatif de votre simulation", corps, pied),
    body: "Bonjour " + d.prenom + ", merci pour votre simulation. Estimation : " + (d.estimation || "à vérifier") + ". Je vous appelle " + CONFIG.DELAI_RAPPEL + " depuis le " + CONFIG.TELEPHONE + ". Andreas\n\nAvant de vous engager, le service public vous informe gratuitement pour préparer et sécuriser votre projet : https://france-renov.gouv.fr/servicepublic",
    name: CONFIG.NOM_EXPEDITEUR,
    replyTo: CONFIG.EMAIL_ANDREAS,
    inlineImages: logoEnPiece(),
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
        consentement: true, demandeTexte: "Je demande à être rappelé (demande de test)", site_web: "",
      }),
    },
  };
  CacheService.getScriptCache().remove("tel-0600000000");
  console.log(doPost(faux).getContent());
}

/* Logo A.R.C blanc des emails (assets/img/logo/arc-mono-blanc-128.png encodé) : ne pas modifier à la main. */
var LOGO_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAW8AAACACAYAAADEWej3AAAmCklEQVR42u19ebScVZXvb1fd3IzMc5hJICQgkxAwEFGgQaCNNiogugAb5dntww" +
  "kEtAe77SVCK43aPPu1Iuhqn9rNPDg1IkogIRKmgAyBBgIEQkjISKZ7q37vj2+f3J2T81Xdm1t166u6+6xVq+pW1a36ap+9f2fv39lnb4EPHz58" +
  "dMAgKQDsbeNL5j48tu+R+KPCTURY1N8rbTY5XfqwUmShdqBBlFqsn5sYn8+9j0g3RfWi0oTvKBmgrxZJ/8RVwEcbGm1JjTaAedWlMuzmvhrPO8" +
  "mRAMYD2B/ABAATAWwPYFsAYwCMBNCtINwDoBfABgBvAViktzcALADwMoClIrI6cQ3lIoC5tNGklQGcA2AsgDtE5DWS4l5Y84xERKok9wJwyVB9" +
  "rfGyKwCWAHjTGNerABaLyLocg/aIrHM97HIM2CTHAzhCb1MVtPcCMKoBX7sewGIALwB4AsBjens2BnRlBKjXRwfvzUFkMoCn9OnPi8h3SHaJSK" +
  "+rd3MWSxGpkDwGwOyCXNZa9YieB/CIGtMcEVkYLfLujXeIDgKApUNITgRwKoDTARwDYJshvqwFqnszAfwOwDwL2Ark1aHQv3YA7y4R6SX5CQA/" +
  "0BXuNhH5SAAYV/OWgTc1/KThHrfE0+42z70BYDmAZfrZYwHsCmBnAF2Jz1gBYA6AmwHcIiJLjOFX3RNvWx5749yR3BnADAAfAXCcUiCp0QPgdQ" +
  "Av6e0Nvb2lOrVGbwFYxwHYEcBOetsdwGS93y2x11NNPDcPwH8DuA3ALHPN5fA/zdJBaSMQ+RGA88zqd6CIrHPqpHlGJCIkuSuAjyvIbqXKvi+A" +
  "/QDsoQYAQ3X0F8Rp3jcPwB0AfgPgWQDLbERFcjsF8AkATgDwbgAHJcLjxQBuAfBvIjLP6o/PaPs4DObv96rNn6bgGo+VAB4H8ACAuQCeBvCSiK" +
  "wZ5HVspfTLAQCOVA//ENV9u1CUlM4J42EANwK4UUReiCKI4elIkOwi+QyzUSFZJflOw3f6aM287E3yDJI/JvkW+0aVtUd4fQ3Ji0iOSC0e6oXl" +
  "ffeBJC81emHHOpLf04UHJMu1PstH66nRMD/6+MMk783RnedJXkfyo7ofgxzdKStuhFu5xs2+R3I+c2eSM0j+G8n5CX3rNX+vIvlfJE83GXLDSw" +
  "8DMJOcTLJHBRPuL4rSB300yQOPjKArtWCS3J3kN838VGsAd4XkSpLHRwt0OQXa+lwpGFr02liSF5J81uhH+O5XSX68P4uBj5bpVtn8/QGSsxM6" +
  "s4jk90meTHJ0jn6W7SLQgOsqGWAvxVktJI8leS3J18x19pBcH137IyT/l0aPVtel4z1uvf+ECqLXrHA3RtySj9Z4TOXIAE9SL7yaA+Bh/j6t7+" +
  "/eEkXW77ZezTiSV+jCwMiI/t3okkdqBdqM1MfHkbw7oSvzNDLbMf7fANZDvdDEeENyO5Lnk5wZ6fh6o4sk+QrJr5DcPiWDjp1gkjeYlS0IZAHJ" +
  "UWaTw0frvahufTzDeNh2hL+frhemDjQyMH+fQnKJ0ZewWPyC5FgH8EJRJHsoBdIb6clskmcHfYoAWwqi66UEkJ9M8lcRiPdEv+9lkpcYXZSO00" +
  "czwV1q7Nb4q857Fz5a+m3kaVvK6+uNprzUCEbo48NILjQ6s0Ef36seulMordUNIfkZpUPsmEvyTDs3ReeJY+pHn3sfyfsiEK9EtvAUybM7kg/P" +
  "4burznu3xeaykLw4misL5H/RrLDRAMQRunEUNrjDdfy6SF7ccOO2SU4i+d8RaC/QfYu23tyLr5nkx0g+F+31VCObuIfk0R1FpeTw3TEIOO9dXK" +
  "rrQ4l5C5HTu5s5b8YDPye6huCBX+16M7ROmD4+n+RSow/rdZN7h04CLwviJLch+S+J6NN64r0kvx02NdvesTAgcH3Cg3Peu/jzNqMGeE9vtqGa" +
  "xf8n0XUEPTrRAXzIdGGcctt2zCJ5VCdv3iU28p8xulhN2MfzJGe0tUzq8N2MeO8j3QjbDryPGwLwLmm4vjvJ5UZfwjU8S3JMo9LLfOQungdoup" +
  "wdV5nN7Y5Om4soo21N8oXNxoqplOtCNNJ2XrjhuyeZUDdOOws/9rPOe7vnXQdAvhXpTLi/zBf+psr9BJKLzfy/0faeZWO88IuMLVQi+6gYL/y0" +
  "FP3ULpN/fiLMiMH7Js84cfCu433vp6c5q9HG0SLN0/Xsk8bb7sfU8Qpz/hDJ/YbNIZU6aa16+nJFwkZiivgaLXXbHg6qAYAfJn6M894O3lsSxd" +
  "0VXU+4/2uP3BoO3J+L7PYurRfict5UTlNNumRvAt8qZn9gcttEK7o6P2V+yIOR9131fG8H7wGkLn4yApQQzf1RPXTXncYA0uXRCdcbzALq9NTm" +
  "8ppiziT0JpzUoK8rSJ7Vjnz3ak09W52T7+28t29Y1tOniQZQqlHu7aG++DcEiC42hZpI8lsde4qwsXI72OwNVGqUlAibvSMLKU/zg84zF/wMyd" +
  "GRJ57ivX1ld8+7Vl2KJ3L053Jf/Adtr/87Au5/9oqOA5Lf0dGhshRNHJ4/DGhdY9n+jHebx4+IyFoAj6KvKLq9/qNIjta6364obaCzQ/x9Ja0T" +
  "/VikPxLpmnff2bJGKecC+Fdk/SBHArhWRC41XWW83n7OUPmNEJE5AM4N7fwSNhKaIFeC3hYRvCs66ceY5+5TUL4vNkr9kXsCmOJNldtHZ1v0fU" +
  "/mPH8IyXHabs/1Z2DAfQqAHyFrTtAN4CYRuUijKu8p2j8A71EAvxXAV5F1jMprIFJG5LkWqV8lkXVp2d94Q6G90CxkHZ+7ou4tAuDYIv4mH4Xw" +
  "vGE6MFnQDroyHlnnFF/8+2+nvSQnAPip2ugItc9zlY91j3tgo1cXxK8B+HUdAC8k0IXrOUaVAci6Nz+rj5/Rv1Mh7nQPfd3zrrNYLErofVWvZ4" +
  "KDd79PPwvJMchafm2vMnsdwJlKb8KBe8DeNwGEyO9TAJaqXKvtAt5M8N1zRGQ9yW4R6dFmsyneeyrJUR76+qihV0sTAB30aA8H736N0Gfy/wA4" +
  "HBnPXQVwtogs1D6U7kBtGYBXdX/mVQCXGlq42OCtDW8D3/0u89LM6FrzeO89ABzs1ImPGmO1CUVjo9jJxdOvBsG9JD8J4HwA65Hx3F8Tkfs07P" +
  "dmz4MbVZXz9Yp15Tz6pFTAUHozvlsfh27is/XHlBNdy6e59+Sjhue9BsDbOe/Z1sVUl+eukJwC4LtqjyPVPr+hTpcDd2PokzAuN7ReocE7xXe/" +
  "CGC+AWjo3y9EfJA47+2jH2N9DfDepsWbqe3Ac3cB+CGA0Sqn9QAuFJFe36BsKIBX1PueDeBOkz5YaM7bAjDQx3eXRYR63wPgjzn5ulM139t5bx" +
  "950V0pJ+Lb2sVTN0/+MnWu1quD9c8i8ielS9xhas6ieaUulKVCgrdeZC2+W6L7Wrz3FOe9feSMEcg42tTY4OLJLS9QJbk/gK8oXdIN4HkAV+rr" +
  "Tpc0wfvO7uRBZNTUZnIuFedahQD2BXCA8apnRx521fDeVWS5kIx472Od9/aR4113AxiTw4cvdzHV5GGvVtkFDvYyEVljbNdH86jk64rMeaf47p" +
  "fQl9/N6P5ZZHy4fS4+6uwK5QMJXntkzuK+yBf9ZHZJleT7ALxfo5NuAPeKyC36unvdzRtBtrcjS3MtFxG8U/ndfxSRdYHvDh6A/r0Bm+d7i9c5" +
  "8VHH8961xsL+sosphd/sAnBFJMcrXDRDE/Fols8yAL9XrKsUCrzD7mpczyTHE6rHe3udEz8enwfeeyWykcommvOILfK6AZyNvsM4I5BRlveE1E" +
  "GXVPNZCXVCf6UYVy5MYSpTl3ZfAJNq8N3I4b3LEe/tdU585I0DEjScAFgG4DlPM93M6+5GtklJswBeo5Gw29bQjJCC+VtktXkWh831IkxAiu9e" +
  "gKyOCRIpSDR1Tl5UpWJOOVn3onxYQD4k8sTD80+IyFI95UtH7Y1e9xkAJiPLMBmB7HzFXSE7zNVqyI7MQ0QWAHgHgAMBPF0U8K7Fd5dyeKDAez" +
  "8UGWHZeW8vTJUou1DVQkrviL4/6N7v4nKbfkSbZQBfUhkFOf1QC0+VfZFrCZCvEpFlga4qFURR4vrdM+vQHsH4/pB4Pua9PbyDp1sBOEj1wob8" +
  "ZV34b3fKZBOvmwCOA3CEymsEsoM5P3c5tbz7vBRiw9LU795Hw4G4nkm1Thg8W5WrnCjx6fnevmFp5//PsGn6Vbh/CMDjwUP3qdk4LtR56lEZ/k" +
  "FEXlCbdTm1KPvERjyt9krD9x9t+O5XoJxODSO3vPdLUZ0TOu/ttAk27cxUAvDhxHcLgOvVIMru2W0sPjUewAyVT5DLf3kkW8yQstXjeGxaz2ST" +
  "/O4avPd6bF7nxPta+kDU4HgasnS3qqFKSsg2xn/qG3Cb4cEZAMahr2vVOvTtC7jX7eC90Ssq5/Dd9QC3Xr73XnDe2138zAH4fE6K4NdFZLUWXv" +
  "IIrW8BOyuS18Mi8qJTSw7eKb570gD4bkSvz0rw3kEJnfceppx3OLpN8nAAHzBed6gF/ziAH/thk03tkeRkdabsHHk2joN3bn53t+G7n+qngVve" +
  "e0FOfW/nvYcv5x2+45umgBnNwv9pTTf1hX1TezzVNL8NYH2/25GDd7387ofq8d0J3nudyfem1znxQXKEtuv6DIATDRD16v3ficiDXlgpGcmeFu" +
  "HDcgCPON/t4G3rd1c1C2BL+O483puJOicHOXUyrIC7S0R6SB4D4F9MqeAeZBlNN4vIFbrX4mC06UGm3ZBlfll7mS8iS/z0qYN3qn53Kr+bA/QW" +
  "8nhvr3My/IC7l+QEADcho+PEHO++H8C5ocGAg9FmOHAUsiyTirHBP8H5bgfvnPzuwHcvNIpSHSD18jSykp61+lq6oXb2ybMA3JMB/AbA7gpCVQ" +
  "Xu3wE4TRsIwIE7GcFOS9jKPBePg3dqxHz3WpOF0t96t2Wtt5DHe0913rvzj3MrcJ+MrGTCBKVJSsg2336mwL3KTwiiVorg0Ylen/Pd+XHwtvxa" +
  "r4au70rU7y5todfQH97bqZPO8bTLphb8ViSvAvBLADuhr/Z0L4DLReQcbWTtwJ22R5LcCpvWwS9p1LLQwdvBOwbbwfLdMXVSK997mm9atneedw" +
  "Bs42lXSHaRPBNZjZtLzed2Izt5O11EriJZ8gMmde1xIoAdo9dWAnjDwdvBO/7OqYbvfg3Ak1uYjlQ1vPcrnu/dvnneoWqagm1ZwbkreIciUlHQ" +
  "3pHkpwA8COA/TWTVhaxY/aUAjhOROaE2tXPcde1xcqJD+SoAb7mIijm6UIx6JoHvHnDerenztobkQ8iOxYfaFXG+91pPeSoGeCvtUSYZFlVbMY" +
  "0JYN9NF/wZyA6S7Ba95UUANwD4voi8YQstubj7NQ6MSgcAwAo9yOTDwRswfPdg8rtT3kNVP+dDOXVODgIwN+Fd+Bj68baCaiVRSGpbve2k3uCh" +
  "CtoHAtgu+pxVyNL//h+AO0VkpfmcqtMkAxr7JmitpZYXdxENY/A2G0b7RCv9rEGe4Ar/90AO792FLN97rvPehaBLriK5SOeliow+2xXA9grc2w" +
  "EYhXRWRKDY7gDwaxF5KQL/qnvb2JJMkz0TDtSGqMmJj2HseQcPeSqAkdic795SBQn/9xSAV1URqxGnPx3Ad1wJCwHeJw7gf3qQZY3cDuD7yJoC" +
  "VKMG1uKgPahMky4A4xNAXfK9Igdv1Mjvnisibw8mjcvke68hOde0u0rV93beu7VZJqJe80IAYwGMMbeyyRbZSj3xXZGl/Z2NrC3XHJI/AXCPAW" +
  "v6fA5qjNaIJwZvj1J9bJZN8Bj7xsXhaPNgj0br/ef1c3vMd1T1/kjjrfloYgMEkjNU5r1mHip6f3h/5pPkdiQPJ/n3JJ/hpmM2yQ8mGi/4GACN" +
  "qfd7kFxlbCXM2e9NLSIfrijcl+Q6oyjHNML4zOcfpZ9bNYYegPxzjVgofAwavI/XVMBuvS9FN0lVCiT5SZJvRiD+Sz0S7wC+5TYzxdiIBe9ZDt" +
  "7wPO+onkngu18H8AQaU27S8t4L69Q58SyE1o7AT1c0d7sa3RjlfHeJSI+IXIds4/lR9PHhpwKYRfJ8zQF3AB/4KEdYEOxlhNeBcfBGDt/9sOG7" +
  "Odh2V/o5byPLKqlV56Tq3kSxT1iGTtkK5r0K5CNEZD6AU5A14RiBLCNiWwA3kPxqAHCf34aMcUGOLs9hCt6mnomgMfVM6v2emTl1TvaA1/dGO3" +
  "bSUSDvUS/8TWRNclehr+tLL4B/IPlP6tW7Bz74+djKRMk+hqnnHZRjH/Tld2MQ9UzqeXQPJGoQh/re07xIVVs3FO5VAH8awBfNSdrQKedvSZ6r" +
  "73MAR79zvZmw19EK4D4cvDEVfYcvXkdfreBGcdDhc57E5rw3vM5JxwH4dRq9lUyD4SqA/0tyinPgGEgufSXH897BI1UH7xTfvboRfHc/ee+S97" +
  "VEJ/Lmf290LOQojwZwPckRztduEXiLaWKxi4P3MAZvw3dPw+b1TEpN+k0zE5uW3teyc7zvii7Uf9C5LkWNho9G1iG+4hRZ3bFeZZZaHPd08QxT" +
  "8DYHYvbGpnz3/U2iL/J4b/G+lh2rv9/LKcPwVZI7a7NrX6jzbWUVgLU5r01yR2f4et6lBN+9CI3L70YN3vu1nKI63tcSHVVU6RfI9lDKpqZNFR" +
  "lf+2ml5Zz7zh9rkTVeSNnEAW4rnucd892rGsl3J3jv1QAejgC95H0t0UnUSahpswrAnYm5JoBPk9wagM91jTReaPnXBDYcEGgql9bwA+/KEPLd" +
  "W5Lv7dRJBwAQsqqDdj6D970bgBnufacXPyOv16LFLyx0E7QRhm/8DifwNp51zHc/0ORQrDqAfG9XSLT9UXvqXL9pFuiNHXoAnOdlEepmgr2SeL" +
  "6KLF1wijs6w8/ztnz3aH38Bhqf3523ETMPGRea4r0937tzqJOSiKxA1tPS6lVZ5346yf20LIIDUHq8WMMJOsodneHLeVu++xERWdkMvtt57+Gr" +
  "xzqH9ybSQ3uRHfF+v77HwTvt6DyTwAQv6DZcwTunnslsLcnabbqDN/ymnz8CwGyvczKsqJOY2w5z+359jwNQGryfQ1bkq5RzsG0bL+g2/GoF70" +
  "1yjannfPAQX8cU/d5Ufe/Pen3vltTznt7I+tum8t04kq9H3xXmfSXJXb0ZR67sukm+EMnOPj7Ba6Zj2LRBk4jvruqK/mWSa4egqWn4/DHINilH" +
  "5BzX/67z3ugU3ns1yceRtU5jYuPtWAA3e6SVlN0Gkk8g6yJv+7+Gx6cD+J3LbniBt+XLBMA5rQir8xYW72uJTqIAq8j2OE6JFuQAQO9x8K4puw" +
  "cBzMihVk8leWmgQt1WOpvzDhuB9ih6uSC/03nvzuVuH07MZ5j/Y1Un/cBJWnZzEvYSbGUSsgbQnjLYyZ536ARPcm8Ak40xXQxggVnph8qjmADg" +
  "qsTR6i5dXOYO4TX5aC4APY0sw6TLdKsPQH4ggD1F5OWgoy62TSLTR5Dlyu9kZGdt5UMAHnJHZ3hsWn3YbHy80uKu9a9HG1hh0/Jm34hp7w3LaO" +
  "NtJMkFiY23cB0f9PmuOW+31pi3Z7QRtIN3B9Mmqfrdc7WZbFNTBBO3buNVpPK9vb43Omrjbb163/EBrPD4XU6T1bTZXydkF6LSSQCO98Wvs8E7" +
  "Vc/kAQ1TqyLSO1Q3kwPsfS2Hjz4/kQCgMLfv9AMnNamT3wBYZ2in+PULfbOyQ8HbnJzcE301EYDG96tsZF9Lr+9dsO7xgxyP1Ni0PJjk1n7gZL" +
  "PIpaq2+5I57GQXuLI+dzrJfbRGuttLh3neqXomzazf3V+P4nEAi72+d3t2j9+CTctq4qQlkbX1OtgX65q2e1NijkKWzhgAF6iD5otfh6YKTscQ" +
  "1O8eABe6sgbv7XVOOiv0/x8ASxILckgRPMZpspryuxXACuNtx2mDF2iNdI9eOgy8U3z3/S32dEo5rdec9+7MTctVqF25cqpHWrnUSVlE3kBfff" +
  "RKYuNyNwAf9RrpHQTe5uSVbfILNL9+d3/D6dQi4rx3Z3HepRp7LOG1dyhI+WGd/HFdjj0E+ulLJEe79905nnfJ1P8NfPfiIajfPRDee0lUOQ1e" +
  "9rJjOO96Jy3D430AjPciVUnvu6IyuV8XQMnxvicA+LhmkLkMOwC8U/ndj4nIilbw3Ylwejnq897uSXROfeqeiLcNRarGoK+xrs91AhfUVr+ZIx" +
  "8xRebGZmug20y7g3cr+lU2g/d2T6L9wXsB+voypvKVD3HwrluH/y4Aj6k9pLzvfQFcpN63c9/tCt7Gs94Dm+Z3P1CQzaGB8N5u0J1x0nJ+Dd07" +
  "1Dct63rfvQD+McceAoBfqg2KK05Bta/nbet3j9HHS5HxzEXgksP3P6bXVYrCaaCP7nHeuzP0+k81Ni0P9rnuF/d9B7Jqg+XI+w7UyXYArvS878" +
  "4Ab5vf/biIvNVKvjvhkS0D8GhkuGLqnIxx3rtjxpM19HRvkjuoXvhc55qNVAF8Oef1AOjnkjxBAd/pkzYE70qiX+X9BeOQ+8N7T3HeG53Cez+b" +
  "KIkQPMYdkWWdOE1W2/sui8i9AG5MeN9Wdtdq6iB8MWwj8Dae9e4mHAWKw3fn1Tlx3hsdfVLwOQCrEyURwuu+Qd0v86YAuCxHlmEzczKAf9Dcef" +
  "e+28jzDkB3JPr47uUJeqIoRv0ogGU5vLfXOemc8SaAF2uUh53iIqp/6lI3L18E8NVE5omlTy4hOU2zVRzA2wy8bX73PBF5s0j97gzvvRTZxmWK" +
  "956qvLfXOWnvjJOyAs/8hAMhkeftm5Z1nB4F428DmI2sXGyKPikB+DHJbdRj94imDcA77leZV4K13XhvB+/2P8U5r8Zr+5Mc4RvU9RdD44VfCG" +
  "BtThZPBcBEAD8IHrvLtcDgbfju8Sg23+11TjCsM05Sx+T3BLCrL9QD2rx8EsAlOZuXZWT9Qz9C8ouaJ+70SYE9b1vPJPDdq9BXW4IFbra6vE6+" +
  "t/Pe7b9p+bSCTHxMnqqvEx28BwTgXSLyPQA3K33Sm8N/f4vkScp/d7n0ip0qaPnuJ0RkkfLd1YKewFuCzQ8Qbdx4dd4bnZIu+BKAhTVqe/sxeQ" +
  "yYIi0BuEAXxq7E4Z0gy5+SnOgbmMUF71Q9k1kF5bv7y3vv6fneHXNMfi3SJy3DOMyjrC3iv1cAOAtZ+mApp2HxTgDuIrmzObHpowjgbTJJxgN4" +
  "R4JPLqpBeJ2Tzu5hGev3w3Vqe4tnnGxR04YnAJxjZMsEfTIJwC0kx4U+mS7BYnjeMd8tAN4GMLfg4G1575U59b2d927Pet6p8VBC38M1TASwkx" +
  "+T32L++05kGSjB22ZiA/NYALeZkssO4AUA71Q9k6dEZGER+e4opBYRWYzNee9SVOfEeW+0/ablY8jS20qJ2t7bADjQKbItLh3bJSLXAfiSgnUM" +
  "4GFT80QAt5Ic5QDe/0y+WnIqNSG/u+h8N6Lre8B5744O7wXAq+irc5I6Jn+kU2SDBvBvAbi8DoCfAuB2U/zNNzFz6Ojg/NZygEtNyO+e2Wa868" +
  "wc3hvOe3fECCctZ+mcp05aHu0UWUMA/CpkNVDKCQ48APjJyDYxtw7Ui0twc1xVduAaklc3vF1fEDrJD7BvrCG5dzv0BgxUCMldSK7U66/qfa/e" +
  "36zvKRfw+ssku/QmRbouvZ8RyZIkK3p/3FDJ1VzPB6NrsI//h+TIIlXEi+a31CbAEzDhrxIyDqNH7x8iOcH+nwP3Rl0dRfInRmb/2FB7MRN1tf" +
  "mSR4LL3y7hid7fHwFNULiXSY4pmFEn5VsUAy8geIc53oHkW9EiTfP3oUWRY+oa2hDAzya5NqED9u/XSZ5gFqthGeGqTQe57UVyppHVGyRP1PeU" +
  "GsV5J/O7lUppFy6rP7z3QUWiTkxIdQrJK0h+luQubbYJJC0oUrUUwO91Xu2hkl69nncXYX8jcJ0k30XyayQvIzmhXebXUCg/R8ZxLzJZJ3Ea4a" +
  "4AfkPyEhGphLkapjRJL8kTFYuO05dfAHCKiNxjGmM0zJvZjeRqs0qcVVSaoY6X+OeJEC+Ed5+zK2OLV+cSybEkb4o8mddInlwED62fnvf0odST" +
  "yBuMryk8vquV8jPzKyS/G83vSpJ/2aYe+ESSs42sY9oqREE3ktxpuHjhkbc9kuTXI728T3uDNpZWCjwryTNM2LmO5P5tpmAlE6qszeG9byvCgm" +
  "Su9QazuPSQ3KB/ryI5IRVeOXhvdDa2Jrkomudwv4LkLq2iyIzcLjdy6zFOBEke36bO0SiS/5pYMIP8w98vkjw9/v9O5bb18ZEk50S6+GOSo5oi" +
  "AzMp/xF5f2PbqQ1SZNQvRwBT1dsqknu2EhQNcB9mgNvytgHAr2u10ic2CFvKeSeu6ztRZGWv8dxWRFlGD3ciuUzllIoC72sn5yi+VpJnKk4EmV" +
  "cTv5EkryW5o/FQOwLEbUShmPNPmuQRxmqSf920fY6QOE5yDwW2MAGvtlsPOyPIbXXzJKZOglF/W983osUh6NUJRbcLzRKS27VyDkxUdmENiuL0" +
  "oTZKswBOIrk+Ao5wXXe3AhzN/H4yZ4PPeqgHtyGAi1k89yB5cw5o20VrAcnzIuBry/MW8WEbkh8jOT+a37kkD28qbRQAjOQPIuGvI7lfq8P2LV" +
  "gJSyQPjvg3azAVNfZprUprMovMzDrGTZLvbaX3bfTjPxPGGR5f04rF0ADID3PC9x6Sh7ZgYQng/SNzHczJ0LiwXdPr7DVrlPNqDpViH98TaDYD" +
  "hOV2WbAi0D6B5O+jeV2rG9OjmzavejHd+viMSMjh/mJ9vbtNlCn8nitzPNo4bXD3oQYdA9wjST6fkztrw9DzWrjIBHkeouFgNVoQw99LSY5vgS" +
  "zDhuBeGjVaTy/M/c9aQOmEOb67xuIcru+Kds6Ntl4oyV1J/rv5vdUoXdfK4Wckj8qjIQr2+8rRc9NI3paY01+GFNVm0SSbrCAkT1VuphJt+lRJ" +
  "LjaHdEYU1QNXAQcP8Z2J35Pn9TxpDhaUhjhPeSzJhTl5yta4/2qojNtkSHSZ69zPhISVGovhTJLbG1kOyWEU431/MdovqBrAOKYVAFknsoqjlr" +
  "Y+2BJt2h1N8hcJiqgaceO9mpXyngSIl1u00byZDejzo9XJ/VXCDp4keWbDFqFw+MNw2uVIwCWSXzBKVM0xyj+RPCT6vy5DUZSG4iBPzu+JBfxe" +
  "s4FSYe0RDGpRSImMeF77G6UJ4F3WSa/leTMoRaOM2yze5Vqn/vR3f9QsMLXkWTFKfHqN04X2e8sN/j1C8vYIwK0OjxnCRTAsKHfVAe8qyb/tlF" +
  "OJMT1F8iSSdyZ+dyUhkwdIfipkCOXgjTTTu07NgSYVXJHgtKnPfcYe/Guqw0JyK5IfIjkrwa/mGeUa5XH2K6jSHEzye1FmSX+GBaRfkDx+iL3F" +
  "m2twosFLmTJUG1pK5RyhB0nm1DgSXU+W9+oG54Qh9pbGGb3eEAHnLfbIfLyQNDLqMpz3lTXmN8jrzzstjS6xoXecZrKtjpyTnkSm1RLdXzkr5E" +
  "XnLNZdeU5kzm0TJzb8b861H0ryy6pLGxJzN5fkX4ZsvEbNn/VCxyI7+TQOWQeMgwD8GYCTkHVUB7JTUaU6J+Sq5pTaGgCzkRUFehLA8wDeQtZ9" +
  "YwOAdSKyoUnc6ygAI/X3bAdgPwBHADgBwDuRFcoJpyplgAWtaH7j4wDuA/AogOcALEbWG3NJo0ri6om1XpIXALgO2Wm1rkQDiSf1N1ZDx5PBNt" +
  "oguQ36TnxtDWAXADsgK0Z2KIB9o7mXAcgzLsO7DllrrXkqyxcArEBf+db7ROTtBp5sqyp1cxOA96KvcBVVvnOQFVqa2czyxnoCtKIbc/eZnpux" +
  "zi0HMFFElplGKEBn5T8zyJrkRACfAPDRSM8qRuftnskyZI037lHMeUbLPjf6Oicgaz5zIoD3ICspHHvh6wD8FsD1AO4QkYr5jdVGzJ2YD7wbWd" +
  "eLUQC2j95XGeDR4WAEqdDubWQNiqsAviEi1wZwaiDIfQbAV/R6twIwNvH2wXa2DgYWA9UG/X3TReTpABKNoE4UPJ9Admy/11Rv6wXQDeACEbk+" +
  "gEGDAOVoAA/WkUM4Yl4ehCyhhlgL+CeJyPxGyDQC8G4A3wDwBfP9G1SmUJk/o7obFu75InJFI0BU5zfc/oCsmuUGA0w9ei1XisiXGzG/7cCHG8" +
  "AbA+B9yLr2TAewc+QA9Kjs4kSJpeoEPA3gFXUGXtHnl6id9ur/V1TeXXo/Tu1tawB7IysPPRFZz9N9a2DKowDuBHCziDwV/aZqwxdcDQuey0mT" +
  "G+yo1tgM/LsG87Mh/PybGtfRjJH6fYc1kr4w1MlJOZzozxvJoZnvO4bFGZMaTQlF4fo05Vx7+3EtTzQyn94kBExRKoAJjndso/dU2oBOiTM3di" +
  "T5F5qq/HyOLa7XW62xXM92vEryJZIvaG75q/r88hwKJB5vaTrj5TZzJOLGmzJfFjRXqqtfbXJhKZqwf12TvmOd3sL3SAvqhPei8W2nyiLyW5Kn" +
  "AbhCvYHlAP4DwN80uCY1TSh6dwFsuUfptobW3TYNG0oiMgvA+/WwxIkAjgcwWWnELlPUqqz0WKMbR5RE5CmttHcNgKkA1gO4C8AXROTtTqRLas" +
  "nELJAlfW4JgFuRdeUZg6yRxnRkNdkPUi+5u45eC7IOSttswWUt0yjsQWRFpGaJyOsJJ7La7E5ilvPeOYfmaOZYKSKrm7Bih5CnleNNEelpUhWy" +
  "oNTjAbytnbwxnAy7macwrdHp4YltEpThBgWSZs7vrgB6tCKiz+/mQF6JXhutlOL+SnEcoBTHbnrbGtk+WKkOuK9XSmWhoVueVfrsWRF5M6E3pa" +
  "EA7FY2gvXRYANvKp8WGUsRmt4OIYgPuTFG388wn/HfPjbTTVH5VGq8d2sAowFsq7dRyLjtERpJbdDIbjUyTvxtACtSMo9sotqqeZHEpsmQyr+J" +
  "gCNFCPmarLjiRj00h6QS+tR0uTtoD2rjV8w8VQa59yM2EaMo8/H/AQR5dR1jh75eAAAAAElFTkSuQmCC";
