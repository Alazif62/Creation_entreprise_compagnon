# AGENTS.md — Entrepreneurship Lab BTP (USBT93)

Guide destiné aux développeurs et aux agents de code qui interviennent sur ce dépôt.
À lire avant toute modification. Mis à jour à chaque lot.

## 1. Le projet en bref

- Site pédagogique de l'UE **USBT93 – Entrepreneuriat**, Licence Bâtiment et Construction, CNAM × Compagnons du Tour de France, session 2027.
- Site **100 % statique** (HTML, CSS, JavaScript sans framework ni build), hébergé sur Netlify à l'adresse `https://entrepreneuriatcompagnons.netlify.app/`.
- Aucune base de données, aucun compte, aucun serveur : les travaux des étudiants sont enregistrés **dans leur navigateur** (`localStorage`) et sauvegardés par **export/import JSON**.
- Cahier des charges : six missions, création ou reprise, individuel ou collectif, laboratoire financier, serious game, études de cas, productions finales, évaluation USBT93 (voir `docs/audit/feuille-de-route.md`).

## 2. Règles non négociables

1. **Ne jamais casser une sauvegarde existante.** Toute évolution du format de données passe par une migration testée (voir § 5). Les fichiers JSON des promotions précédentes doivent rester importables.
2. **Rien de non testé sur `main`.** `main` = production. On travaille sur une branche, on ouvre une pull request, les tests GitHub Actions doivent être verts, puis validation humaine.
3. **Aucun secret, aucune donnée d'étudiant, aucun document protégé sans autorisation dans le dépôt.** Les supports CCI de `ressources/cci/` sont diffusés avec l'autorisation de la CCI Artois (déclarée par l'enseignant le 15/12/2026), sans modification ; l'exemple de dossier d'un étudiant n'est pas publié (remplacé par une trame vierge). Chaque support porte une description et, si besoin, une mention « À actualiser » (`window.CCI` dans `projet-data.js`).
4. **Pas de service payant ni d'abonnement obligatoire.** Pas de dépendance d'exécution côté site ; les outils (Playwright) restent dans `tests/`.
5. **Ne jamais présenter une simulation comme une donnée réelle** : les cas sont fictifs, les valorisations sont des fourchettes indicatives, l'autoévaluation n'est pas une note officielle.
6. Langue de l'interface, des commentaires et de la documentation : **français**.

## 3. Arborescence

| Élément | Rôle |
|---|---|
| `index.html` | Accueil (style V1) : entrée vers l'espace projet et les modules |
| `projet.html` + `projet.js` | Espace projet : plusieurs projets, identification, membres, progression, alertes, journal de bord, contributions, bibliothèque des preuves |
| `missions.html` + `missions.js` + `missions.css` | Six missions, deux cas fictifs, trois calculateurs rapides, autoévaluation |
| `outils.html` + `outils.js` | PESTEL, cinq forces, SWOT/TOWS, concurrence et positionnement, BMC graphique, multicritères, associés, risques, plan à 100 jours |
| `finances.html` + `finances.js` | Laboratoire financier (interface) |
| `finance-model.js` | **Moteur financier en fonctions pures** (navigateur et Node) : capacité, coût horaire, prix de revient, compte de résultat 3 ans, seuil, plan de financement, BFR, trésorerie mensuelle, échéanciers, sensibilité, scénarios |
| `jeu.html` + `jeu.js` + `jeu-events.js` | Serious game : 11 événements, graine reproductible, conséquences calculées par `finance-model.js` |
| `atelier-projet.html` + `projet-app.js` + `projet-data.js` + `dossier-extras.js` | Dossier écrit imprimable ; `dossier-extras.js` insère BMC, graphiques et tableaux financiers |
| `soutenance.html` + `pptx-export.js` + `oral-tools.js` | Support oral, mode présentation, PDF, **export PowerPoint modifiable**, chronomètre, tirage de questions |
| `evaluation.html` | Grille USBT93 2027, questions d'entraînement, chronomètre et tirage |
| `methode-cci.html` + `ressources-en-ligne.js` + `ressources/cci/`, `veille-btp.html` | Supports CCI téléchargeables et liens officiels en accès libre, classés par étape CCI ; veille BTP |
| `mode-operatoire.html` | Mode opératoire étudiant (imprimable) : principe, première séance, séance type, missions, preuves, équipe, dossier, oral, évaluation, FAQ |
| `assets/logos/`, `favicon.ico` | Logos Cnam et Compagnons du Tour de France (fournis par l'enseignant), favicon et icône Apple dérivés de l'emblème |
| `lab-core.js` | Socle commun : lecture/écriture de la sauvegarde, bandeau d'export/effacement, gestion multi-projets |
| `charts.js` | Graphiques SVG sans bibliothèque (barres, courbe, nuage, radar, matrice des risques) |
| `lab.css`, `projet.css`, `missions.css` | Styles des pages V3/V4 et des modules |
| `fonts/` | Polices Cormorant Garamond et Work Sans hébergées localement (licence OFL) |
| `vendor/pptxgen.bundle.js` | PptxGenJS 4.0.1 (licence MIT, inclut JSZip) — seule bibliothèque tierce, utilisée uniquement par l'export PowerPoint |
| `diagnostic.html`, `parcours.html`, `ressources.html`, `temoignages.html`, `pages/phase1-6.html` | Pages de cours V1 (menu unifié) ; `temoignages.html` = récits explicitement fictifs |
| `ressources/`, `Previsionnel_Financier_3ans.xlsx` | Fichiers téléchargeables |
| `tests/` | Tests unitaires (`node:test`) et de bout en bout (Playwright), serveur local, vérificateur de liens |
| `docs/` | Audit, feuille de route, notes historiques des versions (`docs/historique/`) |

Les nouvelles pages sont générées avec la même structure (en-tête, menu, `lab-core.js` en premier script). Le menu principal est identique sur toutes les pages V3/V4 ; les pages V1 gardent leur barre de navigation propre avec les mêmes destinations.

## 4. Modèle de données

Une seule clé `localStorage` partagée par les missions, le dossier et l'oral :

```
compagnons.projet.v2 = {
  "version": 2,
  "fields": { "<identifiant>": "<texte>" , ... },   // uniquement des chaînes
  "slides": { "<index 0-9>": { "body": "...", "notes": "..." } }
}
```

Conventions d'identifiants dans `fields` :

| Préfixe / clé | Origine | Exemple |
|---|---|---|
| `nature` (`""` = création, `"reprise"`) | missions, dossier | `"reprise"` |
| `organisation` (`""` = individuel, `"groupe"`) | missions, dossier | `"groupe"` |
| `nom`, `titre`, `formation`, `date`, `annexes` | dossier | — |
| identifiants de rubriques (`profil`, `marche`, `bmc`…) | `projet-data.js` | `"profil"` |
| `mission_<creation|reprise>_<1-6>_<facts|decision|proof|author>` | missions | `mission_reprise_2_facts` |
| `preuve_mission_<creation|reprise>_<1-6>` | transfert mission → dossier | — |
| `calc_<variable>` | hypothèses du laboratoire | `calc_jobs` |
| `calcul_capacite`, `calcul_financement`, `calcul_reprise` | transfert calcul → dossier | — |
| `auto_<bloc 0-2>_<critère>` | autoévaluation | `auto_2_6` |

Clés ajoutées par les modules (toutes dans `fields`, sous forme de chaînes ; les structures sont des chaînes JSON) :

| Clé | Contenu |
|---|---|
| `_projet_id` | Identifiant interne du projet (multi-projets) |
| `membres` | JSON `[{nom, role}]` ; `nom` reste synchronisé (liste séparée par des virgules) |
| `journal_entries`, `preuves_lib` | JSON du journal de bord et de la bibliothèque des preuves |
| `tool_<id>` | État complet d'un outil (`pestel`, `porter`, `swot`, `positionnement`, `bmc`, `multicriteres`, `associes`, `risques`, `plan100`) |
| `outil_<id>` | Synthèse transférée au dossier (outils, `finances`, `jeu`) — rubriques du dossier déclarées dans `projet-data.js` |
| `_exclure_<id>` | `"1"` si l'étudiant exclut cette preuve ou synthèse du dossier imprimé |
| `fin_hyp`, `fin_interpretation`, `fin_decision` | Hypothèses du laboratoire financier (JSON, format de `FIN.defaults()`) et conclusions |
| `jeu_courant`, `jeu_parties`, `jeu_bilan` | Partie en cours, historique des parties terminées, enseignements |

Hors de la clé principale : `compagnons.projets` (projets inactifs `{id: {nom, data, maj}}`) et `compagnons.meta` (date du dernier export, travail non exporté). Ancienne clé V1 : `portail_progression` (page supprimée, clé ignorée). Le format des versions **V2.17** publiées sur Netlify n'a pas encore été audité.

Import JSON (`projet-app.js`) : refuse tout fichier dont `version !== 2`, filtre les valeurs non textuelles, demande confirmation, télécharge d'abord le travail en cours (`avant-import-<projet>-<date>.json`) et le garde sous `compagnons.projet.v2.avant-import`, puis **remplace** les saisies du navigateur.

Sauvegarde illisible au chargement : elle est copiée sous `compagnons.projet.v2.illisible-<horodatage>` avant d'être remplacée (lot 0 bis). Export : `projet-compagnons-<projet>-<date>.json`.

## 5. Faire évoluer le format de données

- Incrémenter `version` (3, 4…) et écrire une fonction de migration `vN → vN+1` pure et testée.
- L'import doit accepter toutes les versions antérieures connues et les migrer.
- Avant toute migration automatique au chargement, conserver une copie de l'ancienne valeur (`compagnons.projet.v2.backup-<date>`).
- Ajouter un test Playwright par version d'entrée (fichier JSON d'exemple dans `tests/fixtures/`).

## 6. Environnements

| Environnement | Où | Comment |
|---|---|---|
| Local | `http://localhost:4173/` | `cd tests && npm install && npm run serve` |
| Développement | Branche `develop` → déploiement de branche Netlify | À activer dans Netlify (Branches and deploy contexts) |
| Revue | Chaque pull request → aperçu de déploiement Netlify | Actif |
| Production | Branche `main` → `entrepreneuriatcompagnons.netlify.app` | Fusion après validation |

Netlify est relié au dépôt depuis le 15/12/2026 : **toute fusion sur `main` est publiée automatiquement**. Le dernier déploiement V2.17 (glisser-déposer du 15/10/2026) reste republiable depuis l'onglet Deploys.

## 7. Tests

```bash
cd tests
npm ci
npx playwright install chromium     # une seule fois
npm test                            # liens internes + tests unitaires + tests navigateur
# Avec un Chrome déjà installé :
CHROME_PATH=/usr/bin/google-chrome npm test
```

| Fichier | Ce qui est vérifié |
|---|---|
| `tools/check-links.mjs` | Tous les liens internes `href`/`src` pointent vers un fichier existant |
| `unit/finance.test.cjs` | Moteur financier : échéancier, IS, soldes intermédiaires, coût horaire, seuil (résultat nul au seuil), trésorerie, plan de financement, scénarios, absence de NaN |
| `unit/jeu.test.cjs` | Serious game : reproductibilité par graine, événements conditionnels, validité de toutes les options |
| `e2e/pages.spec.js` | Chaque page se charge sans erreur JavaScript, `lang="fr"`, titre présent |
| `e2e/navigation.spec.js` | Ancres générées par JS, liens des missions, bascule création/reprise |
| `e2e/sauvegarde.spec.js` | Persistance, clé partagée, transferts, export/import JSON, fichiers refusés sans perte, stockage corrompu, copie avant import |
| `e2e/calculs.spec.js` | Valeurs de référence des calculateurs des missions |
| `e2e/impression.spec.js` | Dossier A4, filtres création/reprise/équipe, diapositives, notes orateur non imprimées |
| `e2e/evaluation.spec.js` | Grille 20/20/20, réactivité 8/20, moyenne des trois notes, caractère indicatif |
| `e2e/contenus.spec.js` | Corrections réglementaires et récits fictifs (non-régression) |
| `e2e/modules.spec.js` | Bandeau de sauvegarde, effacement, absence de requêtes tierces, multi-projets, journal, preuves, outils, laboratoire financier, serious game, chronomètre, tirage, export PowerPoint |
| `e2e/identite.spec.js` | Logos et favicon sur toutes les pages, couverture du dossier, ressources en ligne par étape |
| `e2e/responsive.spec.js` | Absence de débordement horizontal à 360 px |

Règles : tout correctif ou toute fonctionnalité arrive avec son test ; un défaut connu non corrigé est documenté par `test.fail` avec la raison ; les tests n'appellent jamais Internet (requêtes externes bloquées).

GitHub Actions : `tests.yml` à chaque pull request et push sur `main`/`develop` ; `liens-externes.yml` chaque lundi (non bloquant).

## 8. Conventions de code

- JavaScript sans dépendance, encapsulé dans une IIFE en mode strict ; création du DOM par `textContent` (jamais `innerHTML` avec des saisies d'étudiant).
- Toute écriture dans `localStorage` passe par une fonction `save()` protégée par `try/catch`.
- Accessibilité : chaque champ a un `<label for>`, statut annoncé par `aria-live`, focus visible.
- Les calculs financiers doivent être extraits dans des fonctions pures (lot 3) pour être testés unitairement ; documenter chaque formule.

## 9. Méthode de travail (par lot)

1. Auditer l'existant. 2. Présenter les choix techniques. 3. Développer. 4. Lancer les tests. 5. Vérifier les régressions. 6. Mettre à jour ce fichier et `docs/`. 7. Commit identifiable (`Lot N : …`). 8. Pull request pour validation.
