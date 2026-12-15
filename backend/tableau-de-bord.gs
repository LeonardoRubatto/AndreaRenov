/* ==========================================================================
   TABLEAU DE BORD « SUIVI PUBS » — fichier à coller dans le même projet Apps Script que apps-script.gs.
   Il ne modifie ni la réception des demandes ni leur contenu. Voir INSTALLATION.md, étape 7.

   À quoi ça sert : Meta ne voit que les visiteurs qui ont accepté les cookies et ne sait pas qui signe.
   Ce tableau relie ce qu'on dépense en publicité aux demandes réellement reçues et aux devis signés.

   Ce que le script fait (relançable sans danger) :
   - ajoute à « Demandes » la colonne « Devis signé (commission €) » si elle manque, et une liste de choix
     dans « Statut de l'appel » (les mots déjà écrits restent acceptés) ;
   - crée l'onglet « Dépenses Meta » s'il n'existe pas (jamais effacé ensuite) ;
   - recrée l'onglet « Suivi pubs » (chiffres clés, tableau par annonce, graphiques).
   Les noms de fonctions commencent par « suivi » pour ne rien écraser dans apps-script.gs.
   ========================================================================== */

var SUIVI = {
  DEMANDES: "Demandes",
  DEPENSES: "Dépenses Meta",
  TABLEAU: "Suivi pubs",
  COMMISSION: "Devis signé (commission €)",
  LIGNES: 5000, // nombre de lignes lues dans « Demandes » et « Dépenses Meta »
};

/* Statuts proposés dans « Statut de l'appel ». L'ordre est celui du parcours d'un prospect. */
var SUIVI_STATUTS = ["À rappeler", "Pas de réponse", "Appelé", "Non éligible", "Éligible", "Devis envoyé", "Signé", "Perdu"];
var SUIVI_ABOUTI = ["Appelé", "Non éligible", "Éligible", "Devis envoyé", "Signé", "Perdu"];
var SUIVI_ELIGIBLE = ["Éligible", "Devis envoyé", "Signé", "Perdu"];
var SUIVI_SIGNE = ["Signé"];

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Suivi pubs")
    .addItem("Créer ou mettre à jour le tableau de bord", "suiviCreerTableauDeBord")
    .addToUi();
}

/* ---------- Outils ---------- */
function suiviLettre(numero) { // 1 → A, 27 → AA
  var s = "";
  while (numero > 0) { var r = (numero - 1) % 26; s = String.fromCharCode(65 + r) + s; numero = Math.floor((numero - 1) / 26); }
  return s;
}

function suiviColonne(feuille, titre, creer) {
  var derniere = Math.max(feuille.getLastColumn(), 1);
  var titres = feuille.getRange(1, 1, 1, derniere).getValues()[0];
  var i = titres.indexOf(titre);
  if (i === -1) {
    if (!creer) throw new Error("Colonne introuvable dans « " + feuille.getName() + " » : « " + titre + " ». Le tableau de bord lit les colonnes par leur titre : ne pas les renommer.");
    i = titres.length;
    feuille.getRange(1, i + 1).setValue(titre).setFontWeight("bold").setBackground("#f5f3ee");
  }
  return suiviLettre(i + 1);
}

function suiviPlage(nomFeuille, lettre) {
  return "'" + nomFeuille + "'!$" + lettre + "$2:$" + lettre + "$" + SUIVI.LIGNES;
}

/* Somme de plusieurs COUNTIFS (une par statut). `base` = critères communs, sans le statut. */
function suiviCompter(base, plageStatut, statuts) {
  return statuts.map(function (s) { return "COUNTIFS(" + base + "," + plageStatut + ',"' + s + '")'; }).join("+");
}

