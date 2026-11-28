// Tests des règles du simulateur contre le guide Anah 2026 (édition septembre 2026).
// Lancer : node --test tests/simulateur.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const racine = new URL("../", import.meta.url);
const charger = (fichier) => {
  const contexte = { window: {} };
  vm.runInNewContext(readFileSync(new URL(fichier, racine), "utf8"), contexte);
  return contexte.window;
};
const { AIDES } = charger("contenu/aides.js");
const { ENERGIE } = charger("contenu/energie.js");
const { SITE } = charger("contenu/site.js");
const C = createRequire(import.meta.url)("../assets/js/calcul.js");

const base = { chauffage: "gaz", statut: "occupant", age: "plus15", personnes: 3, codePostal: "91230", profil: "jaune" };

test("région depuis le code postal", () => {
  assert.equal(C.region("91230", AIDES), "IDF");
  assert.equal(C.region("75011", AIDES), "IDF");
  assert.equal(C.region("69003", AIDES), "horsIDF");
  assert.equal(C.region("20000", AIDES), "horsIDF");
  assert.equal(C.region("97400", AIDES), "outremer");
  assert.equal(C.region("9123", AIDES), null);
  assert.equal(C.departement("20190"), "2A");
  assert.equal(C.departement("20200"), "2B");
});

test("plafonds officiels au 1er janvier 2026", () => {
  assert.deepEqual([...C.plafonds("IDF", 1, AIDES)], [24031, 29253, 40851]);
  assert.deepEqual([...C.plafonds("IDF", 4, AIDES)], [49455, 60208, 84562]);
  assert.deepEqual([...C.plafonds("horsIDF", 2, AIDES)], [25393, 32553, 45842]);
  assert.deepEqual([...C.plafonds("horsIDF", 5, AIDES)], [40835, 52348, 73907]);
  // 7 personnes hors IDF = 5 personnes + 2 × montant par personne supplémentaire
  assert.deepEqual([...C.plafonds("horsIDF", 7, AIDES)], [40835 + 2 * 5151, 52348 + 2 * 6598, 73907 + 2 * 9357]);
});

test("profil : un revenu égal au plafond reste dans la catégorie", () => {
  assert.equal(C.profilDepuisRevenu("IDF", 1, 24031, AIDES), "bleu");
  assert.equal(C.profilDepuisRevenu("IDF", 1, 24032, AIDES), "jaune");
  assert.equal(C.profilDepuisRevenu("horsIDF", 3, 55196, AIDES), "violet");
  assert.equal(C.profilDepuisRevenu("horsIDF", 3, 55197, AIDES), "rose");
});

test("tranches proposées au visiteur, bornes jointives", () => {
  const t = C.tranches("horsIDF", 1, AIDES);
  assert.equal(t.length, 4);
  assert.match(t[0].libelle, /17 363/);
  assert.match(t[1].libelle, /17 364.*22 259/);
  assert.match(t[3].libelle, /^Plus de 31 185/);
});

test("forfaits PAC air/eau 5 000 / 4 000 / 3 000 / non éligible", () => {
  assert.equal(C.evaluer({ ...base, profil: "bleu" }, AIDES).total, 5000);
  assert.equal(C.evaluer({ ...base, profil: "jaune" }, AIDES).total, 4000);
  assert.equal(C.evaluer({ ...base, profil: "violet" }, AIDES).total, 3000);
  const rose = C.evaluer({ ...base, profil: "rose" }, AIDES);
  assert.equal(rose.issue, "sans-mpr");
  assert.equal(rose.raison, "revenus-superieurs");
  assert.equal(rose.formulaire, true, "un foyer Rose garde la prime CEE : on peut le rappeler");
});

test("fioul : la dépose de cuve s'ajoute", () => {
  const r = C.evaluer({ ...base, chauffage: "fioul", profil: "bleu" }, AIDES);
  assert.equal(r.total, 6200);
  assert.ok(r.lignes.some((l) => /cuve/.test(l.libelle) && l.montant === 1200));
});

test("la prime CEE n'est jamais chiffrée", () => {
  const r = C.evaluer(base, AIDES);
  const cee = r.lignes.find((l) => /CEE/.test(l.libelle));
  assert.ok(cee && cee.montant === undefined && cee.texte);
  assert.equal(AIDES.ceeMontant, null);
});

test("logement de moins de 15 ans : pas de MaPrimeRénov', sauf remplacement d'une chaudière fioul", () => {
  assert.equal(C.evaluer({ ...base, age: "moins15" }, AIDES).raison, "recent");
  const fioul = C.evaluer({ ...base, chauffage: "fioul", age: "moins15" }, AIDES);
  assert.equal(fioul.issue, "estimation");
  assert.ok(fioul.notes.includes("exception-fioul"));
});

