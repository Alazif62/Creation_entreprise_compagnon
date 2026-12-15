/*
 * jeu-events.js — moteur d'événements du serious game (fonctions pures, testables dans Node).
 * Une partie est entièrement déterminée par sa « graine » : mêmes événements, mêmes montants.
 * Chaque option modifie les hypothèses financières (voir finance-model.js) ; les conséquences sont recalculées.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.JEU = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Générateur pseudo-aléatoire reproductible (mulberry32). */
  function rng(seed) {
    let a = (Number(seed) >>> 0) || 1;
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const n = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const caMensuel = h => n(h.activite.chantiers[0]) * n(h.activite.prixMoyen) / 12;
  const exc = (h, libelle, montant, mois) => { (h.exceptionnels ||= []).push({ libelle, montant: Math.round(montant), annee: 1, mois }); };
  const fg = (h, libelle, montant) => h.fraisGeneraux.push({ libelle, montant: Math.round(montant) });
  const vol = (h, pct) => { h.activite.chantiers = h.activite.chantiers.map(c => n(c) * (1 + pct / 100)); };
  const r100 = x => Math.round(x / 100) * 100;

  /*
   * Chaque événement : id, titre, quand (mois), texte(ctx), options[] { id, libelle, apply(h, ctx), lecon }.
   * ctx contient des montants tirés au sort à partir de la graine (mêmes valeurs pour une même graine).
   */
  const EVENTS = [
    { id: 'materiaux', titre: 'Hausse du prix des matériaux', mois: 3,
      tirage: r => ({ pct: 6 + Math.round(r() * 8) }),
      texte: c => `Votre négoce annonce une hausse de ${c.pct} % sur le bois, les isolants et la quincaillerie, applicable à tous vos chantiers.`,
      options: [
        { id: 'absorber', libelle: 'Absorber la hausse sans modifier les prix', apply: (h, c) => { h.activite.coutVariable = n(h.activite.coutVariable) * (1 + c.pct / 100); }, lecon: 'La marge baisse sur tous les chantiers : vérifiez le seuil de rentabilité.' },
        { id: 'repercuter', libelle: 'Répercuter la hausse dans les prix (perte probable de quelques chantiers)', apply: (h, c) => { h.activite.coutVariable = n(h.activite.coutVariable) * (1 + c.pct / 100); h.activite.prixMoyen = n(h.activite.prixMoyen) * (1 + c.pct / 200); vol(h, -4); }, lecon: 'Les matériaux pèsent environ la moitié du prix : une hausse de prix de moitié suffit à compenser, au prix de quelques clients.' },
        { id: 'indexer', libelle: 'Négocier une clause d’indexation dans les devis et changer de fournisseur', apply: (h, c) => { h.activite.coutVariable = n(h.activite.coutVariable) * (1 + c.pct / 300); fg(h, 'Temps de négociation fournisseurs', 1200); }, lecon: 'Anticiper par contrat (révision de prix, index BT) limite l’effet des hausses.' },
      ] },
    { id: 'retard', titre: 'Retard de paiement d’un client important', mois: 4,
      tirage: r => ({ jours: 30 + Math.round(r() * 30) }),
      texte: c => `Votre principal client (un bailleur) paie désormais avec ${c.jours} jours de retard en moyenne.`,
      options: [
        { id: 'subir', libelle: 'Accepter le retard pour garder le client', apply: (h, c) => { h.bfr.delaiClients = n(h.bfr.delaiClients) + c.jours / 2; }, lecon: 'Le retard ne change pas le résultat mais creuse la trésorerie : c’est le BFR qui augmente.' },
        { id: 'relancer', libelle: 'Relances systématiques, pénalités de retard et acompte de 30 % à la commande', apply: (h, c) => { h.bfr.delaiClients = Math.max(0, n(h.bfr.delaiClients) + c.jours / 6); vol(h, -2); }, lecon: 'L’acompte et les relances réduisent le BFR, au risque de froisser quelques clients.' },
        { id: 'affacturage', libelle: 'Recourir à l’affacturage pour ce client (coût ≈ 1,5 % du CA concerné)', apply: (h, c) => { fg(h, 'Affacturage', caMensuel(h) * 12 * 0.3 * 0.015); }, lecon: 'L’affacturage transforme un problème de trésorerie en coût : il réduit le résultat.' },
      ] },
    { id: 'impaye', titre: 'Impayé', mois: 5,
      tirage: r => ({ montant: r100(4000 + r() * 8000) }),
      texte: c => `Un client particulier ne règle pas la facture finale de ${c.montant.toLocaleString('fr-FR')} € et ne répond plus.`,
      options: [
        { id: 'perte', libelle: 'Passer la créance en perte', apply: (h, c) => exc(h, 'Créance irrécouvrable', c.montant, 5), lecon: 'Une perte sèche : il faut réaliser plusieurs chantiers pour la compenser.' },
        { id: 'injonction', libelle: 'Lancer une injonction de payer (frais et temps, récupération probable de 70 %)', apply: (h, c) => { exc(h, 'Impayé : part non récupérée et frais', c.montant * 0.3 + 400, 5); }, lecon: 'La procédure récupère une partie de la somme, mais tard.' },
        { id: 'prevention', libelle: 'Passer en perte et instaurer désormais acompte et retenue de garantie', apply: (h, c) => { exc(h, 'Créance irrécouvrable', c.montant, 5); h.bfr.delaiClients = Math.max(0, n(h.bfr.delaiClients) - 5); }, lecon: 'La perte est subie, mais la règle change pour la suite.' },
      ] },
    { id: 'client', titre: 'Perte d’un client majeur', mois: 6,
      tirage: r => ({ pct: 10 + Math.round(r() * 10) }),
      texte: c => `Un donneur d’ordre qui représentait ${c.pct} % de vos chantiers confie désormais ses travaux à un concurrent.`,
      options: [
        { id: 'subir', libelle: 'Réduire l’activité en attendant', apply: (h, c) => vol(h, -c.pct), lecon: 'La dépendance à un client est un risque majeur : suivez la part de votre premier client.' },
        { id: 'prospecter', libelle: 'Lancer une campagne de prospection (site, salon, prescripteurs : 3 000 €)', apply: (h, c) => { vol(h, -c.pct / 2); fg(h, 'Campagne de prospection', 3000); }, lecon: 'La prospection a un coût immédiat et un effet partiel et différé.' },
        { id: 'diversifier', libelle: 'Se diversifier vers la rénovation énergétique des particuliers (formation RGE : 2 000 €)', apply: (h, c) => { vol(h, -c.pct / 3); fg(h, 'Formation et qualification RGE', 2000); }, lecon: 'La diversification réduit la dépendance mais demande du temps et des qualifications.' },
      ] },
    { id: 'depart', titre: 'Départ d’un salarié ou d’un associé productif', mois: 7,
      tirage: () => ({}),
      texte: () => 'Un compagnon expérimenté vous quitte pour s’installer à son compte. Vous perdez des heures productives pendant plusieurs mois.',
      options: [
        { id: 'interim', libelle: 'Recourir à l’intérim le temps de recruter', apply: h => { fg(h, 'Intérim de remplacement', 9000); }, lecon: 'L’intérim préserve l’activité mais coûte plus cher qu’un salarié.' },
        { id: 'recruter', libelle: 'Recruter et former un apprenti', apply: h => { h.capacite.tauxProductif = n(h.capacite.tauxProductif) - 6; fg(h, 'Recrutement et tutorat', 1500); }, lecon: 'L’apprentissage est un investissement : la productivité baisse la première année.' },
        { id: 'reduire', libelle: 'Réduire le nombre de chantiers', apply: h => { h.capacite.personnes = Math.max(1, n(h.capacite.personnes) - 0.5); vol(h, -10); }, lecon: 'Moins d’heures disponibles = moins de chantiers, les charges fixes restent.' },
      ] },
    { id: 'panne', titre: 'Panne de matériel', mois: 8,
      tirage: r => ({ montant: r100(6000 + r() * 10000) }),
      texte: c => `Le véhicule utilitaire (ou la machine principale) tombe en panne. Remplacement : ${c.montant.toLocaleString('fr-FR')} €.`,
      options: [
        { id: 'acheter', libelle: 'Acheter un équipement neuf sur la trésorerie', apply: (h, c) => { h.investissements.push({ libelle: 'Remplacement de matériel', montant: c.montant, duree: 5 }); }, lecon: 'Un investissement pèse sur la trésorerie tout de suite, sur le résultat par l’amortissement.' },
        { id: 'louer', libelle: 'Louer en attendant (600 €/mois sur 5 mois)', apply: h => fg(h, 'Location de matériel', 3000), lecon: 'La location préserve la trésorerie, c’est une charge.' },
        { id: 'reparer', libelle: 'Réparer (40 % du prix, immobilisation de 3 semaines)', apply: (h, c) => { exc(h, 'Réparation', c.montant * 0.4, 8); vol(h, -3); }, lecon: 'La réparation coûte moins cher mais l’arrêt fait perdre des chantiers.' },
      ] },
    { id: 'chiffrage', titre: 'Erreur de chiffrage', mois: 6,
      tirage: r => ({ montant: r100(2000 + r() * 4000) }),
      texte: c => `Sur un chantier signé, vous avez sous-estimé le métré et les heures : la perte prévue est de ${c.montant.toLocaleString('fr-FR')} €.`,
      options: [
        { id: 'assumer', libelle: 'Assumer la perte et terminer le chantier', apply: (h, c) => exc(h, 'Perte sur chantier mal chiffré', c.montant, 6), lecon: 'Le devis engage : la marge d’un chantier mal chiffré est perdue.' },
        { id: 'avenant', libelle: 'Négocier un avenant avec le client (récupération de 50 %)', apply: (h, c) => exc(h, 'Perte sur chantier mal chiffré', c.montant * 0.5, 6), lecon: 'Un avenant n’est possible que pour des travaux réellement supplémentaires.' },
        { id: 'methode', libelle: 'Assumer et adopter une méthode de métré et un bordereau de prix (logiciel : 900 €/an)', apply: (h, c) => { exc(h, 'Perte sur chantier mal chiffré', c.montant, 6); fg(h, 'Logiciel de chiffrage', 900); h.activite.coutVariable = n(h.activite.coutVariable) * 0.99; }, lecon: 'Une méthode de chiffrage fiable protège la marge de tous les chantiers suivants.' },
      ] },
    { id: 'financement', titre: 'Refus de financement', mois: 1,
      tirage: () => ({}),
      texte: () => 'La banque refuse une partie du prêt demandé (−40 %) : votre apport est jugé insuffisant.',
      options: [
        { id: 'apport', libelle: 'Augmenter l’apport personnel (épargne, famille)', apply: h => { const e = h.financement.emprunts[0]; if (e) { const m = e.montant * 0.4; e.montant -= m; h.financement.apport = n(h.financement.apport) + m; } }, lecon: 'L’apport rassure la banque ; il faut pouvoir le mobiliser.' },
        { id: 'honneur', libelle: 'Obtenir un prêt d’honneur (Initiative France, Réseau Entreprendre) puis revenir vers la banque', apply: h => { const e = h.financement.emprunts[0]; if (e) { const m = e.montant * 0.4; e.montant -= m * 0.5; h.financement.subvention = n(h.financement.subvention) + m * 0.5; } }, lecon: 'Le prêt d’honneur renforce les quasi-fonds propres et a un effet de levier sur le prêt bancaire.' },
        { id: 'reduire', libelle: 'Réduire les investissements (matériel d’occasion, location)', apply: h => { const e = h.financement.emprunts[0]; if (e) e.montant *= 0.6; h.investissements = h.investissements.map(i => (i.duree > 0 ? { ...i, montant: i.montant * 0.75 } : i)); fg(h, 'Location de matériel complémentaire', 2400); }, lecon: 'Réduire les besoins est souvent possible, mais peut coûter en productivité.' },
      ] },
    { id: 'conflit', titre: 'Conflit entre associés', mois: 9, groupe: true,
      tirage: () => ({}),
      texte: () => 'Un associé veut se rémunérer davantage ; l’autre veut réinvestir. Les décisions sont bloquées depuis un mois.',
      options: [
        { id: 'mediation', libelle: 'Faire appel à un médiateur et rédiger un pacte d’associés (2 500 €)', apply: h => fg(h, 'Médiation et pacte d’associés', 2500), lecon: 'Un pacte d’associés prévu dès le départ évite la plupart des blocages.' },
        { id: 'augmenter', libelle: 'Augmenter la rémunération des dirigeants de 6 000 €/an', apply: h => { h.personnel.remunerationDirigeants = n(h.personnel.remunerationDirigeants) + 6000; }, lecon: 'La rémunération des dirigeants est une charge (avec cotisations) : vérifiez qu’elle est soutenable.' },
        { id: 'rachat', libelle: 'Préparer le rachat des parts de l’associé (perte d’heures productives)', apply: h => { h.capacite.personnes = Math.max(1, n(h.capacite.personnes) - 0.5); vol(h, -8); exc(h, 'Frais juridiques de cession de parts', 1500, 9); }, lecon: 'Le départ d’un associé réduit la capacité et demande un financement du rachat.' },
      ] },
    { id: 'opportunite', titre: 'Opportunité de développement', mois: 9,
      tirage: r => ({ chantiers: 4 + Math.round(r() * 6) }),
      texte: c => `Un promoteur vous propose un lot de ${c.chantiers} chantiers supplémentaires cette année, avec un paiement à 60 jours.`,
      options: [
        { id: 'accepter', libelle: 'Accepter avec l’équipe actuelle (heures supplémentaires)', apply: (h, c) => { h.activite.chantiers[0] = n(h.activite.chantiers[0]) + c.chantiers; h.bfr.delaiClients = n(h.bfr.delaiClients) + 8; }, lecon: 'Vérifiez la capacité : au-delà de 90 % d’occupation, la qualité et les délais souffrent.' },
        { id: 'soustraiter', libelle: 'Accepter en sous-traitant une partie (coût variable +15 % sur ces chantiers)', apply: (h, c) => { const ch = n(h.activite.chantiers[0]); h.activite.coutVariable = (n(h.activite.coutVariable) * ch + n(h.activite.coutVariable) * 1.15 * c.chantiers) / (ch + c.chantiers); h.activite.chantiers[0] = ch + c.chantiers; h.bfr.delaiClients = n(h.bfr.delaiClients) + 8; }, lecon: 'La sous-traitance augmente le CA sans saturer l’équipe, avec moins de marge.' },
        { id: 'refuser', libelle: 'Refuser pour préserver la qualité et la trésorerie', apply: () => {}, lecon: 'Refuser une affaire est une décision stratégique légitime si elle est argumentée.' },
      ] },
    { id: 'passif', titre: 'Découverte d’un passif lors de la reprise', mois: 2, reprise: true,
      tirage: r => ({ montant: r100(8000 + r() * 12000) }),
      texte: c => `Un sinistre décennal antérieur à la reprise est déclaré par un ancien client : ${c.montant.toLocaleString('fr-FR')} € de franchise et de travaux restent à la charge de l’entreprise.`,
      options: [
        { id: 'gap', libelle: 'Activer la garantie d’actif et de passif négociée avec le cédant', apply: (h, c) => exc(h, 'Passif découvert (franchise et frais)', c.montant * 0.2, 2), lecon: 'La garantie d’actif et de passif (GAP) protège le repreneur, à condition d’avoir été négociée et plafonnée.' },
        { id: 'absorber', libelle: 'Absorber le coût (pas de garantie signée)', apply: (h, c) => exc(h, 'Passif découvert', c.montant, 2), lecon: 'Sans garantie, le passif antérieur est supporté par le repreneur.' },
        { id: 'prix', libelle: 'Négocier une baisse du crédit vendeur restant dû', apply: (h, c) => { exc(h, 'Passif découvert', c.montant, 2); h.financement.subvention = n(h.financement.subvention) + c.montant * 0.6; }, lecon: 'Un crédit vendeur permet de compenser un passif découvert après la cession.' },
      ] },
  ];

  /** Tire la liste des événements d'une partie (reproductible). */
  function tirerPartie(seed, { reprise = false, groupe = false, nombre = 6 } = {}) {
    const r = rng(seed);
    let pool = EVENTS.filter(e => (!e.reprise || reprise) && (!e.groupe || groupe));
    if (reprise) pool = [pool.find(e => e.id === 'passif'), ...pool.filter(e => e.id !== 'passif')];
    const chosen = [];
    const rest = pool.slice(reprise ? 1 : 0);
    if (reprise) chosen.push(pool[0]);
    while (chosen.length < Math.min(nombre, pool.length) && rest.length) chosen.push(rest.splice(Math.floor(r() * rest.length), 1)[0]);
    chosen.sort((a, b) => a.mois - b.mois);
    return chosen.map(e => ({ id: e.id, ctx: e.tirage(r) }));
  }

  /** Rejoue une partie : applique les choix successifs aux hypothèses de départ. */
  function rejouer(hDepart, partie, choix) {
    const h = JSON.parse(JSON.stringify(hDepart));
    h.exceptionnels ||= [];
    partie.forEach((p, i) => {
      if (!choix[i]) return;
      const ev = EVENTS.find(e => e.id === p.id), opt = ev?.options.find(o => o.id === choix[i]);
      if (opt) opt.apply(h, p.ctx);
    });
    return h;
  }

  return { EVENTS, rng, tirerPartie, rejouer };
});
