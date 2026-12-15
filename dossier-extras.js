/*
 * dossier-extras.js — tableaux et graphiques insérés dans le dossier imprimé, à la suite de la synthèse de chaque outil.
 * Les données viennent de l'état des outils (fields.tool_*) et des hypothèses financières (fields.fin_hyp).
 */
(() => {
  'use strict';
  const { LAB, CHARTS, FIN } = window;
  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined) n.textContent = txt; if (cls) n.className = cls; return n; };
  const eur = v => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);
  const tool = id => LAB.getJSON('tool_' + id, null);
  const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
  function table(headers, rows) {
    const t = el('table', undefined, 'num-table'), hr = el('tr'); headers.forEach(h => hr.append(el('th', h)));
    const th = el('thead'); th.append(hr); const tb = el('tbody');
    rows.forEach(r => { const tr = el('tr'); if (r.cls) tr.className = r.cls; (r.cells || r).forEach((c, i) => tr.append(el(i ? 'td' : 'th', c))); tb.append(tr); });
    t.append(th, tb); return t;
  }

  const BMC = [['partenaires', 'Partenaires clés'], ['activites', 'Activités clés'], ['ressources', 'Ressources clés'], ['valeur', 'Proposition de valeur'], ['relation', 'Relation client'],
    ['canaux', 'Canaux'], ['segments', 'Segments de clients'], ['couts', 'Structure de coûts'], ['revenus', 'Sources de revenus']];

  window.DOSSIER_EXTRAS = {
    outil_bmc(sec) {
      const st = tool('bmc'); if (!st) return;
      const w = el('div', undefined, 'bmc-print'), g = el('div', undefined, 'bmc');
      BMC.forEach(([k, t]) => { const c = el('div', undefined, k); c.append(el('h4', t), el('div', st[k] || '')); g.append(c); });
      w.append(g); sec.append(w);
    },
    outil_porter(sec) {
      const st = tool('porter'); if (!st) return;
      const noms = { rivalite: 'Rivalité', entrants: 'Nouveaux entrants', substituts: 'Substituts', clients: 'Clients', fournisseurs: 'Fournisseurs' };
      sec.append(CHARTS.radar({ title: 'Cinq forces de Porter (1 = faible, 5 = forte)', axes: Object.entries(noms).map(([k, n]) => ({ nom: n, valeur: num(st.forces?.[k]?.note) })) }));
    },
    outil_positionnement(sec) {
      const st = tool('positionnement'); if (!st) return;
      sec.append(CHARTS.scatter({ title: 'Carte de positionnement', xLabel: 'Niveau de prix →', yLabel: 'Niveau de prestation →', points: st.rows.filter(r => r.nom).map(r => ({ nom: r.nom, x: num(r.prix) || 1, y: num(r.gamme) || 1, moi: r.moi === 'oui' })) }));
    },
    outil_risques(sec) {
      const st = tool('risques'); if (!st) return;
      sec.append(CHARTS.heatmap({ title: 'Matrice des risques', items: st.rows.filter(r => r.nom).map((r, i) => ({ n: i + 1, nom: r.nom, p: r.p, i: r.i })) }));
    },
    outil_multicriteres(sec) {
      const st = tool('multicriteres'); if (!st) return;
      const poids = st.criteres.reduce((s, c) => s + num(c.poids), 0) || 1;
      sec.append(CHARTS.bars({ title: 'Score pondéré des options (sur 5)', categories: st.options, series: [{ nom: 'Score', valeurs: st.options.map((_, j) => st.criteres.reduce((s, c) => s + num(c.poids) * num(c.notes[j]), 0) / poids) }], format: v => v.toFixed(1), height: 200 }));
    },
    outil_finances(sec) {
      const h = LAB.getJSON('fin_hyp', null); if (!h || !FIN) return;
      const r = FIN.calculer(h), cr = r.compteResultat, A = ['Année 1', 'Année 2', 'Année 3'];
      sec.append(el('h4', 'Compte de résultat prévisionnel'), table(['', ...A], [
        ['Chiffre d’affaires', ...cr.map(c => eur(c.ca))], ['Marge brute', ...cr.map(c => eur(c.margeBrute))], ['Valeur ajoutée', ...cr.map(c => eur(c.valeurAjoutee))],
        { cls: 'sous-total', cells: ['EBE', ...cr.map(c => eur(c.ebe))] }, ['Résultat d’exploitation', ...cr.map(c => eur(c.resultatExploitation))],
        { cls: 'total', cells: ['Résultat net', ...cr.map(c => eur(c.resultatNet))] }, ['CAF', ...cr.map(c => eur(c.caf))]]),
      CHARTS.bars({ title: 'CA, EBE et résultat net', categories: A, series: [{ nom: 'CA', valeurs: cr.map(c => c.ca) }, { nom: 'EBE', valeurs: cr.map(c => c.ebe) }, { nom: 'Résultat net', valeurs: cr.map(c => c.resultatNet) }], height: 220 }),
      el('h4', 'Plan de financement'), table(['', ...A], [['Total des besoins', ...r.planFinancement.map(p => eur(p.totalBesoins))], ['Total des ressources', ...r.planFinancement.map(p => eur(p.totalRessources))],
        { cls: 'total', cells: ['Solde cumulé', ...r.planFinancement.map(p => eur(p.cumul))] }]),
      CHARTS.line({ title: 'Trésorerie fin de mois — année 1', labels: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], series: [{ nom: 'Solde', valeurs: r.tresorerie.map(t => t.solde) }], height: 200 }),
      el('p', `Seuil de rentabilité : ${eur(r.seuil.ca)} · point bas de trésorerie : ${eur(r.pointBas.solde)} (mois ${r.pointBas.mois}) · prix de revient d’un chantier : ${eur(r.couts.prixRevient)}.`, 'answer'));
    },
  };
})();
