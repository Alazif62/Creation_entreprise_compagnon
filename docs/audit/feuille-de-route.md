# Feuille de route — Entrepreneurship Lab BTP

Établie à l'issue du lot 0 (14/12/2026). Chaque lot suit la méthode du cahier des charges : audit → choix techniques → développement → tests → non-régression → documentation → commit → pull request.
Aucune refonte n'est engagée avant validation de cette feuille de route et des décisions du § 13 du rapport d'audit.

## Principes d'architecture retenus

| Sujet | Choix | Raison |
|---|---|---|
| Hébergement | GitHub + Netlify gratuit, site statique, adresse conservée | Contraintes du cahier des charges, aucun coût |
| Code | Modules JavaScript natifs (`<script type="module">`), sans framework ni étape de build | Maintenable par un enseignant, aucune chaîne d'outils à installer pour publier |
| Données | Un **projet = un document JSON versionné** ; plusieurs projets par navigateur ; stockage `localStorage` (index des projets) avec migrations testées | Sauvegarde/restauration fiables, compatibilité entre promotions |
| Moteur financier | Module de **fonctions pures** (`js/finance/`), sans DOM, testé unitairement avec `node:test` (inclus dans Node, gratuit) | Formules documentées, cohérence comptable vérifiée par des tests |
| Interface | Un seul gabarit de page, une seule feuille de style, un seul menu | Supprime les deux générations V1/V4 |
| PDF | Impression du navigateur (CSS `@page`) | Aucun service tiers |
| PowerPoint | Bibliothèque libre **PptxGenJS** (licence MIT) copiée dans le dépôt, génération dans le navigateur | Export `.pptx` modifiable sans serveur |
| Graphiques | SVG généré par le code (pas de bibliothèque de graphiques) | Léger, imprimable, accessible |
| Polices | Hébergées dans le dépôt | Protection des données, fonctionnement hors ligne |
| Collaboration simultanée / espace enseignant | Hors périmètre ; étude séparée si un besoin de serveur est confirmé | Cahier des charges § 14 |

## Étape préalable — Lot 0 bis : bascule sécurisée de la production

*Prérequis : décisions 1, 2 et 5 du rapport d'audit.*

1. Récupérer l'archive du déploiement V2.17 et l'importer sur une branche `archive/v2.17` (référence, jamais publiée).
2. Inventorier son format de sauvegarde ; écrire le convertisseur V2.17 → format courant, avec fichiers d'exemple anonymisés et tests.
3. Relier Netlify au dépôt : `main` = production, `develop` = développement, aperçus de pull request ; désactiver GitHub Pages.
4. Corrections sans risque de la V4 : contenus C1 à C4 (témoignages, SPI, RNE, qualification), débordements mobiles, copie de sécurité automatique avant import (S1), conservation d'une sauvegarde illisible (S3).
5. Publier la V4 corrigée **seulement** quand les fonctions V2.17 jugées indispensables sont reprises ou que l'enseignant accepte leur retrait temporaire.

## Lots fonctionnels

