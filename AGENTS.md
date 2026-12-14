# AGENTS.md — Entrepreneurship Lab BTP (USBT93)

Guide destiné aux développeurs et aux agents de code qui interviennent sur ce dépôt.
À lire avant toute modification. Mis à jour à chaque lot.

## 1. Le projet en bref

- Site pédagogique de l'UE **USBT93 – Entrepreneuriat**, Licence Bâtiment et Construction, CNAM × Compagnons du Devoir, session 2027.
- Site **100 % statique** (HTML, CSS, JavaScript sans framework ni build), hébergé sur Netlify à l'adresse `https://entrepreneuriatcompagnons.netlify.app/`.
- Aucune base de données, aucun compte, aucun serveur : les travaux des étudiants sont enregistrés **dans leur navigateur** (`localStorage`) et sauvegardés par **export/import JSON**.
- Cahier des charges : six missions, création ou reprise, individuel ou collectif, laboratoire financier, serious game, études de cas, productions finales, évaluation USBT93 (voir `docs/audit/feuille-de-route.md`).

## 2. Règles non négociables

1. **Ne jamais casser une sauvegarde existante.** Toute évolution du format de données passe par une migration testée (voir § 5). Les fichiers JSON des promotions précédentes doivent rester importables.
2. **Rien de non testé sur `main`.** `main` = production. On travaille sur une branche, on ouvre une pull request, les tests GitHub Actions doivent être verts, puis validation humaine.
3. **Aucun secret, aucune donnée d'étudiant, aucun document protégé dans le dépôt.** Les ressources CCI originales ne sont pas publiées : la page `methode-cci.html` les ouvre depuis le disque de l'étudiant, sans transfert.
4. **Pas de service payant ni d'abonnement obligatoire.** Pas de dépendance d'exécution côté site ; les outils (Playwright) restent dans `tests/`.
5. **Ne jamais présenter une simulation comme une donnée réelle** : les cas sont fictifs, les valorisations sont des fourchettes indicatives, l'autoévaluation n'est pas une note officielle.
6. Langue de l'interface, des commentaires et de la documentation : **français**.

## 3. Arborescence (état V4, lot 0)

| Élément | Rôle | Statut |
|---|---|---|
| `index.html` | Accueil ; renvoie vers les missions, le dossier et l'oral | Actif (mélange V1 et V4) |
| `missions.html` + `missions.js` + `missions.css` | Atelier : 6 missions, 2 cas fictifs, laboratoire financier (3 calculateurs), autoévaluation | **Cœur V4** |
| `atelier-projet.html` | Dossier écrit imprimable (A4), export/import JSON | **Cœur V3/V4** |
| `soutenance.html` | 10 diapositives, notes orateur, mode présentation, impression paysage | **Cœur V3/V4** |
| `evaluation.html` | Grille USBT93 2027 et questions d'entraînement au jury | Actif |
| `methode-cci.html` | Catalogue des ressources CCI (ouverture locale) | Actif |
| `veille-btp.html` | Liens de veille économique (FFB, CAPEB, Insee, CERC, Banque de France…) | Actif |
| `projet-data.js` | Données : 6 phases du dossier (`window.PROJET`), catalogue CCI (`window.CCI`) | Actif |
| `projet-app.js` | Logique commune dossier / oral / CCI (sauvegarde, impression, import/export) | Actif |
| `projet.css` | Styles V3/V4, y compris les règles d'impression | Actif |
| `pages/phase1.html` … `phase6.html` | Cours des six phases (V1) | Actif, liés depuis les missions |
| `phase1.html` … `phase6.html` (racine) | **Doublons** de `pages/` | Orphelins — à supprimer (lot 1) |
| `diagnostic.html`, `parcours.html`, `ressources.html`, `temoignages.html` | Pages V1 (menu unifié au lot 0 bis ; `temoignages.html` = récits explicitement fictifs) | À revoir au lot 1 |
| `progression.html`, `progression-widget.js`, `quiz-phase1.html`, `calculateur-seuil-rentabilite.html` | Pages V1 | Orphelines (aucun lien entrant) |
| `ressources/` | Fiches téléchargeables (docx, csv, json) | Actif |
| `Previsionnel_Financier_3ans.xlsx` | Modèle Excel lié depuis la mission 5 | Actif |
| `README*.md`, `GUIDE_*.md`, `*.md` racine | Notes des versions successives | Historique — à déplacer dans `docs/historique/` |
| `tests/` | Tests automatisés (Playwright), serveur local, vérificateur de liens | Outillage, non utilisé par le site |
| `docs/audit/` | Rapport d'audit et feuille de route | Documentation |
| `.github/workflows/` | Intégration continue (tests à chaque PR, liens externes chaque semaine) | Outillage |

