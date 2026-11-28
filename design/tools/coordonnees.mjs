// Change l'email, le domaine ou le téléphone partout où ils apparaissent, en une commande.
//
//   node design/tools/coordonnees.mjs --email nouvel@email.fr
//   node design/tools/coordonnees.mjs --domaine https://mon-domaine.fr
//   node design/tools/coordonnees.mjs --telephone "06 12 34 56 78"
//   (options combinables ; ajouter --essai pour voir les changements sans écrire)
//
// Les valeurs actuelles sont lues dans contenu/site.js. Fichiers mis à jour : voir FICHIERS ci-dessous.
// Après un changement d'email ou de téléphone : recoller backend/apps-script.gs dans Apps Script et redéployer
// (backend/INSTALLATION.md, étape 4 « Nouvelle version »).
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const racine = new URL("../../", import.meta.url);
const FICHIERS = [
  "contenu/site.js",
  "backend/apps-script.gs",
  "backend/INSTALLATION.md",
  "index.html",
  "prix.html",
  "contact.html",
  "mentions-legales.html",
  "confidentialite.html",
  "robots.txt",
  "sitemap.xml",
  "README.md",
];

const args = process.argv.slice(2);
const option = (nom) => { const i = args.indexOf("--" + nom); return i === -1 ? null : args[i + 1]; };
const essai = args.includes("--essai");

const contexte = { window: {} };
vm.runInNewContext(readFileSync(new URL("contenu/site.js", racine), "utf8"), contexte);
const SITE = contexte.window.SITE;

const remplacements = [];
const email = option("email");
if (email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error("Email invalide : " + email);
  remplacements.push([SITE.email, email]);
}
const domaine = option("domaine");
if (domaine) {
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(domaine)) throw new Error("Domaine attendu sous la forme https://exemple.fr (sans / final)");
  remplacements.push([SITE.domaine, domaine]);
  remplacements.push([SITE.domaine.replace(/^https?:\/\//, ""), domaine.replace(/^https?:\/\//, "")]);
}
const telephone = option("telephone");
if (telephone) {
  const chiffres = telephone.replace(/\D/g, "").replace(/^33/, "0");
  if (!/^0[1-9]\d{8}$/.test(chiffres)) throw new Error("Téléphone français attendu : " + telephone);
  const affiche = chiffres.replace(/(\d{2})(?=\d)/g, "$1 ");
  const international = "+33" + chiffres.slice(1);
  remplacements.push([SITE.telephone.affiche, affiche]);
  remplacements.push([SITE.telephone.international, international]);
}
if (!remplacements.length) {
  console.log("Rien à faire. Exemple : node design/tools/coordonnees.mjs --email nouvel@email.fr");
  process.exit(0);
}

for (const fichier of FICHIERS) {
  const url = new URL(fichier, racine);
  let texte;
  try { texte = readFileSync(url, "utf8"); } catch { continue; }
  let nouveau = texte, total = 0;
  for (const [ancien, neuf] of remplacements) {
    const n = nouveau.split(ancien).length - 1;
    if (n) { nouveau = nouveau.split(ancien).join(neuf); total += n; }
  }
  if (total) {
    console.log(`${essai ? "[essai] " : ""}${fichier} : ${total} remplacement(s)`);
    if (!essai) writeFileSync(url, nouveau);
  }
}
if (!essai && (email || telephone)) console.log("→ Recoller backend/apps-script.gs dans Apps Script puis redéployer une nouvelle version.");
