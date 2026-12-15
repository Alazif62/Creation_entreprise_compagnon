# Rapport d'audit — Lot 0

**Projet** : Entrepreneurship Lab BTP — UE USBT93, CNAM × Compagnons du Tour de France, session 2027
**Base auditée** : archive `Creation_entreprise_compagnon_V4_2027.zip` (49 fichiers, 492 Ko), importée telle quelle dans le commit « Import de la V4 telle que fournie »
**Production comparée** : `https://entrepreneuriatcompagnons.netlify.app/` (déploiement manuel du 15/10/2026)
**Date** : 14 décembre 2026

---

## 1. Synthèse

La V4 est une base saine pour le cœur pédagogique (missions → dossier → oral), mais elle est entourée de pages héritées de la V1 et elle **n'est pas la version actuellement en ligne**.

**Ce qui fonctionne et est désormais couvert par 72 tests automatisés** : les six missions en création et en reprise, le transfert des preuves et des calculs vers le dossier, la sauvegarde locale partagée, l'export et l'import JSON (avec refus des fichiers invalides sans perte), l'impression A4 du dossier, les dix diapositives avec notes orateur non imprimées, les trois calculateurs (valeurs vérifiées à la main) et l'autoévaluation conforme à la grille 2027.

**Points bloquants avant toute mise en production :**

