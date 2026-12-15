/*
 * finance-model.js — moteur financier BTP (fonctions pures, sans DOM).
 * Utilisable dans le navigateur (window.FIN) et dans Node pour les tests (module.exports).
 *
 * Conventions : montants HT en euros ; année 1 = première année d'activité ; investissements et
 * financements apportés au mois 1. Les simplifications sont listées dans HYPOTHESES_SIMPLIFICATRICES
 * et affichées à l'étudiant : ce modèle est pédagogique, il ne remplace pas un expert-comptable.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.FIN = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const HYPOTHESES_SIMPLIFICATRICES = [
    'Montants hors TVA ; la TVA et son décalage de reversement ne sont pas modélisés.',
    'Amortissement linéaire, année pleine dès l’année 1 (pas de prorata temporis).',
    'Impôt sur les sociétés au taux réduit jusqu’au plafond saisi puis au taux normal ; aucun report déficitaire.',
    'Pas de stock : les achats d’un chantier sont consommés dans le mois.',
    'Les charges et produits exceptionnels (événements) sont décaissés en totalité le mois indiqué.',
    'Le BFR annuel est estimé par les délais moyens clients et fournisseurs sur une année de 360 jours.',
    'La trésorerie mensuelle de l’année 1 répartit le CA selon la saisonnalité et décale encaissements et paiements selon les délais.',
  ];

  /** Hypothèses par défaut : cas fictif « Atelier Éco-Bois » (création, menuiserie, 2 associés). */
  function defaults() {
    return {
      nom: 'Atelier Éco-Bois (cas fictif)',
      activite: { chantiers: [44, 52, 58], prixMoyen: 4800, coutVariable: 2300, heuresParChantier: 36 },
      capacite: { personnes: 2, heuresParPersonne: 1607, tauxProductif: 70 },
      personnel: { salairesBruts: 0, tauxChargesSalaries: 42, remunerationDirigeants: 36000, tauxChargesDirigeants: 45 },
      fraisGeneraux: [
        { libelle: 'Loyer atelier', montant: 9600 },
        { libelle: 'Assurances (RC pro, décennale)', montant: 4200 },
        { libelle: 'Véhicule : carburant, entretien', montant: 4800 },
        { libelle: 'Expert-comptable', montant: 2400 },
        { libelle: 'Téléphone, logiciels, communication', montant: 2400 },
        { libelle: 'Petit outillage, divers', montant: 1800 },
      ],
      inflationFG: 2,
      investissements: [
        { libelle: 'Véhicule utilitaire', montant: 24000, duree: 5 },
        { libelle: 'Machines et outillage', montant: 18000, duree: 5 },
      ],
      financement: {
        apport: 24000, subvention: 0, tresorerieDepart: 12000,
        emprunts: [{ libelle: 'Prêt bancaire', montant: 30000, taux: 4, dureeMois: 60 }],
      },
      bfr: { delaiClients: 30, delaiFournisseurs: 30 },
      saisonnalite: [0.6, 0.7, 1, 1.1, 1.2, 1.2, 1, 0.6, 1.2, 1.2, 1.1, 1.1],
      impot: { tauxReduit: 15, plafondReduit: 42500, tauxNormal: 25 },
    };
  }

  const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const sum = a => a.reduce((s, x) => s + x, 0);
  const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

  /** Échéancier d'un emprunt à mensualités constantes. */
  function echeancier(montant, tauxAnnuel, dureeMois) {
    montant = num(montant); const n = Math.max(0, Math.round(num(dureeMois))); const r = num(tauxAnnuel) / 1200;
    if (!montant || !n) return { mensualite: 0, lignes: [], parAnnee: [] };
    const mensualite = r ? montant * r / (1 - Math.pow(1 + r, -n)) : montant / n;
    let crd = montant; const lignes = [];
    for (let m = 1; m <= n; m++) {
      const interet = crd * r; let capital = mensualite - interet;
      if (m === n) capital = crd;
      crd -= capital;
      lignes.push({ mois: m, mensualite: capital + interet, interet, capital, restant: Math.max(0, crd) });
    }
    const parAnnee = [];
    for (let a = 0; a * 12 < n; a++) {
      const l = lignes.slice(a * 12, a * 12 + 12);
      parAnnee.push({ annee: a + 1, interets: sum(l.map(x => x.interet)), capital: sum(l.map(x => x.capital)), restant: l[l.length - 1].restant });
    }
    return { mensualite, lignes, parAnnee };
  }

  function impotSocietes(resultat, imp) {
    if (resultat <= 0) return 0;
    const plafond = num(imp.plafondReduit);
    return Math.min(resultat, plafond) * num(imp.tauxReduit) / 100 + Math.max(0, resultat - plafond) * num(imp.tauxNormal) / 100;
  }

  /** Calcule l'ensemble des états à partir des hypothèses h. */
  function calculer(h) {
    const A = h.activite, P = h.personnel, F = h.financement;
    const annees = [0, 1, 2];
    const prix = num(A.prixMoyen), cv = num(A.coutVariable), hpc = num(A.heuresParChantier);
    const chantiers = annees.map(i => num(A.chantiers?.[i]));

    // Capacité productive et coût horaire
    const heuresDisponibles = num(h.capacite.personnes) * num(h.capacite.heuresParPersonne) * num(h.capacite.tauxProductif) / 100;
    const fgBase = sum((h.fraisGeneraux || []).map(f => num(f.montant)));
    const fg = annees.map(i => fgBase * Math.pow(1 + num(h.inflationFG) / 100, i));
    const chargesPersonnel = num(P.salairesBruts) * (1 + num(P.tauxChargesSalaries) / 100) + num(P.remunerationDirigeants) * (1 + num(P.tauxChargesDirigeants) / 100);
    const invest = (h.investissements || []).map(x => ({ ...x, montant: num(x.montant), duree: Math.max(0, num(x.duree)) })); // durée 0 = non amortissable (terrain, titres)
    const totalInvest = sum(invest.map(x => x.montant));
    const dotations = annees.map(i => sum(invest.map(x => (x.duree > 0 && i < x.duree ? x.montant / x.duree : 0))));

    const emprunts = (F.emprunts || []).map(e => ({ ...e, montant: num(e.montant), ...echeancier(e.montant, e.taux, e.dureeMois) }));
    const totalEmprunts = sum(emprunts.map(e => e.montant));
    const interets = annees.map(i => sum(emprunts.map(e => e.parAnnee[i]?.interets || 0)));
    const remboursements = annees.map(i => sum(emprunts.map(e => e.parAnnee[i]?.capital || 0)));

    const coutHoraireMO = heuresDisponibles ? chargesPersonnel / heuresDisponibles : 0;
    const coutHoraireComplet = heuresDisponibles ? (chargesPersonnel + fg[0] + dotations[0] + interets[0]) / heuresDisponibles : 0;
    const deboursesSec = cv + hpc * coutHoraireMO;
    const fraisParChantier = hpc * (heuresDisponibles ? (fg[0] + dotations[0] + interets[0]) / heuresDisponibles : 0);
    const prixRevient = deboursesSec + fraisParChantier;
    const coefficientVente = deboursesSec ? prix / deboursesSec : 0;

    // Compte de résultat
    const cr = annees.map(i => {
      const ca = chantiers[i] * prix, achats = chantiers[i] * cv, margeBrute = ca - achats;
      const valeurAjoutee = margeBrute - fg[i];
      const ebe = valeurAjoutee - chargesPersonnel;
      const rex = ebe - dotations[i];
      const exceptionnel = sum((h.exceptionnels || []).filter(e => num(e.annee || 1) === i + 1).map(e => num(e.montant))); // charges (+) ou produits (−) exceptionnels
      const rai = rex - interets[i] - exceptionnel;
      const is = impotSocietes(rai, h.impot);
      const rn = rai - is;
      return { annee: i + 1, chantiers: chantiers[i], ca, achats, margeBrute, fraisGeneraux: fg[i], valeurAjoutee, chargesPersonnel, ebe,
        dotations: dotations[i], resultatExploitation: rex, interets: interets[i], exceptionnel, resultatAvantImpot: rai, impot: is, resultatNet: rn,
        caf: rn + dotations[i], heuresNecessaires: chantiers[i] * hpc, tauxOccupation: heuresDisponibles ? chantiers[i] * hpc / heuresDisponibles : 0 };
    });

    // Seuil de rentabilité (année 1) : charges fixes / taux de marge sur coûts variables
    const tauxMCV = prix ? (prix - cv) / prix : 0;
    const chargesFixes1 = fg[0] + chargesPersonnel + dotations[0] + interets[0];
    const seuilCA = tauxMCV > 0 ? chargesFixes1 / tauxMCV : Infinity;
    const seuil = { chargesFixes: chargesFixes1, tauxMCV, ca: seuilCA, chantiers: prix && tauxMCV > 0 ? Math.ceil(seuilCA / prix) : Infinity,
      pointMortJours: cr[0].ca > 0 && Number.isFinite(seuilCA) ? Math.round(seuilCA / cr[0].ca * 360) : Infinity,
      margeSecurite: cr[0].ca - seuilCA };

    // BFR (année de 360 jours)
    const bfr = cr.map(r => r.ca * num(h.bfr.delaiClients) / 360 - r.achats * num(h.bfr.delaiFournisseurs) / 360);
    const varBfr = bfr.map((b, i) => b - (i ? bfr[i - 1] : 0));

    // Plan de financement sur 3 ans
    const pf = annees.map(i => {
      const besoins = { investissements: i === 0 ? totalInvest : 0, tresorerieDepart: i === 0 ? num(F.tresorerieDepart) : 0, variationBfr: Math.max(0, varBfr[i]), remboursements: remboursements[i] };
      const ressources = { apport: i === 0 ? num(F.apport) : 0, subvention: i === 0 ? num(F.subvention) : 0, emprunts: i === 0 ? totalEmprunts : 0, caf: Math.max(0, cr[i].caf), baisseBfr: Math.max(0, -varBfr[i]) };
      const totalB = sum(Object.values(besoins)) + Math.max(0, -cr[i].caf), totalR = sum(Object.values(ressources));
      return { annee: i + 1, besoins, ressources, totalBesoins: totalB, totalRessources: totalR, solde: totalR - totalB };
    });
    let cumul = 0; pf.forEach(p => { cumul += p.solde; p.cumul = cumul; });

    // Trésorerie mensuelle année 1
    const sais = (h.saisonnalite && h.saisonnalite.length === 12 ? h.saisonnalite : Array(12).fill(1)).map(num);
    const sSum = sum(sais) || 12;
    const caM = sais.map(c => cr[0].ca * c / sSum), achM = sais.map(c => cr[0].achats * c / sSum);
    const decale = (flux, jours) => { // répartit chaque flux sur les mois suivants selon le délai (interpolation linéaire)
      const out = Array(12).fill(0), d = Math.max(0, num(jours)) / 30, k = Math.floor(d), f = d - k;
      flux.forEach((v, m) => { if (m + k < 12) out[m + k] += v * (1 - f); if (m + k + 1 < 12) out[m + k + 1] += v * f; });
      return out;
    };
    const enc = decale(caM, h.bfr.delaiClients), decAch = decale(achM, h.bfr.delaiFournisseurs);
    const mensualites = Array.from({ length: 12 }, (_, m) => sum(emprunts.map(e => e.lignes[m]?.mensualite || 0)));
    let solde = 0; const treso = [];
    for (let m = 0; m < 12; m++) {
      const entrees = enc[m] + (m === 0 ? num(F.apport) + num(F.subvention) + totalEmprunts : 0);
      const exc = sum((h.exceptionnels || []).filter(e => num(e.annee || 1) === 1 && Math.min(12, Math.max(1, num(e.mois || 1))) === m + 1).map(e => num(e.montant)));
      const sorties = decAch[m] + fg[0] / 12 + chargesPersonnel / 12 + mensualites[m] + (m === 0 ? totalInvest : 0) + exc;
      solde += entrees - sorties;
      treso.push({ mois: m + 1, encaissements: entrees, decaissements: sorties, flux: entrees - sorties, solde });
    }
    const pointBas = treso.reduce((a, b) => (b.solde < a.solde ? b : a), treso[0]);

    return { hypotheses: h, capacite: { heuresDisponibles, heuresNecessaires: cr.map(r => r.heuresNecessaires), tauxOccupation: cr.map(r => r.tauxOccupation),
      chantiersMax: hpc ? Math.floor(heuresDisponibles / hpc) : 0 },
      couts: { chargesPersonnel, coutHoraireMO, coutHoraireComplet, deboursesSec, fraisParChantier, prixRevient, prixVente: prix,
        margeParChantier: prix - prixRevient, tauxMarge: prix ? (prix - prixRevient) / prix : 0, coefficientVente },
      investissements: { liste: invest, total: totalInvest, dotations },
      emprunts, compteResultat: cr, seuil, bfr, varBfr, planFinancement: pf, tresorerie: treso, pointBas, simplifications: HYPOTHESES_SIMPLIFICATRICES };
  }

  /** Hypothèses du cas fictif « Rénovation Artois » (reprise des titres d'une entreprise de couverture-isolation). */
  function casReprise() {
    return {
      nom: 'Rénovation Artois (cas fictif de reprise)',
      activite: { chantiers: [100, 102, 105], prixMoyen: 5600, coutVariable: 2120, heuresParChantier: 50 },
      capacite: { personnes: 5, heuresParPersonne: 1607, tauxProductif: 72 },
      personnel: { salairesBruts: 132000, tauxChargesSalaries: 40, remunerationDirigeants: 48000, tauxChargesDirigeants: 45 },
      fraisGeneraux: [
        { libelle: 'Loyer dépôt', montant: 14400 }, { libelle: 'Assurances (décennale, RC)', montant: 11000 },
        { libelle: 'Véhicules et carburant', montant: 16000 }, { libelle: 'Expert-comptable, juridique', montant: 6000 },
        { libelle: 'Divers, communication', montant: 6000 },
      ],
      inflationFG: 2,
      investissements: [
        { libelle: 'Rachat des titres (non amortissable)', montant: 170000, duree: 0 },
        { libelle: 'Renouvellement du matériel', montant: 30000, duree: 5 },
        { libelle: 'Frais d’acquisition', montant: 10000, duree: 5 },
      ],
      financement: { apport: 80000, subvention: 0, tresorerieDepart: 20000, emprunts: [{ libelle: 'Prêt d’acquisition', montant: 150000, taux: 4.5, dureeMois: 84 }] },
      bfr: { delaiClients: 45, delaiFournisseurs: 45 },
      saisonnalite: [0.7, 0.7, 0.9, 1.1, 1.2, 1.2, 1.1, 0.7, 1.1, 1.2, 1.1, 1.0],
      impot: { tauxReduit: 15, plafondReduit: 42500, tauxNormal: 25 },
    };
  }

  const clone = o => JSON.parse(JSON.stringify(o));

  /** Applique des chocs relatifs (en %) aux hypothèses. */
  function appliquerChocs(h, c = {}) {
    const x = clone(h);
    if (c.volume) x.activite.chantiers = x.activite.chantiers.map(v => num(v) * (1 + c.volume / 100));
    if (c.prix) x.activite.prixMoyen = num(x.activite.prixMoyen) * (1 + c.prix / 100);
    if (c.coutVariable) x.activite.coutVariable = num(x.activite.coutVariable) * (1 + c.coutVariable / 100);
    if (c.fraisGeneraux) x.fraisGeneraux = x.fraisGeneraux.map(f => ({ ...f, montant: num(f.montant) * (1 + c.fraisGeneraux / 100) }));
    if (c.delaiClients) x.bfr.delaiClients = num(x.bfr.delaiClients) + c.delaiClients;
    return x;
  }

  const SCENARIOS = {
    pessimiste: { libelle: 'Pessimiste', chocs: { volume: -20, coutVariable: 10, delaiClients: 30 } },
    central: { libelle: 'Central', chocs: {} },
    optimiste: { libelle: 'Optimiste', chocs: { volume: 10, prix: 3 } },
  };
  function scenarios(h, defs = SCENARIOS) {
    return Object.entries(defs).map(([id, s]) => {
      const r = calculer(appliquerChocs(h, s.chocs));
      return { id, libelle: s.libelle, chocs: s.chocs, resultatsNets: r.compteResultat.map(c => c.resultatNet), pointBas: r.pointBas, ca1: r.compteResultat[0].ca };
    });
  }

  /** Sensibilité du résultat net année 1 à une variation de ±pas % de chaque variable clé. */
  function sensibilite(h, pas = 10) {
    const base = calculer(h).compteResultat[0].resultatNet;
    return [['prix', 'Prix de vente'], ['volume', 'Nombre de chantiers'], ['coutVariable', 'Coûts variables (matériaux)'], ['fraisGeneraux', 'Frais généraux']]
      .map(([k, libelle]) => {
        const bas = calculer(appliquerChocs(h, { [k]: -pas })).compteResultat[0].resultatNet;
        const haut = calculer(appliquerChocs(h, { [k]: pas })).compteResultat[0].resultatNet;
        return { variable: k, libelle, base, bas, haut, amplitude: Math.abs(haut - bas) };
      }).sort((a, b) => b.amplitude - a.amplitude);
  }

  return { defaults, casReprise, calculer, echeancier, impotSocietes, appliquerChocs, scenarios, sensibilite, SCENARIOS, HYPOTHESES_SIMPLIFICATRICES, round };
});