/* ---------- Préparation des onglets ---------- */
function suiviPreparer(classeur) {
  var demandes = classeur.getSheetByName(SUIVI.DEMANDES);
  if (!demandes) throw new Error("L'onglet « " + SUIVI.DEMANDES + " » n'existe pas encore : il se crée à la première demande reçue.");

  var lettreStatut = suiviColonne(demandes, "Statut de l'appel", false);
  var lettreCommission = suiviColonne(demandes, SUIVI.COMMISSION, true);

  // Liste de choix dans « Statut de l'appel » ; un texte déjà saisi reste accepté.
  var n = suiviNumero(lettreStatut);
  demandes.getRange(2, n, SUIVI.LIGNES - 1, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(SUIVI_STATUTS, true).setAllowInvalid(true).build());
  var nc = suiviNumero(lettreCommission);
  demandes.getRange(2, nc, SUIVI.LIGNES - 1, 1).setNumberFormat("#,##0.00 \"€\"");

  var depenses = classeur.getSheetByName(SUIVI.DEPENSES);
  if (!depenses) {
    depenses = classeur.insertSheet(SUIVI.DEPENSES);
    depenses.getRange(1, 1, 1, 4).setValues([["Date", "Campagne", "Annonce", "Dépensé (€)"]])
      .setFontWeight("bold").setBackground("#f5f3ee");
    depenses.getRange("A1").setNote("Un jour de la période couverte par la ligne (obligatoire : sans date, la ligne n'est pas comptée).");
    depenses.getRange("B1").setNote("Nom de la campagne, tel qu'il apparaît dans Meta Ads.");
    depenses.getRange("C1").setNote("Nom de l'annonce, identique à celui de Meta Ads et à utm_content. Une ligne par annonce.");
    depenses.getRange("D1").setNote("Montant dépensé, en euros, d'après Meta Ads.");
    depenses.getRange(2, 1, SUIVI.LIGNES - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText("Saisir une date, par exemple 15/01/2027.").build());
    depenses.setFrozenRows(1);
    depenses.setColumnWidths(1, 1, 110); depenses.setColumnWidths(2, 2, 260); depenses.setColumnWidths(4, 1, 110);
    depenses.getRange(2, 1, SUIVI.LIGNES - 1, 1).setNumberFormat("dd/mm/yyyy");
    depenses.getRange(2, 4, SUIVI.LIGNES - 1, 1).setNumberFormat("#,##0.00 \"€\"");
  }
  return { demandes: demandes, depenses: depenses, lettreStatut: lettreStatut, lettreCommission: lettreCommission };
}

function suiviNumero(lettre) {
  var n = 0;
  for (var i = 0; i < lettre.length; i++) n = n * 26 + (lettre.charCodeAt(i) - 64);
  return n;
}