Les deux familles de pages coexistent : **style V1** (CSS en ligne, menu « Accueil | Diagnostic | Parcours… ») et **style V3/V4** (`projet.css`, menu « Atelier de missions | Mon dossier | Mon oral… »). L'unification est prévue au lot 1.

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

Autres clés rencontrées : `portail_progression` (V1, `progression.html`). Le format des versions **V2.17** publiées sur Netlify jusqu'ici n'a pas encore été audité (sources non disponibles dans le dépôt) : à vérifier avant toute bascule de production.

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
| Développement | Branche `develop` → déploiement de branche Netlify | Une fois le dépôt relié à Netlify (voir rapport d'audit) |
| Revue | Chaque pull request → aperçu de déploiement Netlify | Idem |
| Production | Branche `main` → `entrepreneuriatcompagnons.netlify.app` | Fusion après validation |

Tant que Netlify n'est pas relié au dépôt, la production reste le déploiement manuel (glisser-déposer) du 15 octobre 2026 : **ne pas le remplacer avant d'avoir comparé les fonctionnalités V2.17 et V4**.

## 7. Tests

```bash
cd tests
npm ci
npx playwright install chromium     # une seule fois
npm test                            # liens internes + tests navigateur
# Avec un Chrome déjà installé :
CHROME_PATH=/usr/bin/google-chrome npm test
```

| Fichier | Ce qui est vérifié |
|---|---|
| `tools/check-links.mjs` | Tous les liens internes `href`/`src` pointent vers un fichier existant |
| `e2e/pages.spec.js` | Chaque page se charge sans erreur JavaScript, `lang="fr"`, titre présent |
| `e2e/navigation.spec.js` | Ancres générées par JS, liens des missions, bascule création/reprise |
| `e2e/sauvegarde.spec.js` | Persistance, clé partagée, transfert mission → dossier, export/import JSON, fichiers refusés sans perte, stockage corrompu |
| `e2e/calculs.spec.js` | Valeurs de référence des trois calculateurs (cas création et reprise), contrôles de saisie |
| `e2e/impression.spec.js` | Dossier A4 (couverture, chapitres, filtres création/reprise/équipe), diapositives, notes orateur non imprimées |
| `e2e/evaluation.spec.js` | Grille 20/20/20, réactivité 8/20, moyenne des trois notes, caractère indicatif |
| `e2e/responsive.spec.js` | Absence de débordement horizontal à 360 px (défauts connus marqués `test.fail`) |

Règles : tout correctif ou toute fonctionnalité arrive avec son test ; un défaut connu non corrigé est documenté par `test.fail` avec la raison ; les tests n'appellent jamais Internet (requêtes externes bloquées).

GitHub Actions : `tests.yml` à chaque pull request et push sur `main`/`develop` ; `liens-externes.yml` chaque lundi (non bloquant).

## 8. Conventions de code

- JavaScript sans dépendance, encapsulé dans une IIFE en mode strict ; création du DOM par `textContent` (jamais `innerHTML` avec des saisies d'étudiant).
- Toute écriture dans `localStorage` passe par une fonction `save()` protégée par `try/catch`.
- Accessibilité : chaque champ a un `<label for>`, statut annoncé par `aria-live`, focus visible.
- Les calculs financiers doivent être extraits dans des fonctions pures (lot 3) pour être testés unitairement ; documenter chaque formule.

## 9. Méthode de travail (par lot)

1. Auditer l'existant. 2. Présenter les choix techniques. 3. Développer. 4. Lancer les tests. 5. Vérifier les régressions. 6. Mettre à jour ce fichier et `docs/`. 7. Commit identifiable (`Lot N : …`). 8. Pull request pour validation.
