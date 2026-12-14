/* finances.js — interface du laboratoire financier (hypothèses → états financiers → décision). */
(() => {
  'use strict';
  const { FIN, CHARTS, LAB } = window;
  const $ = id => document.getElementById(id);
  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined) n.textContent = txt; if (cls) n.className = cls; return n; };
  const btn = (txt, fn, cls = 'secondary') => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const eur = v => Number.isFinite(v) ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v) : '—';
  const pct = v => Number.isFinite(v) ? new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 }).format(v) : '—';
  const nb = v => Number.isFinite(v) ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(v) : '—';
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

  let h = LAB.getJSON('fin_hyp', null) || FIN.defaults();
  const save = () => LAB.setJSON('fin_hyp', h);

  /* ---------- Formulaire d'hypothèses ---------- */
  const get = path => path.split('.').reduce((o, k) => o?.[k], h);
  const set = (path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], h)[last] = v; };
  function numInput(path, label, { step = 'any', min, help } = {}) {
    const w = el('div'), id = 'fin-' + path.replace(/\./g, '-'), l = el('label', label), i = el('input');
    l.htmlFor = id; i.id = id; i.type = 'number'; i.step = step; if (min !== undefined) i.min = min; i.value = get(path) ?? '';
    i.oninput = () => { if (i.value === '' || !Number.isFinite(Number(i.value))) return; set(path, Number(i.value)); changed(); };
    w.append(l, i); if (help) w.append(el('small', help)); return w;
  }
  function group(title, ...children) { const f = el('fieldset', undefined, 'fin-group'); f.append(el('legend', title)); const g = el('div', undefined, 'grid compact'); g.append(...children); f.append(g); return f; }
  function listEditor(path, title, cols, blank) {
    const f = el('fieldset', undefined, 'fin-group'); f.append(el('legend', title));
    const table = el('table', undefined, 'edit-table'), head = el('tr');
    cols.forEach(c => head.append(el('th', c.label))); head.append(el('th', ''));
    const thead = el('thead'); thead.append(head); table.append(thead);
    const body = el('tbody'); table.append(body);
    const draw = () => {
      body.replaceChildren();
      get(path).forEach((row, r) => {
        const tr = el('tr');
        cols.forEach(c => {
          const td = el('td'), i = el('input'); i.type = c.type || 'number'; if (i.type === 'number') i.step = 'any';
          i.value = row[c.k] ?? ''; i.setAttribute('aria-label', `${c.label} — ligne ${r + 1}`);
          i.oninput = () => { row[c.k] = i.type === 'number' ? Number(i.value) : i.value; changed(); };
          td.append(i); tr.append(td);
        });
        const td = el('td'); td.append(btn('Supprimer', () => { get(path).splice(r, 1); draw(); changed(); })); tr.append(td);
        body.append(tr);
      });
    };
    draw();
    f.append(table, btn('Ajouter une ligne', () => { get(path).push({ ...blank }); draw(); changed(); }));
    return f;
  }
  function renderForm() {
    const root = $('hyp'); root.replaceChildren();
    root.append(
      group('Activité (chiffres annuels, HT)',
        numInput('activite.chantiers.0', 'Chantiers — année 1', { min: 0 }), numInput('activite.chantiers.1', 'Chantiers — année 2', { min: 0 }),
        numInput('activite.chantiers.2', 'Chantiers — année 3', { min: 0 }), numInput('activite.prixMoyen', 'Prix moyen d’un chantier (€ HT)', { min: 0 }),
        numInput('activite.coutVariable', 'Matériaux et sous-traitance par chantier (€)', { min: 0 }), numInput('activite.heuresParChantier', 'Heures de main-d’œuvre par chantier', { min: 0 })),
      group('Capacité productive',
        numInput('capacite.personnes', 'Personnes productives', { min: 0 }), numInput('capacite.heuresParPersonne', 'Heures payées par personne et par an', { min: 0, help: '1 607 h = durée légale annuelle' }),
        numInput('capacite.tauxProductif', 'Part des heures facturables (%)', { min: 0, help: 'Hors déplacements, devis, SAV, administratif' })),
      group('Personnel (annuel)',
        numInput('personnel.salairesBruts', 'Salaires bruts des salariés (€)', { min: 0 }), numInput('personnel.tauxChargesSalaries', 'Charges patronales (% du brut)', { min: 0 }),
        numInput('personnel.remunerationDirigeants', 'Rémunération des dirigeants (€)', { min: 0 }), numInput('personnel.tauxChargesDirigeants', 'Cotisations des dirigeants (%)', { min: 0 })),
      listEditor('fraisGeneraux', 'Frais généraux (montants annuels)', [{ k: 'libelle', label: 'Poste', type: 'text' }, { k: 'montant', label: 'Montant annuel (€)' }], { libelle: '', montant: 0 }),
      group('Évolution des frais', numInput('inflationFG', 'Hausse annuelle des frais généraux (%)')),
      listEditor('investissements', 'Investissements (au démarrage)', [{ k: 'libelle', label: 'Bien', type: 'text' }, { k: 'montant', label: 'Montant (€)' }, { k: 'duree', label: 'Durée d’amortissement (ans, 0 = non amorti)' }], { libelle: '', montant: 0, duree: 5 }),
      group('Financement initial',
        numInput('financement.apport', 'Apports des associés (€)', { min: 0 }), numInput('financement.subvention', 'Subventions, prêts d’honneur (€)', { min: 0 }),
        numInput('financement.tresorerieDepart', 'Trésorerie de sécurité visée (€)', { min: 0 })),
      listEditor('financement.emprunts', 'Emprunts', [{ k: 'libelle', label: 'Prêteur', type: 'text' }, { k: 'montant', label: 'Montant (€)' }, { k: 'taux', label: 'Taux annuel (%)' }, { k: 'dureeMois', label: 'Durée (mois)' }], { libelle: '', montant: 0, taux: 4, dureeMois: 60 }),
      group('Délais de paiement (BFR)', numInput('bfr.delaiClients', 'Délai moyen des clients (jours)', { min: 0 }), numInput('bfr.delaiFournisseurs', 'Délai moyen des fournisseurs (jours)', { min: 0 })),
      group('Saisonnalité de l’année 1 (1 = mois moyen)', ...MOIS.map((m, i) => numInput(`saisonnalite.${i}`, m, { min: 0, step: 0.1 }))),
      group('Impôt sur les sociétés (à vérifier chaque année)', numInput('impot.tauxReduit', 'Taux réduit (%)'), numInput('impot.plafondReduit', 'Plafond du taux réduit (€)'), numInput('impot.tauxNormal', 'Taux normal (%)')),
    );
  }

  /* ---------- Tableaux de résultats ---------- */
  function table(headers, rows, cls = '') {
    const t = el('table', undefined, cls), th = el('tr'); headers.forEach(x => th.append(el('th', x)));
    const thead = el('thead'); thead.append(th); t.append(thead); const tb = el('tbody');
    rows.forEach(r => { const tr = el('tr'); if (r.cls) tr.className = r.cls; (r.cells || r).forEach((c, i) => tr.append(el(i ? 'td' : 'th', c))); tb.append(tr); });
    t.append(tb); return t;
  }
  function section(id, title, ...children) { const s = el('section', undefined, 'chapter'); s.id = id; s.append(el('h3', title), ...children); return s; }
  function verdict(ok, text) { return el('p', (ok ? '✔ ' : '⚠ ') + text, ok ? 'verdict ok' : 'verdict alerte'); }

  let lastResult = null;
  function renderResults() {
    const r = FIN.calculer(h); lastResult = r;
    const cr = r.compteResultat, out = $('results'); out.replaceChildren();
    const A = ['Année 1', 'Année 2', 'Année 3'];

    out.append(section('fin-capacite', '1. Capacité productive et coût horaire',
      table(['Indicateur', 'Valeur'], [
        ['Heures facturables disponibles / an', nb(r.capacite.heuresDisponibles) + ' h'],
        ['Chantiers réalisables au maximum / an', String(r.capacite.chantiersMax)],
        ['Taux d’occupation (années 1 à 3)', r.capacite.tauxOccupation.map(pct).join(' · ')],
        ['Coût horaire de main-d’œuvre', eur(r.couts.coutHoraireMO)],
        ['Coût horaire complet (MO + frais + amortissements + intérêts)', eur(r.couts.coutHoraireComplet)],
        ['Déboursé sec d’un chantier (matériaux + MO)', eur(r.couts.deboursesSec)],
        ['Quote-part de frais généraux par chantier', eur(r.couts.fraisParChantier)],
        ['Prix de revient d’un chantier', eur(r.couts.prixRevient)],
        ['Prix de vente moyen', eur(r.couts.prixVente)],
        ['Marge nette par chantier', `${eur(r.couts.margeParChantier)} (${pct(r.couts.tauxMarge)})`],
        ['Coefficient de vente (prix ÷ déboursé sec)', nb(r.couts.coefficientVente)],
      ]),
      verdict(Math.max(...r.capacite.tauxOccupation) <= 0.9, Math.max(...r.capacite.tauxOccupation) > 1 ? 'Le volume prévu dépasse la capacité : recruter, sous-traiter ou réduire le volume.' : Math.max(...r.capacite.tauxOccupation) > 0.9 ? 'Capacité presque saturée : aucune marge pour les imprévus.' : 'Le volume prévu est compatible avec la capacité.'),
      verdict(r.couts.margeParChantier > 0, r.couts.margeParChantier > 0 ? 'Le prix couvre le prix de revient complet.' : 'Le prix ne couvre pas le prix de revient complet : revoir le prix ou les coûts.')));

    out.append(section('fin-cr', '2. Compte de résultat prévisionnel',
      table(['', ...A], [
        ['Chantiers', ...cr.map(c => nb(c.chantiers))], ['Chiffre d’affaires', ...cr.map(c => eur(c.ca))], ['Matériaux et sous-traitance', ...cr.map(c => eur(-c.achats))],
        { cls: 'sous-total', cells: ['Marge brute', ...cr.map(c => eur(c.margeBrute))] }, ['Frais généraux', ...cr.map(c => eur(-c.fraisGeneraux))],
        { cls: 'sous-total', cells: ['Valeur ajoutée', ...cr.map(c => eur(c.valeurAjoutee))] }, ['Charges de personnel', ...cr.map(c => eur(-c.chargesPersonnel))],
        { cls: 'sous-total', cells: ['Excédent brut d’exploitation (EBE)', ...cr.map(c => eur(c.ebe))] }, ['Dotations aux amortissements', ...cr.map(c => eur(-c.dotations))],
        { cls: 'sous-total', cells: ['Résultat d’exploitation', ...cr.map(c => eur(c.resultatExploitation))] }, ['Intérêts d’emprunt', ...cr.map(c => eur(-c.interets))],
        ['Impôt sur les sociétés', ...cr.map(c => eur(-c.impot))], { cls: 'total', cells: ['Résultat net', ...cr.map(c => eur(c.resultatNet))] },
        { cls: 'sous-total', cells: ['Capacité d’autofinancement (CAF)', ...cr.map(c => eur(c.caf))] },
      ], 'num-table'),
      CHARTS.bars({ title: 'Chiffre d’affaires, EBE et résultat net', categories: A, series: [{ nom: 'CA', valeurs: cr.map(c => c.ca) }, { nom: 'EBE', valeurs: cr.map(c => c.ebe) }, { nom: 'Résultat net', valeurs: cr.map(c => c.resultatNet) }] }),
      verdict(cr[0].resultatNet >= 0, cr[0].resultatNet >= 0 ? 'L’activité est bénéficiaire dès l’année 1.' : `Perte en année 1 (${eur(cr[0].resultatNet)}) : vérifiez qu’elle est financée.`)));

    const S = r.seuil;
    out.append(section('fin-seuil', '3. Seuil de rentabilité (année 1)',
      table(['Indicateur', 'Valeur'], [['Charges fixes', eur(S.chargesFixes)], ['Taux de marge sur coûts variables', pct(S.tauxMCV)], ['Chiffre d’affaires seuil', eur(S.ca)],
        ['Chantiers nécessaires', Number.isFinite(S.chantiers) ? String(S.chantiers) : 'non atteignable'], ['Point mort', Number.isFinite(S.pointMortJours) ? `${S.pointMortJours}e jour de l’année` : '—'], ['Marge de sécurité', eur(S.margeSecurite)]]),
      verdict(S.margeSecurite > 0, S.margeSecurite > 0 ? `Le CA prévu dépasse le seuil de ${pct(S.margeSecurite / cr[0].ca)}.` : 'Le CA prévu est inférieur au seuil de rentabilité.')));

    const PF = r.planFinancement;
    out.append(section('fin-pf', '4. Plan de financement sur 3 ans',
      table(['', ...A], [
        { cls: 'sous-total', cells: ['BESOINS', '', '', ''] }, ['Investissements', ...PF.map(p => eur(p.besoins.investissements))], ['Trésorerie de sécurité', ...PF.map(p => eur(p.besoins.tresorerieDepart))],
        ['Augmentation du BFR', ...PF.map(p => eur(p.besoins.variationBfr))], ['Remboursement des emprunts (capital)', ...PF.map(p => eur(p.besoins.remboursements))],
        { cls: 'total', cells: ['Total des besoins', ...PF.map(p => eur(p.totalBesoins))] },
        { cls: 'sous-total', cells: ['RESSOURCES', '', '', ''] }, ['Apports', ...PF.map(p => eur(p.ressources.apport))], ['Subventions, prêts d’honneur', ...PF.map(p => eur(p.ressources.subvention))],
        ['Emprunts', ...PF.map(p => eur(p.ressources.emprunts))], ['CAF', ...PF.map(p => eur(p.ressources.caf))],
        { cls: 'total', cells: ['Total des ressources', ...PF.map(p => eur(p.totalRessources))] },
        ['Solde de l’année', ...PF.map(p => eur(p.solde))], { cls: 'total', cells: ['Solde cumulé', ...PF.map(p => eur(p.cumul))] },
      ], 'num-table'),
      verdict(PF.every(p => p.cumul >= 0), PF.every(p => p.cumul >= 0) ? 'Le plan de financement est équilibré chaque année.' : 'Le plan de financement est déséquilibré : augmenter les ressources (apport, emprunt) ou réduire les besoins.')));

    out.append(section('fin-bfr', '5. Besoin en fonds de roulement',
      table(['', ...A], [['BFR (créances clients − dettes fournisseurs)', ...r.bfr.map(eur)], ['Variation', ...r.varBfr.map(eur)]], 'num-table'),
      el('p', `Chaque jour de délai client supplémentaire immobilise environ ${eur(cr[0].ca / 360)} de trésorerie en année 1.`, 'hint')));

    const T = r.tresorerie;
    out.append(section('fin-treso', '6. Trésorerie mensuelle de l’année 1',
      CHARTS.line({ title: 'Solde de trésorerie fin de mois', labels: MOIS, series: [{ nom: 'Solde', valeurs: T.map(t => t.solde) }] }),
      table(['Mois', 'Encaissements', 'Décaissements', 'Flux', 'Solde'], T.map(t => ({ cls: t.solde < 0 ? 'negatif' : '', cells: [MOIS[t.mois - 1], eur(t.encaissements), eur(t.decaissements), eur(t.flux), eur(t.solde)] })), 'num-table'),
      verdict(r.pointBas.solde >= 0, `Point bas : ${eur(r.pointBas.solde)} en ${MOIS[r.pointBas.mois - 1]}.` + (r.pointBas.solde < 0 ? ' Découvert à financer (apport, prêt, négociation des délais).' : ''))));

    out.append(section('fin-emprunts', '7. Emprunts et échéanciers',
      ...r.emprunts.filter(e => e.montant).map(e => {
        const w = el('div'); w.append(el('p', `${e.libelle || 'Emprunt'} : ${eur(e.montant)} à ${nb(Number(e.taux))} % sur ${e.dureeMois} mois — mensualité ${eur(e.mensualite)} (hors assurance).`),
          table(['Année', 'Intérêts', 'Capital remboursé', 'Capital restant dû'], e.parAnnee.map(a => [String(a.annee), eur(a.interets), eur(a.capital), eur(a.restant)]), 'num-table'));
        return w;
      }), el('p', `Capacité de remboursement : annuités / CAF année 1 = ${pct(r.emprunts.reduce((s, e) => s + e.mensualite * 12, 0) / (cr[0].caf || NaN))} (au-delà de 50 %, la marge est faible).`, 'hint')));

    const sens = FIN.sensibilite(h);
    out.append(section('fin-sens', '8. Analyse de sensibilité (±10 %, résultat net année 1)',
      table(['Variable', '−10 %', 'Référence', '+10 %', 'Écart'], sens.map(x => [x.libelle, eur(x.bas), eur(x.base), eur(x.haut), eur(x.amplitude)]), 'num-table'),
      el('p', `Variable la plus sensible : ${sens[0].libelle.toLowerCase()}. C’est elle qu’il faut sécuriser en priorité (preuves, contrats, clauses d’indexation).`, 'hint')));

    const sc = FIN.scenarios(h);
    out.append(section('fin-scenarios', '9. Scénarios pessimiste, central et optimiste',
      table(['Scénario', 'Hypothèses', 'RN année 1', 'RN année 2', 'RN année 3', 'Point bas de trésorerie'], sc.map(s => [s.libelle,
        Object.entries(s.chocs).map(([k, v]) => ({ volume: 'volume', prix: 'prix', coutVariable: 'matériaux', delaiClients: 'délai clients' }[k] + ' ' + (v > 0 ? '+' : '') + v + (k === 'delaiClients' ? ' j' : ' %'))).join(', ') || 'hypothèses saisies',
        ...s.resultatsNets.map(eur), eur(s.pointBas.solde)]), 'num-table'),
      CHARTS.bars({ title: 'Résultat net selon le scénario', categories: A, series: sc.map(s => ({ nom: s.libelle, valeurs: s.resultatsNets })) })));
  }

  function synthese(r) {
    const c = r.compteResultat;
    return [`Laboratoire financier — ${h.nom || 'mon projet'} (hypothèses à justifier par des preuves)`,
      `CA : ${c.map(x => eur(x.ca)).join(' / ')} ; résultat net : ${c.map(x => eur(x.resultatNet)).join(' / ')} (années 1 à 3).`,
      `Seuil de rentabilité : ${eur(r.seuil.ca)} (${Number.isFinite(r.seuil.chantiers) ? r.seuil.chantiers + ' chantiers' : 'non atteint'}) ; taux d’occupation année 1 : ${pct(r.capacite.tauxOccupation[0])}.`,
      `Prix de revient d’un chantier : ${eur(r.couts.prixRevient)} pour un prix de ${eur(r.couts.prixVente)} ; coût horaire complet : ${eur(r.couts.coutHoraireComplet)}.`,
      `Plan de financement cumulé fin année 3 : ${eur(r.planFinancement[2].cumul)} ; point bas de trésorerie année 1 : ${eur(r.pointBas.solde)} (mois ${r.pointBas.mois}).`,
      `Interprétation : ${LAB.getField('fin_interpretation') || 'à rédiger'}`, `Décision : ${LAB.getField('fin_decision') || 'à rédiger'}`].join('\n');
  }

  let timer;
  function changed() { save(); clearTimeout(timer); timer = setTimeout(renderResults, 150); }

  function load(newH, msg) { if (!confirm(msg)) return; h = newH; save(); renderForm(); renderResults(); }
  $('loadCreation').onclick = () => load(FIN.defaults(), 'Charger les hypothèses du cas fictif Atelier Éco-Bois (création) ? Vos hypothèses actuelles seront remplacées.');
  $('loadReprise').onclick = () => load(FIN.casReprise(), 'Charger les hypothèses du cas fictif Rénovation Artois (reprise) ? Vos hypothèses actuelles seront remplacées.');
  for (const id of ['fin_interpretation', 'fin_decision']) { const t = $(id); t.value = LAB.getField(id); t.oninput = () => LAB.setField(id, t.value); }
  $('transfer').onclick = () => {
    if (!LAB.getField('fin_decision').trim()) { alert('Rédigez votre décision argumentée avant le transfert.'); return; }
    if (!confirm('Ces hypothèses correspondent-elles à votre projet réel ? Les chiffres des cas fictifs ne doivent pas être présentés comme des preuves.')) return;
    save(); LAB.setField('outil_finances', synthese(lastResult)); alert('Synthèse transférée au dossier (partie 5). Les graphiques seront imprimés avec le dossier.');
  };
  const ul = $('simplifications'); FIN.HYPOTHESES_SIMPLIFICATRICES.forEach(t => ul.append(el('li', t)));
  renderForm(); renderResults();
  window.__fin = { get h() { return h; }, get result() { return lastResult; } };
})();