| Lot | Contenu principal | Dépend de | Points d'attention |
|---|---|---|---|
| **1 — Espace projet** | Tableau de bord ; plusieurs projets par ordinateur ; création/reprise × individuel/collectif ; membres et contributions individuelles ; journal de bord daté ; bibliothèque des preuves (référence, date, mission, auteur) ; alertes sur éléments manquants ; sauvegarde automatique + rappel d'export ; import/export et fusion de contributions ; unification graphique et suppression des pages orphelines | 0 bis | Format de données v3 et migrations ; accessibilité ; effacement du projet sur ordinateur partagé |
| **2 — Outils entrepreneuriaux** | PESTEL, SWOT + TOWS, 5 forces de Porter, BMC graphique imprimable, étude de marché et concurrence, comparateur de positionnements, matrice multicritères, répartition des responsabilités entre associés, matrice des risques, plan à 100 jours | 1 | Chaque outil se termine par « interprétation » et « décision argumentée » enregistrées comme preuves ; reprise du BMC V1–V3 de la V2.17 |
| **3 — Laboratoire financier BTP** | Capacité productive, coût horaire, déboursé sec, frais généraux, prix de vente, marges, seuil, investissements et amortissements, compte de résultat 3 ans, plan de financement, BFR, trésorerie mensuelle, emprunts et échéanciers, sensibilité, 3 scénarios | 1 | Une seule source d'hypothèses partagée par tous les outils ; tests d'équilibre (bilan, trésorerie fin N = début N+1, total emplois = ressources) ; documentation des formules |
| **4 — Reprise d'entreprise** | Diagnostic de la cible, 3 exercices, clientèle et carnet de commandes, diagnostic humain/matériel/technique, EBE retraité, plusieurs méthodes de valorisation, valeur d'entreprise vs valeur des titres, risques et passifs, financement, capacité de remboursement, 100 jours, décision reprendre/négocier/renoncer | 3 | Toujours afficher des fourchettes et hypothèses, jamais un « prix » |
| **5 — Serious game** | Moteur d'événements (11 événements du cahier des charges) appliqués au modèle financier ; décision de l'étudiant ; conséquences chiffrées ; **graine aléatoire** pour rejouer une partie à l'identique et comparer les résultats | 3 (et 4 pour « passif découvert ») | Événements décrits en données (JSON), pas en code ; journal des décisions versé dans les preuves |
| **6 — Études de cas** | Atelier Éco-Bois (création, menuiserie) et Rénovation Artois (reprise, couverture-isolation) : données cohérentes, devis, documents techniques, comptes, témoignages fictifs étiquetés, événements ; corrigés séparés | 3, 4, 5 | Corrigés hors du site public (dépôt privé ou fichiers remis par l'enseignant), sinon les étudiants y ont accès |
| **7 — Centre de ressources** | Méthodologie CCI ; FFB, CAPEB, INSEE, CERC, Banque de France, SDES, Bpifrance Création, CCI, France Rénov', ADEME, OPPBTP, Service Public, Légifrance, L'Usine Nouvelle, Le Moniteur ; classement par mission, secteur, problématique ; utilité pédagogique ; fiche « dater, analyser, interpréter » | 1 | Liens uniquement, pas de documents protégés ; contrôle hebdomadaire des liens déjà en place |
| **8 — Productions finales** | Business plan création ou reprise ; dossier A4/PDF avec tableaux et graphiques ; portfolio de preuves avec sélection ; support de soutenance interactif ; export PowerPoint modifiable ; notes orateur ; annexes techniques et financières ; bibliographie automatique des sources | 2, 3, 4, 7 | Synthèses modifiables par l'étudiant ; mise en page testée à l'impression |
| **9 — Évaluation USBT93** | Grille 2027 (20/20/20, moyenne, 40 min, réactivité 8/20) ; autoévaluation ; questions d'entraînement par configuration ; suivi des preuves associées à chaque critère ; chronomètre de soutenance (repris de la V2.17) | 1, 8 | Mention permanente « autoévaluation, pas une note officielle » |

## Ordre conseillé et jalons

1. **Lot 0 bis** — avant toute communication aux étudiants de la promotion 2027.
2. **Lot 1** puis **lot 3** : ce sont les fondations (données et moteur financier) dont dépendent tous les autres.
3. **Lots 2 et 7** peuvent avancer en parallèle du lot 3.
4. **Lot 4**, puis **lot 5**, puis **lot 6** (les cas exploitent tous les moteurs).
5. **Lots 8 et 9** en dernier, car ils assemblent le travail produit par les autres.

## Risques du projet

| Risque | Parade |
|---|---|
| Perte de travaux d'étudiants lors d'une mise à jour | Migrations testées, copie de sécurité automatique, déploiement après aperçu Netlify |
| Site trop « formulaire administratif » | Chaque outil = situation + investigation + décision + preuve ; revue pédagogique à chaque PR |
| Complexité du moteur financier | Fonctions pures, tests de cohérence comptable, cas de référence chiffrés à la main |
| Données réglementaires périmées | Chaque donnée chiffrée porte sa source et sa date ; contrôle annuel avant la rentrée |
| Ordinateurs partagés | Bouton d'effacement, rappel d'export, aucune donnée hors du navigateur |

## Avancement

| Date | Lot | Contenu |
|---|---|---|
| 14/12/2026 | 0 | Audit, 72 tests, intégration continue, AGENTS.md (PR #1) |
| 14/12/2026 | 0 bis (partiel) | Contenus C1 à C4 corrigés (récits fictifs étiquetés, SPI, RNE, qualification), statistique « 30+ ressources » retirée, débordements mobiles corrigés, menus V1 unifiés avec lien « Missions », téléchargement automatique du travail en cours avant un import (S1), conservation d'une sauvegarde illisible (S3), noms de fichiers d'export datés (S7) ; 78 tests |
| 14/12/2026 | Améliorations (lots 1, 2, 3, 5, 8, 9 — premières versions) | Espace projet multi-projets (journal, contributions, preuves liées aux critères, alertes) ; bandeau de sauvegarde et effacement ; 9 outils d'analyse avec décision et transfert ; laboratoire financier 3 ans (moteur testé unitairement) ; serious game reproductible (11 événements) ; graphiques et BMC dans le dossier, sélection des preuves, numéros de page ; export PowerPoint modifiable ; chronomètre et tirage de questions ; polices locales ; ménage des pages orphelines ; 96 tests navigateur + 14 tests unitaires |

### Reste à faire
- **Lot 0 bis** : comparer avec la V2.17 (archive Netlify) et migrer ses sauvegardes ; relier Netlify au dépôt.
- **Lot 4** : parcours de reprise complet (3 exercices, retraitements détaillés, plusieurs méthodes de valorisation, capacité de remboursement d'une holding).
- **Lot 6** : dossiers complets des deux cas (devis, documents techniques, comptes) et corrigés séparés hors du site public.
- **Lot 7** : centre de ressources classé par mission (ADEME, OPPBTP, Légifrance, Le Moniteur à ajouter).
- Relecture pédagogique des montants fictifs du serious game et des hypothèses par défaut.