1. **La production affiche la V2.17bb, pas la V4.** Ce sont deux applications différentes : la V2.17 contient des fonctions absentes de la V4 (pré-création, BMC imprimable, mode enseignant, chronomètre et tirage de questions du jury, livrables Word/PowerPoint, six tableaux financiers…). Publier la V4 en l'état ferait disparaître ces fonctions.
2. **Compatibilité des sauvegardes V2.17 inconnue.** Le code source de la V2.17 n'est ni dans le dépôt ni dans l'archive. Si des étudiants ont des fichiers JSON V2.17, la V4 les refusera probablement (elle n'accepte que `version: 2` de son propre format).
3. **La production évalue avec une grille périmée.** La V2.17 en ligne présente une évaluation « projet /14 et posture /6 » ; la grille 2027 est 20/20/20 avec moyenne. La V4 est conforme sur ce point.
4. **Témoignages fictifs présentés comme réels** (`temoignages.html` : trois « Compagnons devenus entrepreneurs grâce au portail », avec noms, villes, chiffres d'affaires). À retirer ou étiqueter clairement comme fictifs avant publication.

## 2. Méthode

| Vérification | Outil | Résultat |
|---|---|---|
| Lecture intégrale du code (HTML, JS, CSS, données) | revue manuelle | § 4 à § 11 |
| Liens internes (262 `href`/`src`) | `tests/tools/check-links.mjs` | 0 lien cassé |
| Ancres générées par JavaScript | Playwright | 13/13 présentes |
| Liens externes (27 sources) | contrôle manuel ponctuel | 10 vérifiés accessibles, 1 non vérifiable (§ 6) |
| Erreurs JavaScript, 26 pages × 2 tailles d'écran | Playwright (Chrome) | 0 erreur |
| Parcours fonctionnels, sauvegarde, import/export, impression, calculs | Playwright, 72 tests | tous verts (4 défauts connus marqués `test.fail`) |
| Contenus réglementaires sensibles | sources officielles | 2 erreurs (§ 10) |

Limite : la V2.17 en production n'a pu être examinée qu'à travers son contenu visible (le code source n'est pas accessible depuis l'environnement d'audit).

## 3. Situation du dépôt et de la production

| Élément | Constat | Conséquence |
|---|---|---|
| Dépôt GitHub | Créé le 14/12/2026 ; un seul commit (`.nojekyll`, message « GitHub Pages ») | Aucun historique des versions antérieures |
| Netlify | Site `entrepreneuriatcompagnons`, déploiement **par glisser-déposer**, non relié à GitHub | Pas d'aperçu par pull request, pas de retour arrière via Git |
| Version en ligne | Titre « V2.17bb correctif navigation missions », pied de page « V2.17b » | Différente de la V4 |
| En-têtes HTTP | La production applique 1 règle d'en-têtes (`_headers`) ; la V4 n'en avait pas | Ajout d'en-têtes de base dans `netlify.toml` (lot 0) |
| GitHub Pages | Le premier commit évoque GitHub Pages | À désactiver ou confirmer : deux hébergements publics du même site seraient source de confusion |

### Fonctions visibles en production (V2.17) absentes de la V4

Pré-création (bilan personnel, radar d'opportunités, brainstorming, scoring des pistes) ; diagnostic de maturité en 20 affirmations ; parcours multi-profils et semestriel ; mode animation de cours (chronomètre, projection, tirage aléatoire de questions du jury) ; Business Model Canvas V1 à V3 imprimable ; « hypothèses et preuves » ; mode enseignant ; jalons 1 à 8 avec cas fil rouge « ConfortRénov Artois » ; livrables téléchargeables (`assets/livrables/` : guide d'étude de marché, trame de dossier, modèle de soutenance `.pptx`, guide de l'oral, checklist, pack `.zip`) ; six tableaux financiers (`assets/finance/`) ; logo ; export Word.

**Décision nécessaire** (§ 13) : lesquelles reprendre dans la nouvelle version.

## 4. Architecture de la V4

- **26 pages HTML** sans build ni framework ; 4 scripts ; 2 feuilles de style communes + CSS en ligne dans les pages V1.
- **Deux générations cohabitent** :
  - *V1 « portail »* : `index.html`, `diagnostic`, `parcours`, `ressources`, `temoignages`, `pages/phase1-6`, `progression`, `quiz-phase1`, `calculateur-seuil-rentabilite`. CSS dupliqué dans chaque page, menu propre.
  - *V3/V4 « atelier »* : `missions`, `atelier-projet`, `soutenance`, `evaluation`, `methode-cci`, `veille-btp`, avec `projet.css`, `projet-data.js`, `projet-app.js`, `missions.js`.
  - Navigation incohérente : six menus différents ; dans `index.html`, deux liens (« Veille BTP », « Évaluation ») sont placés hors de la liste du menu.
- **Redondances** :
  - `phase1.html` à `phase6.html` à la racine sont des copies de `pages/phase1-6.html` (seuls les chemins relatifs diffèrent) et ne sont liées par aucune autre page.
  - `progression.html`, `quiz-phase1.html`, `calculateur-seuil-rentabilite.html` : aucun lien entrant (orphelines).
  - `progression-widget.js` : chargé par aucune page (code mort).
  - Deux calculateurs de seuil de rentabilité (V1 orphelin et laboratoire V4).
  - Neuf fichiers `.md` de versions successives à la racine, **publiés sur Internet** (dont `GUIDE_INSTALLATION.md` proposé en téléchargement aux étudiants).
- **Couplage** : les formules financières sont écrites dans le même fichier que l'interface (`missions.js`, code minifié sur quelques lignes), ce qui empêche les tests unitaires et la réutilisation par d'autres outils (lot 3).

## 5. Fonctionnalités réellement opérationnelles

| Fonction | État | Preuve |
|---|---|---|
| Choix création / reprise, individuel / équipe | ✅ Fonctionne, partagé entre pages | `navigation.spec.js`, `impression.spec.js` |
| 6 missions (investiguer, expérimenter, preuves, question du jury, décision, contribution) | ✅ | `navigation.spec.js` |
| Transfert mission → dossier (refus si incomplet, confirmation avant remplacement) | ✅ | `sauvegarde.spec.js` |
| Laboratoire : capacité et rentabilité, financement et retard client, EBE retraité et valorisation | ✅ Valeurs exactes | `calculs.spec.js` |
| Transfert calcul → dossier avec avertissement « données fictives » | ✅ | `calculs.spec.js` |
| Dossier écrit en 6 chapitres + annexes, rubriques filtrées selon la configuration | ✅ | `impression.spec.js` |
| Impression A4 / PDF du dossier | ✅ (texte seul) | `impression.spec.js` |
| 10 diapositives, suggestions depuis le dossier, mode présentation clavier, impression paysage | ✅ | `impression.spec.js` |
| Notes orateur exclues de l'impression | ✅ | `impression.spec.js` |
| Autoévaluation USBT93 (20/20/20, moyenne, réactivité 8) | ✅ conforme | `evaluation.spec.js` |
| Catalogue CCI avec ouverture locale des fichiers | ✅ (aucun envoi réseau) | revue de code |
| Sauvegarde automatique locale | ✅ | `sauvegarde.spec.js` |
| Export / import JSON | ✅ avec réserves (§ 7) | `sauvegarde.spec.js` |
| Plusieurs projets sur un même ordinateur | ❌ Absent (une seule clé de stockage) | — |
| Journal de bord, bibliothèque de preuves, alertes | ⚠️ Partiel (rubriques texte libres) | — |
| Outils PESTEL, SWOT/TOWS, Porter, BMC graphique, matrices | ❌ Absents (BMC = zone de texte) | — |
| Prévisionnel 3 ans, plan de financement, BFR, trésorerie mensuelle, échéancier | ❌ Absents (renvoi vers un Excel) | — |
| Serious game | ❌ Absent | — |
| Export PowerPoint | ❌ Absent (annoncé comme tel dans `README_V4.md`) | — |
| Progression V1 (`progression.html`), quiz phase 1 | ⚠️ Fonctionnent mais inaccessibles (orphelins) et utilisent une autre clé (`portail_progression`) | — |

## 6. Liens

- **Internes** : 262 liens vérifiés, aucun cassé. Les 26 ancres signalées absentes par une analyse statique (`#phase1-6`, `#cci1-7`) sont créées par JavaScript et existent bien à l'exécution.
- **Externes** (27 adresses institutionnelles, hors polices) : FFB, CAPEB, CERC Hauts-de-France, Banque de France, Bpifrance Création (×3), CCI Business Builder (×2), Service Public Entreprendre vérifiés accessibles le 14/12/2026. `insee.fr/fr/statistiques/9148180` n'a pas pu être vérifié automatiquement (à contrôler à la main). Un contrôle hebdomadaire automatique est mis en place (`liens-externes.yml`).
- **Écarts avec le cahier des charges (lot 7)** : ADEME, OPPBTP, Légifrance et Le Moniteur ne sont pas référencés ; France Rénov' l'est via son simulateur d'aides seulement.
- `ressources.html` annonce « 30+ ressources téléchargeables » ; 5 fichiers sont proposés. Le `README.md` décrit 9 fichiers dont 6 n'existent pas.

## 7. Sauvegarde, restauration et préservation des données

**Points solides** : une seule clé (`compagnons.projet.v2`) partagée par les trois outils ; écriture protégée par `try/catch` ; une sauvegarde corrompue ne bloque pas le site ; import validé (structure, types) avec confirmation ; aucun usage d'`innerHTML` avec les saisies (pas d'injection de code).

**Risques :**

| # | Risque | Gravité | Recommandation |
|---|---|---|---|
| S1 | L'import **remplace** tout sans copie de sécurité préalable : un mauvais fichier efface le travail en cours (après confirmation) | Élevée | Export automatique de l'état courant avant tout import ; option « fusionner » |
| S2 | Compatibilité avec les fichiers V2.17 non vérifiée ; tout autre format est refusé | Élevée | Récupérer le code V2.17, écrire un convertisseur testé |
| S3 | Une sauvegarde corrompue est **silencieusement remplacée** par un projet vide à la première saisie | Moyenne | Conserver la valeur illisible sous une autre clé et prévenir l'étudiant |
| S4 | Un seul projet par navigateur ; en équipe, échange de fichiers JSON sans fusion | Moyenne | Lot 1 : plusieurs projets, identifiant de projet, export/fusion par membre |
| S5 | Pas de rappel d'export ; données perdues si le navigateur est nettoyé (ordinateurs partagés des centres de formation) | Moyenne | Date du dernier export affichée, rappel après N modifications |
| S6 | L'export n'est disponible que depuis le dossier et l'oral, pas depuis les missions | Faible | Barre de sauvegarde commune |
| S7 | Fichier exporté toujours nommé `projet-compagnons.json` (écrasements) | Faible | Nom incluant le projet et la date |

## 8. Impression du dossier et du support oral

- Dossier : couverture, sommaire, un chapitre par page, rubriques filtrées selon création/reprise et individuel/équipe, annexes. Vérifié en PDF A4 (8 pages pour un dossier vide).
- Diapositives : 10 pages A4 paysage, numérotées, notes orateur exclues.
- **Limites** : texte uniquement (aucun tableau, graphique, image ni BMC) alors que la grille note l'« illustration faite à bon escient » et la « valeur technique des documents produits » ; pas de numéros de page ni de logo ; « Nom du candidat » imprimé si le champ est vide ; aucune sélection des preuves à intégrer (exigence du lot 8).

## 9. Laboratoire financier — vérification des calculs

Valeurs recalculées à la main et figées dans `tests/e2e/calculs.spec.js` :

| Calculateur | Cas | Résultat contrôlé |
|---|---|---|
| A. Capacité et rentabilité | Création | Capacité 50 chantiers (1 800 h ÷ 36 h) ; CA 211 200 € ; marge sur coûts variables 2 500 € (52,08 %) ; solde 46 000 € ; seuil 26 chantiers ; scénario dégradé (−15 % volume, +10 % coûts) 37 chantiers, +19 990 € |
| B. Financement | Création | Mensualité 552 € sur 60 mois à 4 % pour 30 000 € ; annuité 6 630 € ; retard de 30 jours → trésorerie −5 600 € |
| C. Reprise | Rénovation Artois | EBE retraité 45 000 + 8 000 + 35 000 − 48 000 = 40 000 € ; valeur d'entreprise 120 000 à 200 000 € (×3 à ×5) ; titres = VE − dette 65 000 + trésorerie excédentaire 10 000 = 65 000 à 145 000 € ; prix demandé 170 000 € au-dessus |

Les formules sont justes et les garde-fous pédagogiques présents (distinction valeur d'entreprise / valeur des titres, refus du multiple si EBE négatif, mention « non un prix de marché »). Limites : « solde d'exploitation » sans impôts ni dotations ; financement sans TVA, BFR fournisseurs ni différé ; pas de budget mensuel ; formules non documentées hors interface ; pas de circulation des hypothèses vers d'autres outils (le cas reprise du calculateur A suppose 100 chantiers sans que le lien avec le CA de l'énoncé soit expliqué).

## 10. Contenus

| # | Constat | Fichier | Action |
|---|---|---|---|
| C1 | **Témoignages fictifs présentés comme réels** (noms, villes, CA, « grâce au portail ») | `temoignages.html` | Retirer, ou remplacer par des cas étiquetés « fictifs » |
| C2 | Le stage de préparation à l'installation est indiqué comme « obligatoire (4-5 jours) » / « facultatif depuis 2024, vérifier » : il est facultatif depuis la loi PACTE de 2019 | `ressources/GLOSSAIRE_Entrepreneurial.json`, `pages/phase4.html` | Corriger |
| C3 | « Inscription au RM » : le Répertoire des métiers a été remplacé par le Registre national des entreprises au 1er janvier 2023 | `pages/phase4.html`, glossaire | Corriger |
| C4 | Qualification bâtiment « CAP + 3 ans d'expérience » : la condition est un diplôme **ou** trois ans d'expérience | `pages/phase4.html` | Corriger |
| C5 | Montants et taux non sourcés ni datés (charges sociales 45 %, fourchettes d'assurances, coûts mensuels) | `pages/phase2-5.html` | Dater et sourcer (lot 7) |
| C6 | Pied de page « Version 1.0 • Janvier 2026 » sur les cours | `pages/phase*.html` | Harmoniser la version |
| C7 | Adresse électronique personnelle de l'enseignant sur toutes les pages et en bouton flottant « chatbot » | plusieurs | Confirmer le souhait ; renommer le bouton « Contacter l'enseignant » |
| C8 | Le cas « ConfortRénov Artois » (production) et « Rénovation Artois » (V4) coexistent | — | Choisir un seul cas reprise (lot 6) |

## 11. Accessibilité, affichage mobile, performance

- Aucune erreur JavaScript sur les 26 pages, ordinateur et smartphone.
- **Débordements horizontaux à 360 px** : `pages/phase3.html` (+176 px), `pages/phase4.html` (+141 px), `pages/phase5.html` (+5 px), `evaluation.html` (+2 px). Documentés par des tests `test.fail`.
- `calculateur-seuil-rentabilite.html` : 9 champs sans étiquette associée ; `progression.html` : pas de titre `h1`.
- Pages V4 : étiquettes présentes, statut `aria-live`, focus visible. À compléter : lien d'évitement, contraste à mesurer, navigation au clavier des menus V1 (menu mobile désactivé par une règle CSS ajoutée).
- Polices Google Fonts chargées depuis un serveur tiers (adresse IP des visiteurs transmise à Google) : à héberger localement (protection des données, fonctionnement hors ligne).
- Animation de fond permanente sur l'accueil, sans prise en compte de `prefers-reduced-motion`.

## 12. Sécurité et protection des données

- ✅ Aucun secret, aucune clé d'API, aucun appel réseau depuis le code applicatif ; fichiers CCI jamais envoyés.
- ✅ Saisies insérées par `textContent` (pas d'injection).
- ⚠️ Données personnelles possibles dans le stockage local d'ordinateurs partagés : prévoir un bouton « Effacer ce projet de cet ordinateur » et un rappel.
- ⚠️ Fichiers de documentation interne publiés (`*.md`).
- Ajouté au lot 0 : en-têtes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`. Une politique CSP stricte demandera d'extraire les styles et scripts en ligne des pages V1.

## 13. Décisions attendues de l'enseignant

1. **Version de référence** : fournir l'archive du déploiement V2.17 (Netlify → Deploys → déploiement du 15 octobre → *Download*) pour comparer et récupérer les fonctions et les livrables à conserver.
2. **Fonctions V2.17 à reprendre** dans la nouvelle version (liste § 3).
3. **Témoignages** : suppression ou remplacement par des récits étiquetés fictifs.
4. **Pages V1 orphelines** (progression, quiz, calculateur, doublons `phase*.html`) : suppression confirmée ?
5. **Relier Netlify au dépôt** (branche `main` = production, branche `develop` = développement, aperçus de pull request) et désactiver GitHub Pages si actif.
6. **Durée de l'exposé et des échanges** (la V4 propose 20 + 20 min « à valider ») et modalités en équipe.

## 14. Livré par le lot 0

| Livrable | Emplacement |
|---|---|
| Import de la V4 sans modification (base de référence) | commit dédié |
| Tests automatisés (72 tests + vérificateur de liens), sans accès Internet | `tests/` |
| Intégration continue GitHub Actions (gratuite) | `.github/workflows/tests.yml`, `liens-externes.yml` |
| En-têtes de sécurité Netlify | `netlify.toml` |
| Documentation d'architecture et règles de travail | `AGENTS.md` |
| Rapport d'audit et feuille de route | `docs/audit/` |

Le code applicatif de la V4 **n'a pas été modifié** : les corrections sont planifiées dans la feuille de route afin d'être validées une à une.
