// Écrit les questions fréquentes de contenu/faq.js en dur dans index.html (texte + données schema.org),
// pour que les moteurs de recherche les lisent sans exécuter le site.
//
//   node design/tools/faq.mjs          à lancer après toute modification de faq.js, aides.js ou de la rémunération
//
// Les tests (node --test tests/simulateur.test.mjs) échouent tant que index.html n'est pas à jour.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const racine = new URL("../../", import.meta.url);
const exiger = createRequire(import.meta.url);
const C = exiger("../../assets/js/calcul.js");
const F = exiger("../../assets/js/faq-html.js");

const charger = (fichier) => {
  const contexte = { window: {} };
  vm.runInNewContext(readFileSync(new URL(fichier, racine), "utf8"), contexte);
  return contexte.window;
};

export function pageAJour(page) {
  const { AIDES } = charger("contenu/aides.js");
  const { SITE } = charger("contenu/site.js");
  const { FAQ } = charger("contenu/faq.js");
  const valeurs = F.jetons(AIDES, SITE, C);
  const poser = (texte, nom, contenu) => {
    const motif = new RegExp(`(<!-- ${nom}:debut -->)[\\s\\S]*?(<!-- ${nom}:fin -->)`);
    if (!motif.test(texte)) throw new Error(`index.html : repères « ${nom} » introuvables`);
    return texte.replace(motif, (_, debut, fin) => `${debut}\n${contenu}\n${fin}`);
  };
  let suite = poser(page, "faq", F.html(FAQ, valeurs));
  suite = poser(suite, "faq-donnees", `  <script type="application/ld+json">${F.donnees(FAQ, valeurs)}</script>`);
  return suite;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fichier = new URL("index.html", racine);
  const avant = readFileSync(fichier, "utf8");
  const apres = pageAJour(avant);
  if (apres === avant) console.log("index.html déjà à jour.");
  else { writeFileSync(fichier, apres); console.log("index.html : questions fréquentes mises à jour."); }
}
