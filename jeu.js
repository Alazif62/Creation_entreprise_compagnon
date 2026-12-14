/* jeu.js — interface du serious game : événement → analyse → décision justifiée → conséquences chiffrées. */
(() => {
  'use strict';
  const { FIN, JEU, LAB, CHARTS } = window;
  const $ = id => document.getElementById(id);
  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined) n.textContent = txt; if (cls) n.className = cls; return n; };
  const btn = (txt, fn, cls = 'secondary') => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const eur = v => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  const kpis = h => { const r = FIN.calculer(h); return { rn1: r.compteResultat[0].resultatNet, rn3: r.compteResultat[2].resultatNet, ca1: r.compteResultat[0].ca, bas: r.pointBas.solde, moisBas: r.pointBas.mois, pf: r.planFinancement[2].cumul, occ: r.capacite.tauxOccupation[0] }; };
  let game = LAB.getJSON('jeu_courant', null);
  const save = () => LAB.setJSON('jeu_courant', game);

  function kpiBlock(k, ref) {
    const d = (v, r) => (ref ? ` (${v - r >= 0 ? '+' : ''}${eur(v - r)})` : '');
    const box = el('div', undefined, 'kpis');
    [['Résultat net année 1', k.rn1, ref?.rn1], ['Résultat net année 3', k.rn3, ref?.rn3], ['Point bas de trésorerie', k.bas, ref?.bas], ['Plan de financement cumulé (an 3)', k.pf, ref?.pf]].forEach(([t, v, r]) => {
      const c = el('div', undefined, 'kpi' + (v < 0 ? ' bad' : '')); c.append(el('span', t), el('b', eur(v)), el('small', d(v, r ?? v).trim())); box.append(c);
    });
    const c = el('div', undefined, 'kpi' + (k.occ > 0.95 ? ' bad' : '')); c.append(el('span', 'Taux d’occupation année 1'), el('b', Math.round(k.occ * 100) + ' %')); box.append(c);
    return box;
  }

  function setup() {
    const root = $('jeu'); root.replaceChildren();
    const f = LAB.read().fields, hasOwn = !!LAB.getField('fin_hyp');
    const sec = el('section', undefined, 'panel');
    sec.append(el('h2', 'Nouvelle partie'), el('p', 'Six événements surviennent pendant votre première année. Pour chacun : analysez, choisissez, justifiez, puis mesurez les conséquences sur le résultat et la trésorerie. Une même graine donne les mêmes événements et les mêmes montants : toute la classe peut jouer la même partie et comparer ses décisions.', 'hint'));
    const g = el('div', undefined, 'grid compact');
    const mk = (id, label, input) => { const w = el('div'), l = el('label', label); l.htmlFor = id; input.id = id; w.append(l, input); g.append(w); return input; };
    const base = el('select');
    [['own', 'Mes hypothèses (laboratoire financier)'], ['creation', 'Cas fictif : Atelier Éco-Bois (création)'], ['reprise', 'Cas fictif : Rénovation Artois (reprise)']].forEach(([v, t]) => { if (v === 'own' && !hasOwn) return; const o = el('option', t); o.value = v; base.append(o); });
    if (!hasOwn && f.nature === 'reprise') base.value = 'reprise';
    mk('jeu-base', 'Situation de départ', base);
    const seed = el('input'); seed.type = 'number'; seed.min = 1; seed.value = String(1000 + Math.floor(Math.random() * 9000));
    mk('jeu-seed', 'Graine de la partie (donnée par l’enseignant pour rejouer la même partie)', seed);
    const rep = el('input'); rep.type = 'checkbox'; rep.checked = f.nature === 'reprise' || base.value === 'reprise';
    const grp = el('input'); grp.type = 'checkbox'; grp.checked = f.organisation === 'groupe';
    const opts = el('div', undefined, 'toolbar');
    for (const [c, t, id] of [[rep, 'Projet de reprise (événement « passif découvert »)', 'jeu-reprise'], [grp, 'Projet en équipe (événement « conflit entre associés »)', 'jeu-groupe']]) { c.id = id; const l = el('label', undefined, 'check'); l.htmlFor = id; l.append(c, ' ' + t); opts.append(l); }
    base.onchange = () => { if (base.value === 'reprise') rep.checked = true; if (base.value === 'creation') rep.checked = false; };
    sec.append(g, opts, btn('Commencer la partie', () => {
      const h = base.value === 'own' ? LAB.getJSON('fin_hyp', FIN.defaults()) : base.value === 'reprise' ? FIN.casReprise() : FIN.defaults();
      const s = Math.max(1, Math.floor(Number(seed.value) || 1));
      game = { seed: s, base: base.value, reprise: rep.checked, groupe: grp.checked, h0: h, partie: JEU.tirerPartie(s, { reprise: rep.checked, groupe: grp.checked }), choix: [], justifs: [], debut: Date.now() };
      save(); play();
    }, ''));
    root.append(sec, history());
  }

  function play() {
    const root = $('jeu'); root.replaceChildren();
    const i = game.choix.length;
    if (i >= game.partie.length) return end();
    const p = game.partie[i], ev = JEU.EVENTS.find(e => e.id === p.id);
    const hNow = JEU.rejouer(game.h0, game.partie, game.choix), kNow = kpis(hNow);
    const head = el('section', undefined, 'panel');
    head.append(el('p', `Partie n° ${game.seed} · événement ${i + 1} sur ${game.partie.length}`, 'tag'), el('h2', 'Situation actuelle'), kpiBlock(kNow));
    const card = el('section', undefined, 'event-card'); card.id = 'event';
    card.append(el('p', `Mois de ${MOIS[ev.mois - 1]}`, 'hint'), el('h3', ev.titre), el('p', ev.texte(p.ctx)));
    const ana = el('div'), lid = 'jeu-analyse', l = el('label', 'Votre analyse et la justification de votre choix (obligatoire)'), t = el('textarea'); l.htmlFor = lid; t.id = lid;
    t.placeholder = 'Quel indicateur est menacé ? Quelles options ? Quel risque acceptez-vous ?'; ana.append(l, t);
    const choices = el('div', undefined, 'choices');
    ev.options.forEach(o => {
      const hAfter = JEU.rejouer(game.h0, game.partie, [...game.choix, o.id]);
      choices.append(btn(o.libelle, () => {
        if (t.value.trim().length < 15) { alert('Justifiez votre décision en une ou deux phrases avant de valider.'); t.focus(); return; }
        game.choix.push(o.id); game.justifs.push(t.value.trim()); save();
        consequence(ev, o, kNow, kpis(hAfter));
      }, 'choice'));
    });
    card.append(ana, el('p', 'Choisissez une option :', 'hint'), choices);
    root.append(head, card, el('div', undefined, 'toolbar'));
    root.lastChild.append(btn('Abandonner la partie', () => { if (confirm('Abandonner cette partie ?')) { game = null; LAB.setField('jeu_courant', ''); setup(); } }));
  }

  function consequence(ev, o, before, after) {
    const root = $('jeu'); root.replaceChildren();
    const sec = el('section', undefined, 'panel'); sec.id = 'consequence';
    sec.append(el('h2', 'Conséquences de votre décision'), el('p', `${ev.titre} → ${o.libelle}`), kpiBlock(after, before), el('p', 'À retenir : ' + o.lecon, 'verdict ' + (after.bas < 0 || after.rn1 < 0 ? 'alerte' : 'ok')));
    sec.append(btn(game.choix.length < game.partie.length ? 'Événement suivant' : 'Voir le bilan de la partie', play, ''));
    root.append(sec);
  }

  function end() {
    const root = $('jeu'); root.replaceChildren();
    const k0 = kpis(game.h0), kF = kpis(JEU.rejouer(game.h0, game.partie, game.choix));
    const steps = game.partie.map((p, i) => { const ev = JEU.EVENTS.find(e => e.id === p.id); const o = ev.options.find(x => x.id === game.choix[i]);
      const kb = kpis(JEU.rejouer(game.h0, game.partie, game.choix.slice(0, i))), ka = kpis(JEU.rejouer(game.h0, game.partie, game.choix.slice(0, i + 1)));
      return { ev, o, justif: game.justifs[i], drn: ka.rn1 - kb.rn1, dbas: ka.bas - kb.bas }; });
    if (!game.fin) {
      game.fin = Date.now(); save();
      const runs = LAB.getJSON('jeu_parties', []); runs.push({ seed: game.seed, base: game.base, date: new Date().toISOString().slice(0, 10), choix: game.choix, rn1: kF.rn1, rn3: kF.rn3, bas: kF.bas, pf: kF.pf }); LAB.setJSON('jeu_parties', runs);
    }
    const sec = el('section', undefined, 'panel'); sec.id = 'bilan';
    sec.append(el('h2', `Bilan de la partie n° ${game.seed}`), el('h3', 'Avant les événements'), kpiBlock(k0), el('h3', 'Après vos décisions'), kpiBlock(kF, k0));
    const t = el('table', undefined, 'num-table'), hr = el('tr'); ['Événement', 'Décision', 'Effet sur le résultat an 1', 'Effet sur le point bas', 'Justification'].forEach(x => hr.append(el('th', x)));
    const th = el('thead'); th.append(hr); t.append(th); const tb = el('tbody');
    steps.forEach(s => { const tr = el('tr'); tr.append(el('th', s.ev.titre), el('td', s.o.libelle), el('td', eur(s.drn)), el('td', eur(s.dbas)), el('td', s.justif)); tr.cells[1].style.textAlign = 'left'; tr.cells[4].style.cssText = 'text-align:left;white-space:normal'; tr.cells[1].style.whiteSpace = 'normal'; tb.append(tr); });
    t.append(tb); const wrap = el('div', undefined, 'table-wrap'); wrap.append(t); sec.append(el('h3', 'Vos décisions'), wrap);
    sec.append(CHARTS.bars({ title: 'Effet de chaque décision sur le résultat net de l’année 1', categories: steps.map((s, i) => String(i + 1)), series: [{ nom: 'Variation du résultat', valeurs: steps.map(s => s.drn) }], height: 220 }));
    const lid = 'jeu-bilan', l = el('label', 'Ce que je retiens pour mon projet réel'), ta = el('textarea'); l.htmlFor = lid; ta.id = lid; ta.value = LAB.getField('jeu_bilan'); ta.oninput = () => LAB.setField('jeu_bilan', ta.value);
    sec.append(l, ta);
    const bar = el('div', undefined, 'toolbar');
    bar.append(btn('Transférer au dossier', () => {
      if (!ta.value.trim()) { alert('Rédigez ce que vous retenez avant le transfert.'); return; }
      LAB.setField('outil_jeu', [`Serious game — partie n° ${game.seed} (${game.base === 'own' ? 'mes hypothèses' : 'cas fictif'})`,
        ...steps.map((s, i) => `${i + 1}. ${s.ev.titre} → ${s.o.libelle} (résultat an 1 ${s.drn >= 0 ? '+' : ''}${eur(s.drn)}) — ${s.justif}`),
        `Résultat net an 1 : ${eur(k0.rn1)} → ${eur(kF.rn1)} ; point bas de trésorerie : ${eur(k0.bas)} → ${eur(kF.bas)}`, `Enseignements : ${ta.value}`].join('\n'));
      alert('Bilan transféré au dossier (partie 5).');
    }, ''), btn('Rejouer la même partie (même graine)', () => { game = { ...game, choix: [], justifs: [], fin: undefined, debut: Date.now() }; save(); play(); }),
      btn('Nouvelle partie', () => { game = null; LAB.setField('jeu_courant', ''); setup(); }));
    sec.append(bar);
    root.append(sec, history(game.seed));
  }

  function history(highlight) {
    const runs = LAB.getJSON('jeu_parties', []);
    const sec = el('section', undefined, 'panel'); sec.id = 'historique';
    sec.append(el('h2', 'Comparer les parties'));
    if (!runs.length) { sec.append(el('p', 'Aucune partie terminée pour l’instant.', 'hint')); return sec; }
    sec.append(el('p', 'Comparez vos parties entre elles ou avec celles de vos camarades ayant joué la même graine.', 'hint'));
    const t = el('table', undefined, 'num-table'), hr = el('tr'); ['Graine', 'Date', 'Départ', 'Décisions', 'RN an 1', 'RN an 3', 'Point bas'].forEach(x => hr.append(el('th', x)));
    const th = el('thead'); th.append(hr); t.append(th); const tb = el('tbody');
    runs.slice().reverse().forEach(r => { const tr = el('tr'); if (r.seed === highlight) tr.className = 'sous-total'; tr.append(el('th', String(r.seed)), el('td', r.date), el('td', r.base), el('td', r.choix.join(' · ')), el('td', eur(r.rn1)), el('td', eur(r.rn3)), el('td', eur(r.bas))); tb.append(tr); });
    t.append(tb); const w = el('div', undefined, 'table-wrap'); w.append(t); sec.append(w);
    return sec;
  }

  if (game && game.partie) { game.fin ? end() : play(); } else setup();
})();