test("statuts : locataire arrêté, résidence secondaire sans MaPrimeRénov', bailleur éligible", () => {
  const loc = C.evaluer({ ...base, statut: "locataire" }, AIDES);
  assert.equal(loc.issue, "arret");
  assert.equal(loc.formulaire, false);
  assert.equal(C.evaluer({ ...base, statut: "secondaire" }, AIDES).raison, "secondaire");
  const bailleur = C.evaluer({ ...base, statut: "bailleur" }, AIDES);
  assert.equal(bailleur.total, 4000);
  assert.ok(bailleur.notes.includes("bailleur"));
});

test("électrique : estimation, avec avertissement s'il faut créer un circuit d'eau", () => {
  const sans = C.evaluer({ ...base, chauffage: "electrique", circuitEau: "non" }, AIDES);
  assert.equal(sans.total, 4000);
  assert.ok(sans.notes.includes("creation-circuit"));
  const avec = C.evaluer({ ...base, chauffage: "electrique", circuitEau: "oui" }, AIDES);
  assert.equal(avec.total, 4000);
  assert.ok(avec.lignes.some((l) => l.libelle === "Prime énergie CEE"), "pas de « Coup de pouce » hors chaudière gaz/fioul");
});

test("revenu inconnu : fourchette Violet → Bleu", () => {
  const r = C.evaluer({ ...base, profil: "inconnu" }, AIDES);
  assert.equal(r.totalMin, 3000);
  assert.equal(r.totalMax, 5000);
  const fioul = C.evaluer({ ...base, chauffage: "fioul", profil: "inconnu" }, AIDES);
  assert.equal(fioul.totalMin, 3400);
  assert.equal(fioul.totalMax, 6200);
});

test("outre-mer et zone restreinte", () => {
  assert.equal(C.evaluer({ ...base, codePostal: "97400" }, AIDES).raison, "outremer");
  const zone = { zone: { restreinte: true, departements: ["91"] } };
  assert.equal(C.evaluer({ ...base, codePostal: "69003" }, AIDES, zone).raison, "hors-zone");
  assert.equal(C.evaluer({ ...base, codePostal: "91230" }, AIDES, zone).issue, "estimation");
  assert.equal(C.evaluer({ ...base, codePostal: "69003" }, AIDES, SITE).issue, "estimation", "zone non restreinte par défaut");
});

test("économies : fourchette plausible et bornée", () => {
  const gaz = C.economies("gaz", 2000, ENERGIE);
  const fioul = C.economies("fioul", 2000, ENERGIE);
  assert.ok(gaz.min > 0 && gaz.min < gaz.max && gaz.max < 2000);
  assert.ok(fioul.min > gaz.min, "le fioul coûte plus cher le kWh utile : économie plus forte");
  assert.ok(gaz.pourcentMin >= 40 && gaz.pourcentMax <= 75);
  assert.equal(C.economies("gaz", 100, ENERGIE), null);
  assert.equal(C.economies("electrique", 2000, ENERGIE), null);
});

test("téléphone et email", () => {
  assert.equal(C.normaliserTelephone("0612345678"), "06 12 34 56 78");
  assert.equal(C.normaliserTelephone("+33 6 12 34 56 78"), "06 12 34 56 78");
  assert.equal(C.normaliserTelephone("0033612345678"), "06 12 34 56 78");
  assert.equal(C.normaliserTelephone("06.12.34.56.78"), "06 12 34 56 78");
  assert.equal(C.normaliserTelephone("0012345678"), null);
  assert.equal(C.normaliserTelephone("061234567"), null);
  assert.ok(C.emailValide("marie.dupont@orange.fr"));
  assert.ok(!C.emailValide("marie@orange"));
});

const { PRIX } = charger("contenu/prix.js");

test("prix moyen ADEME : hors taxes, TVA et total", () => {
  const m = C.prixMoyen(PRIX);
  assert.equal(m.materielHT + m.poseHT, 16960);
  assert.equal(m.tva, 933);
  assert.equal(m.ttc, 17893);
});

test("reste à payer avant CEE, par profil", () => {
  const lignes = C.resteACharge(17900, AIDES);
  assert.deepEqual(Array.from(lignes, (l) => l.mpr), [5000, 4000, 3000, 0]);
  assert.deepEqual(Array.from(lignes, (l) => l.reste), [12900, 13900, 14900, 17900]);
});

test("reste à payer : l'écrêtement limite l'aide sur une petite dépense", () => {
  const lignes = C.resteACharge(5000, AIDES);
  assert.deepEqual(Array.from(lignes, (l) => l.mpr), [4500, 3750, 3000, 0]);
});

test("questions fréquentes : index.html est à jour avec contenu/faq.js (sinon : node design/tools/faq.mjs)", async () => {
  const { pageAJour } = await import("../design/tools/faq.mjs");
  const page = readFileSync(new URL("index.html", racine), "utf8").replace(/\r\n/g, "\n");
  assert.equal(pageAJour(page), page);
  assert.ok(!/\{\w+\}/.test(page.slice(page.indexOf("<!-- faq:debut -->"), page.indexOf("<!-- faq:fin -->"))), "un montant n'a pas été remplacé");
});