/* ---------- Construction du tableau de bord ---------- */
function suiviCreerTableauDeBord() {
  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var p = suiviPreparer(classeur);

  var D = SUIVI.DEMANDES, S = SUIVI.DEPENSES;
  var date = suiviPlage(D, suiviColonne(p.demandes, "Date", false));
  var annonce = suiviPlage(D, suiviColonne(p.demandes, "Annonce", false));
  var statut = suiviPlage(D, p.lettreStatut);
  var commission = suiviPlage(D, p.lettreCommission);
  var sDate = suiviPlage(S, "A"), sAnnonce = suiviPlage(S, "C"), sMontant = suiviPlage(S, "D");

  // Période choisie : on garde les dates déjà saisies si le tableau existe déjà.
  var ancien = classeur.getSheetByName(SUIVI.TABLEAU);
  var du = "", au = "";
  if (ancien) { du = ancien.getRange("B2").getValue(); au = ancien.getRange("D2").getValue(); classeur.deleteSheet(ancien); }
  var f = classeur.insertSheet(SUIVI.TABLEAU, 0);
  f.setHiddenGridlines(true);

  var NUIT = "#1f2a44", PAPIER = "#f5f3ee";

  f.getRange("A1").setValue("Suivi des publicités").setFontSize(18).setFontWeight("bold").setFontColor(NUIT);
  f.getRange("A2").setValue("Période : du").setHorizontalAlignment("right");
  f.getRange("B2").setValue(du).setNumberFormat("dd/mm/yyyy").setBackground("#fff8e0");
  f.getRange("C2").setValue("au").setHorizontalAlignment("right");
  f.getRange("D2").setValue(au).setNumberFormat("dd/mm/yyyy").setBackground("#fff8e0");
  f.getRange("E2").setValue("Cases jaunes vides = depuis le début. Les demandes sont comptées à leur date de réception.").setFontColor("#777777").setFontStyle("italic");

  // Critères de date, utilisés par toutes les formules (cachés loin à droite).
  f.getRange("AA1:AB1").setValues([["début", "fin"]]);
  f.getRange("AA2").setFormula('=IF($B$2="","<>",">="&$B$2)');
  f.getRange("AB2").setFormula('=IF($D$2="","<>","<"&($D$2+1))');
  f.getRange("AA1:AB2").setFontColor("#999999");
  var dd = date + ",$AA$2," + date + ",$AB$2";            // demandes de la période
  var ddPub = dd + "," + annonce + ',"<>"';                 // demandes de la période venant d'une pub
  var sd = sDate + ",$AA$2," + sDate + ",$AB$2";            // dépenses de la période

  // Chiffres clés
  var titres = ["Dépensé", "Demandes (toutes)", "Demandes via pub", "Coût par demande", "Appels aboutis", "Éligibles", "Signés", "Commission", "Bilan"];
  f.getRange(4, 1, 1, titres.length).setValues([titres]);
  f.getRange("A5").setFormula("=SUMIFS(" + sMontant + "," + sd + ")");
  f.getRange("B5").setFormula("=COUNTIFS(" + dd + ")");
  f.getRange("C5").setFormula("=COUNTIFS(" + ddPub + ")");
  f.getRange("D5").setFormula('=IFERROR(A5/C5,"")');
  f.getRange("E5").setFormula("=" + suiviCompter(ddPub, statut, SUIVI_ABOUTI));
  f.getRange("F5").setFormula("=" + suiviCompter(ddPub, statut, SUIVI_ELIGIBLE));
  f.getRange("G5").setFormula("=" + suiviCompter(ddPub, statut, SUIVI_SIGNE));
  f.getRange("H5").setFormula("=SUMIFS(" + commission + "," + ddPub + ")");
  f.getRange("I5").setFormula("=H5-A5");
  f.getRange("A4:I4").setBackground(NUIT).setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center").setWrap(true);
  f.getRange("A5:I5").setBackground(PAPIER).setFontSize(16).setFontWeight("bold").setHorizontalAlignment("center");
  f.getRange("A5").setNumberFormat("#,##0 \"€\"");
  f.getRange("D5").setNumberFormat("#,##0.00 \"€\"");
  f.getRange("H5:I5").setNumberFormat("#,##0 \"€\"");
  f.setRowHeight(4, 34); f.setRowHeight(5, 44);

  f.getRange("A7").setValue("Chaque semaine : recopier la dépense de Meta dans l'onglet « " + S + " ». Tout le reste se calcule seul.")
    .setFontColor("#777777").setFontStyle("italic");

  // Tableau par annonce : la liste des annonces vient des demandes et des dépenses saisies.
  var entete = ["Annonce", "Demandes", "Appels aboutis", "Éligibles", "Signés", "Commission", "Dépensé", "Coût par demande", "Coût par signé", "Bilan"];
  f.getRange("A8").setValue("Par annonce").setFontWeight("bold").setFontColor(NUIT).setFontSize(12);
  f.getRange(9, 1, 1, entete.length).setValues([entete])
    .setBackground(NUIT).setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center").setWrap(true);
  f.setRowHeight(9, 34);
  f.getRange("A10").setFormula('=IFERROR(SORT(UNIQUE(FILTER({' + annonce + ';' + sAnnonce + '},{' + annonce + ';' + sAnnonce + '}<>""))),"")');
  var ligne = dd + "," + annonce + ",$A10:$A";
  var vide = 'IF($A10:$A="","",';
  f.getRange("B10").setFormula("=ARRAYFORMULA(" + vide + "COUNTIFS(" + ligne + ")))");
  f.getRange("C10").setFormula("=ARRAYFORMULA(" + vide + suiviCompter(ligne, statut, SUIVI_ABOUTI) + "))");
  f.getRange("D10").setFormula("=ARRAYFORMULA(" + vide + suiviCompter(ligne, statut, SUIVI_ELIGIBLE) + "))");
  f.getRange("E10").setFormula("=ARRAYFORMULA(" + vide + suiviCompter(ligne, statut, SUIVI_SIGNE) + "))");
  f.getRange("F10").setFormula("=ARRAYFORMULA(" + vide + "SUMIFS(" + commission + "," + ligne + ")))");
  f.getRange("G10").setFormula("=ARRAYFORMULA(" + vide + "SUMIFS(" + sMontant + "," + sd + "," + sAnnonce + ",$A10:$A)))");
  f.getRange("H10").setFormula('=ARRAYFORMULA(' + vide + 'IFERROR(G10:G/B10:B,"")))');
  f.getRange("I10").setFormula('=ARRAYFORMULA(' + vide + 'IFERROR(G10:G/E10:E,"")))');
  f.getRange("J10").setFormula("=ARRAYFORMULA(" + vide + "F10:F-G10:G))");
  f.getRange("F10:J" + (9 + 60)).setNumberFormat("#,##0.00 \"€\"");
  f.getRange("B10:E69").setHorizontalAlignment("center");

  // Données des graphiques (colonnes cachées loin à droite).
  f.getRange("AI1:AJ1").setValues([["Étape", "Nombre"]]);
  f.getRange("AI2:AI5").setValues([["Demandes via pub"], ["Appels aboutis"], ["Éligibles"], ["Signés"]]);
  f.getRange("AJ2").setFormula("=C5"); f.getRange("AJ3").setFormula("=E5"); f.getRange("AJ4").setFormula("=F5"); f.getRange("AJ5").setFormula("=G5");
  f.getRange("AE1:AF1").setValues([["Jour", "Demandes"]]);
  f.getRange("AE2").setFormula('=IFERROR(SORT(UNIQUE(ARRAYFORMULA(INT(FILTER(' + date + ',' + date + '<>"",' + date + '>=TODAY()-30))))),"")');
  f.getRange("AF2").setFormula('=ARRAYFORMULA(IF(AE2:AE="","",COUNTIFS(' + date + ',">="&AE2:AE,' + date + ',"<"&(AE2:AE+1))))');
  f.getRange("AE2:AE40").setNumberFormat("dd/mm");
  f.getRange("AE1:AJ1").setFontColor("#999999");

  // Graphiques
  f.insertChart(f.newChart().setChartType(Charts.ChartType.BAR)
    .addRange(f.getRange("AI1:AJ5")).setNumHeaders(1)
    .setOption("title", "Du clic au devis signé").setOption("legend", { position: "none" })
    .setOption("colors", ["#2f5d8a"]).setOption("width", 520).setOption("height", 260)
    .setPosition(8, 12, 0, 0).build());
  f.insertChart(f.newChart().setChartType(Charts.ChartType.COLUMN)
    .addRange(f.getRange("AE1:AF31")).setNumHeaders(1)
    .setOption("title", "Demandes par jour (30 derniers jours)").setOption("legend", { position: "none" })
    .setOption("colors", ["#2f5d8a"]).setOption("width", 520).setOption("height", 260)
    .setPosition(22, 12, 0, 0).build());
  f.insertChart(f.newChart().setChartType(Charts.ChartType.COLUMN)
    .addRange(f.getRange("A9:A40")).addRange(f.getRange("H9:H40")).setNumHeaders(1)
    .setOption("title", "Coût par demande, par annonce (€)").setOption("legend", { position: "none" })
    .setOption("colors", ["#b5651d"]).setOption("width", 520).setOption("height", 260)
    .setPosition(36, 12, 0, 0).build());

  f.setColumnWidth(1, 230);
  f.setColumnWidths(2, 9, 125);
  f.setColumnWidths(11, 1, 20);
  f.setFrozenRows(0);
  SpreadsheetApp.setActiveSheet(f);
  SpreadsheetApp.getUi().alert("Tableau de bord prêt.\n\nOnglet « " + S + " » : recopier chaque semaine la dépense de Meta.\nOnglet « Demandes » : remplir « Statut de l'appel » et, après une signature, « " + SUIVI.COMMISSION + " ».");
}
