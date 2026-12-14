/*
 * outils.js — outils entrepreneuriaux : chaque outil = situation → saisie → lecture automatique → interprétation → décision → transfert au dossier.
 * État de chaque outil : fields["tool_<id>"] (chaîne JSON). Synthèse transférée : fields["outil_<id>"].
 */
(() => {
  'use strict';
  const { LAB, CHARTS } = window;
  const $ = id => document.getElementById(id);
  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined) n.textContent = txt; if (cls) n.className = cls; return n; };
  const btn = (txt, fn, cls = 'secondary') => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const uid = (() => { let i = 0; return p => `${p}-${++i}`; })();
  const eur = v => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v || 0);
  const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);

  /* ---------- Composants ---------- */
  function textarea(label, value, onInput, help) {
    const w = el('div'), id = uid('t'), l = el('label', label), t = el('textarea'); l.htmlFor = id; t.id = id; t.value = value || ''; t.oninput = () => onInput(t.value);
    w.append(l); if (help) w.append(el('small', help)); w.append(t); return w;
  }
  /** Tableau éditable : cols = [{k,label,type:'text'|'num'|'select',options,min,max}] */
  function rowsEditor(rows, cols, blank, onChange) {
    const wrap = el('div', undefined, 'table-wrap'), table = el('table', undefined, 'edit-table'), tr0 = el('tr');
    cols.forEach(c => tr0.append(el('th', c.label))); tr0.append(el('th', ''));
    const thead = el('thead'); thead.append(tr0); const body = el('tbody'); table.append(thead, body);
    const draw = () => {
      body.replaceChildren();
      rows.forEach((row, r) => {
        const tr = el('tr');
        cols.forEach(c => {
          const td = el('td'); let i;
          if (c.type === 'select') { i = el('select'); c.options.forEach(([v, t]) => { const o = el('option', t); o.value = v; i.append(o); }); }
          else { i = el('input'); i.type = c.type === 'num' ? 'number' : 'text'; if (c.min !== undefined) i.min = c.min; if (c.max !== undefined) i.max = c.max; }
          i.value = row[c.k] ?? ''; i.setAttribute('aria-label', `${c.label} — ligne ${r + 1}`);
          i.oninput = i.onchange = () => { row[c.k] = c.type === 'num' ? (i.value === '' ? '' : Number(i.value)) : i.value; onChange(); };
          td.append(i); tr.append(td);
        });
        const td = el('td'); td.append(btn('Supprimer', () => { rows.splice(r, 1); draw(); onChange(); })); tr.append(td); body.append(tr);
      });
    };
    draw(); wrap.append(table, btn('Ajouter une ligne', () => { rows.push(structuredClone(blank)); draw(); onChange(); }));
    return wrap;
  }

  /* ---------- Cadre commun d'un outil ---------- */
  const TOOLS = [];
  function tool(def) { TOOLS.push(def); }
  function mountTool(def) {
    const key = 'tool_' + def.id;
    const state = Object.assign(structuredClone(def.initial), LAB.getJSON(key, {}));
    state.interpretation ??= ''; state.decision ??= '';
    const save = () => LAB.setJSON(key, state);
    const sec = el('section', undefined, 'panel tool'); sec.id = def.id;
    sec.append(el('span', def.mission, 'tag'), el('h2', def.title));
    const sit = el('div', undefined, 'situation'); sit.append(el('strong', 'Situation : '), def.situation); sec.append(sit);
    const body = el('div'), reading = el('div', undefined, 'result'); reading.setAttribute('aria-live', 'polite');
    const refresh = () => { save(); reading.replaceChildren(...[].concat(def.read(state))); };
    def.render(body, state, refresh);
    sec.append(body, el('h3', 'Lecture automatique'), reading,
      textarea('Interprétation', state.interpretation, v => { state.interpretation = v; save(); }, def.interpretHelp || 'Que retenez-vous ? Quelles limites ou incertitudes ?'),
      textarea('Décision argumentée', state.decision, v => { state.decision = v; save(); }, def.decisionHelp || 'Option retenue, option écartée, raison, risque accepté.'));
    const bar = el('div', undefined, 'toolbar');
    bar.append(btn('Transférer au dossier', () => {
      if (!state.decision.trim()) { alert('Rédigez la décision argumentée avant le transfert.'); return; }
      const text = `${def.title}\n${def.summary(state)}\nInterprétation : ${state.interpretation || '—'}\nDécision : ${state.decision}`;
      const prev = LAB.getField('outil_' + def.id);
      if (prev && prev !== text && !confirm('Remplacer la synthèse déjà transférée au dossier ?')) return;
      LAB.setField('outil_' + def.id, text); alert(`Synthèse transférée au dossier (${def.dossier}).`); markDone();
    }, ''));
    if (def.reset !== false) bar.append(btn('Vider l’outil', () => { if (!confirm('Effacer toutes les saisies de cet outil ?')) return; LAB.setField(key, ''); location.hash = def.id; location.reload(); }));
    sec.append(bar);
    refresh();
    return sec;
  }

  const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

  /* ---------- PESTEL ---------- */
  const FACTEURS = [['P', 'Politique'], ['E', 'Économique'], ['S', 'Socioculturel'], ['T', 'Technologique'], ['En', 'Environnemental'], ['L', 'Légal']];
  tool({ id: 'pestel', mission: 'MISSION 2', title: 'Analyse PESTEL', dossier: 'partie 2',
    situation: 'Avant de prévoir vos ventes, identifiez ce qui, dans l’environnement (réglementation thermique, aides à la rénovation, prix de l’énergie, pénurie de main-d’œuvre…), crée des opportunités ou des menaces pour votre activité. Chaque constat doit être daté et sourcé.',
    initial: { rows: [{ f: 'L', constat: '', source: '', effet: 'opp', force: 2 }] },
    render(body, st, refresh) {
      body.append(rowsEditor(st.rows, [{ k: 'f', label: 'Facteur', type: 'select', options: FACTEURS }, { k: 'constat', label: 'Constat' }, { k: 'source', label: 'Source et date' },
        { k: 'effet', label: 'Effet', type: 'select', options: [['opp', 'Opportunité'], ['men', 'Menace']] }, { k: 'force', label: 'Intensité (1-3)', type: 'num', min: 1, max: 3 }],
        { f: 'E', constat: '', source: '', effet: 'opp', force: 2 }, refresh));
    },
    read(st) {
      const rows = st.rows.filter(r => r.constat), out = [];
      const sansSource = rows.filter(r => !String(r.source).trim()).length;
      const score = k => rows.filter(r => r.effet === k).reduce((s, r) => s + num(r.force), 0);
      out.push(el('p', `${rows.length} constat(s) · opportunités : ${score('opp')} points · menaces : ${score('men')} points.`));
      const manquants = FACTEURS.filter(([k]) => !rows.some(r => r.f === k)).map(([, t]) => t);
      if (manquants.length) out.push(el('p', `Facteurs non renseignés : ${manquants.join(', ')}.`, 'warning'));
      if (sansSource) out.push(el('p', `${sansSource} constat(s) sans source datée : à compléter avant le dossier.`, 'warning'));
      const top = [...rows].sort((a, b) => num(b.force) - num(a.force)).slice(0, 3);
      if (top.length) out.push(el('p', 'Facteurs les plus forts : ' + top.map(r => `${r.constat} (${r.effet === 'opp' ? 'opportunité' : 'menace'})`).join(' ; ')));
      return out;
    },
    summary: st => st.rows.filter(r => r.constat).map(r => `- ${FACTEURS.find(f => f[0] === r.f)?.[1]} : ${r.constat} [${r.effet === 'opp' ? 'opportunité' : 'menace'} ${r.force}/3] (${r.source || 'source à préciser'})`).join('\n'),
  });

  /* ---------- Porter ---------- */
  const FORCES = [['rivalite', 'Rivalité entre concurrents', 'Rivalité'], ['entrants', 'Menace de nouveaux entrants', 'Nouveaux entrants'], ['substituts', 'Menace des substituts', 'Substituts'], ['clients', 'Pouvoir des clients', 'Clients'], ['fournisseurs', 'Pouvoir des fournisseurs', 'Fournisseurs']];
  tool({ id: 'porter', mission: 'MISSION 2', title: 'Cinq forces de Porter', dossier: 'partie 2',
    situation: 'Votre secteur est-il attractif ? Évaluez chaque force de 1 (faible) à 5 (forte) en vous appuyant sur des faits : nombre d’artisans sur la zone, poids des négoces de matériaux, autoconstruction, plateformes de mise en relation…',
    initial: { forces: Object.fromEntries(FORCES.map(([k]) => [k, { note: 3, preuve: '' }])) },
    render(body, st, refresh) {
      const g = el('div', undefined, 'grid');
      FORCES.forEach(([k, t]) => {
        const w = el('div', undefined, 'card'), id = uid('p'), l = el('label', t), r = el('input'), v = el('output', String(st.forces[k].note));
        l.htmlFor = id; r.id = id; r.type = 'range'; r.min = 1; r.max = 5; r.value = st.forces[k].note; r.oninput = () => { st.forces[k].note = Number(r.value); v.textContent = r.value; refresh(); };
        w.append(l, r, v, textarea('Faits observés', st.forces[k].preuve, x => { st.forces[k].preuve = x; refresh(); })); g.append(w);
      });
      body.append(g);
    },
    read(st) {
      const notes = FORCES.map(([k]) => num(st.forces[k].note)), moy = notes.reduce((a, b) => a + b, 0) / notes.length;
      const fig = CHARTS.radar({ title: 'Intensité des cinq forces', axes: FORCES.map(([k, , court]) => ({ nom: court, valeur: num(st.forces[k].note) })) });
      const forte = FORCES.filter(([k]) => st.forces[k].note >= 4).map(([, t]) => t.toLowerCase());
      return [fig, el('p', `Intensité moyenne : ${moy.toFixed(1)}/5 → secteur ${moy >= 3.5 ? 'peu attractif : il faudra une différenciation nette' : moy >= 2.5 ? 'moyennement attractif' : 'attractif'}.` + (forte.length ? ` Forces dominantes : ${forte.join(', ')}.` : ''))];
    },
    summary: st => FORCES.map(([k, t]) => `- ${t} : ${st.forces[k].note}/5 — ${st.forces[k].preuve || 'faits à préciser'}`).join('\n'),
  });

  /* ---------- SWOT + TOWS ---------- */
  tool({ id: 'swot', mission: 'MISSION 2', title: 'SWOT et matrice TOWS', dossier: 'partie 2',
    situation: 'Croisez vos forces et faiblesses internes avec les opportunités et menaces externes (reprenez votre PESTEL et vos cinq forces). La matrice TOWS transforme le diagnostic en options stratégiques.',
    initial: { S: '', W: '', O: '', T: '', SO: '', ST: '', WO: '', WT: '' },
    render(body, st, refresh) {
      const g = el('div', undefined, 'grid');
      [['S', 'Forces (internes)', 'Compétences, qualifications, réseau compagnonnique, matériel…'], ['W', 'Faiblesses (internes)', 'Notoriété, trésorerie, temps commercial…'],
        ['O', 'Opportunités (externes)', 'Une par ligne'], ['T', 'Menaces (externes)', 'Une par ligne']].forEach(([k, t, h]) => g.append(textarea(t, st[k], v => { st[k] = v; refresh(); }, h)));
      body.append(g, el('h3', 'Matrice TOWS : options stratégiques'));
      const g2 = el('div', undefined, 'grid');
      [['SO', 'S × O : utiliser une force pour saisir une opportunité'], ['ST', 'S × T : utiliser une force pour parer une menace'], ['WO', 'W × O : corriger une faiblesse grâce à une opportunité'], ['WT', 'W × T : limiter faiblesses et menaces (défense)']]
        .forEach(([k, t]) => g2.append(textarea(t, st[k], v => { st[k] = v; refresh(); })));
      body.append(g2);
    },
    read(st) {
      const n = k => lines(st[k]).length;
      const out = [el('p', `Diagnostic : ${n('S')} forces, ${n('W')} faiblesses, ${n('O')} opportunités, ${n('T')} menaces. Options TOWS : ${n('SO') + n('ST') + n('WO') + n('WT')}.`)];
      if (!n('SO') && !n('ST') && !n('WO') && !n('WT')) out.push(el('p', 'Le SWOT n’est utile que s’il débouche sur des options : complétez la matrice TOWS.', 'warning'));
      const pestel = LAB.getJSON('tool_pestel', null);
      if (pestel?.rows?.some(r => r.constat) && !n('O') && !n('T')) out.push(el('p', 'Votre PESTEL contient des constats : reprenez-les dans les opportunités et menaces.', 'warning'));
      return out;
    },
    summary: st => ['S', 'W', 'O', 'T', 'SO', 'ST', 'WO', 'WT'].map(k => `${k} : ${lines(st[k]).join(' ; ') || '—'}`).join('\n'),
  });

  /* ---------- Étude de marché, concurrence, positionnement ---------- */
  tool({ id: 'positionnement', mission: 'MISSION 2', title: 'Concurrence et comparateur de positionnements', dossier: 'partie 2',
    situation: 'Relevez au moins trois concurrents comparables sur votre zone (prix constatés sur devis, avis clients, spécialités, délais). Placez-les sur la carte prix × niveau de prestation et choisissez une position défendable.',
    initial: { zone: '', clientsPotentiels: '', partVisee: '', rows: [{ nom: 'Mon entreprise', moi: 'oui', prix: 3, gamme: 3, delai: '', force: '', source: '' }, { nom: 'Concurrent A', moi: 'non', prix: 2, gamme: 2, delai: '', force: '', source: '' }] },
    render(body, st, refresh) {
      const g = el('div', undefined, 'grid compact');
      [['zone', 'Zone de chalandise'], ['clientsPotentiels', 'Clients potentiels sur la zone (nombre, source)'], ['partVisee', 'Part de marché visée et justification']].forEach(([k, t]) => {
        const w = el('div'), id = uid('m'), l = el('label', t), i = el('input'); l.htmlFor = id; i.id = id; i.value = st[k]; i.oninput = () => { st[k] = i.value; refresh(); }; w.append(l, i); g.append(w);
      });
      body.append(g, rowsEditor(st.rows, [{ k: 'nom', label: 'Entreprise' }, { k: 'moi', label: 'Mon projet ?', type: 'select', options: [['non', 'Non'], ['oui', 'Oui']] },
        { k: 'prix', label: 'Niveau de prix (1-5)', type: 'num', min: 1, max: 5 }, { k: 'gamme', label: 'Niveau de prestation (1-5)', type: 'num', min: 1, max: 5 },
        { k: 'delai', label: 'Délai d’intervention' }, { k: 'force', label: 'Point fort' }, { k: 'source', label: 'Source (date)' }], { nom: '', moi: 'non', prix: 3, gamme: 3, delai: '', force: '', source: '' }, refresh));
    },
    read(st) {
      const rows = st.rows.filter(r => r.nom), conc = rows.filter(r => r.moi !== 'oui'), moi = rows.find(r => r.moi === 'oui');
      const out = [CHARTS.scatter({ title: 'Carte de positionnement', xLabel: 'Niveau de prix →', yLabel: 'Niveau de prestation →', points: rows.map(r => ({ nom: r.nom, x: num(r.prix) || 1, y: num(r.gamme) || 1, moi: r.moi === 'oui' })) })];
      if (conc.length < 3) out.push(el('p', `${conc.length} concurrent(s) renseigné(s) : il en faut au moins trois.`, 'warning'));
      if (moi) {
        const proches = conc.filter(c => Math.abs(num(c.prix) - num(moi.prix)) <= 1 && Math.abs(num(c.gamme) - num(moi.gamme)) <= 1);
        out.push(el('p', proches.length ? `Position proche de : ${proches.map(c => c.nom).join(', ')}. Quelle différence le client percevra-t-il ?` : 'Votre position est distincte de celle des concurrents relevés. Vérifiez qu’elle correspond à une demande réelle.'));
        if (num(moi.prix) - num(moi.gamme) >= 2) out.push(el('p', 'Prix élevé pour un niveau de prestation moyen : positionnement difficile à défendre.', 'warning'));
      }
      return out;
    },
    summary: st => [`Zone : ${st.zone || '—'} ; clients potentiels : ${st.clientsPotentiels || '—'} ; part visée : ${st.partVisee || '—'}`,
      ...st.rows.filter(r => r.nom).map(r => `- ${r.nom}${r.moi === 'oui' ? ' (mon projet)' : ''} : prix ${r.prix}/5, prestation ${r.gamme}/5, délai ${r.delai || '—'}, point fort ${r.force || '—'} (${r.source || 'source à préciser'})`)].join('\n'),
  });

  /* ---------- Business Model Canvas graphique ---------- */
  const BMC = [['partenaires', 'Partenaires clés', 'Négoces, sous-traitants, architectes, réseau…'], ['activites', 'Activités clés', 'Métrés, devis, chantiers, SAV…'], ['ressources', 'Ressources clés', 'Compétences, atelier, véhicule, qualifications'],
    ['valeur', 'Proposition de valeur', 'Quel problème résolvez-vous, mieux que les autres ?'], ['relation', 'Relation client', 'Visite, devis détaillé, suivi, garantie'], ['canaux', 'Canaux', 'Bouche-à-oreille, site, prescripteurs'],
    ['segments', 'Segments de clients', 'Particuliers, bailleurs, collectivités…'], ['couts', 'Structure de coûts', 'Main-d’œuvre, matériaux, véhicule, assurances'], ['revenus', 'Sources de revenus', 'Chantiers au forfait, régie, entretien']];
  tool({ id: 'bmc', mission: 'MISSION 3', title: 'Business Model Canvas', dossier: 'partie 3',
    situation: 'Représentez votre modèle économique sur une page. Chaque bloc doit être cohérent avec les autres : un segment = un canal = une relation = une source de revenus. Le canevas est imprimé dans le dossier.',
    initial: Object.fromEntries(BMC.map(([k]) => [k, ''])),
    render(body, st, refresh) {
      const g = el('div', undefined, 'bmc');
      BMC.forEach(([k, t, h]) => { const c = el('div', undefined, k), id = uid('b'), l = el('label', t), ta = el('textarea'); l.htmlFor = id; ta.id = id; ta.placeholder = h; ta.value = st[k]; ta.oninput = () => { st[k] = ta.value; refresh(); };
        const h4 = el('h4'); h4.append(l); c.append(h4, ta); g.append(c); });
      body.append(g);
    },
    read(st) {
      const vides = BMC.filter(([k]) => !st[k].trim()).map(([, t]) => t);
      const out = [el('p', vides.length ? `Blocs à compléter : ${vides.join(', ')}.` : 'Les neuf blocs sont renseignés.')];
      if (lines(st.segments).length > 3) out.push(el('p', 'Plus de trois segments : votre offre risque d’être dispersée. Lequel est prioritaire ?', 'warning'));
      if (st.valeur && st.valeur.length < 40) out.push(el('p', 'Proposition de valeur très courte : précisez le bénéfice client et la preuve.', 'warning'));
      return out;
    },
    summary: st => BMC.map(([k, t]) => `${t} : ${lines(st[k]).join(' ; ') || '—'}`).join('\n'),
  });

  /* ---------- Matrice multicritères ---------- */
  tool({ id: 'multicriteres', mission: 'MISSION 1', title: 'Matrice de choix multicritères', dossier: 'partie 1',
    situation: 'Vous hésitez entre plusieurs options (deux idées de projet, deux statuts, deux cibles de reprise, deux fournisseurs…). Pondérez vos critères puis notez chaque option de 1 à 5.',
    initial: { options: ['Option A', 'Option B'], criteres: [{ nom: 'Rentabilité attendue', poids: 3, notes: [3, 3] }, { nom: 'Risque (5 = faible)', poids: 2, notes: [3, 3] }, { nom: 'Adéquation à mes compétences', poids: 2, notes: [3, 3] }] },
    render(body, st, refresh) {
      const draw = () => {
        body.replaceChildren();
        const t = el('table', undefined, 'edit-table'), h = el('tr'); h.append(el('th', 'Critère'), el('th', 'Poids (1-5)'));
        st.options.forEach((o, j) => { const th = el('th'), i = el('input'); i.value = o; i.setAttribute('aria-label', `Nom de l’option ${j + 1}`); i.oninput = () => { st.options[j] = i.value; refresh(); }; th.append(i); h.append(th); });
        h.append(el('th', '')); const thead = el('thead'); thead.append(h); t.append(thead); const tb = el('tbody');
        st.criteres.forEach((c, r) => {
          const tr = el('tr'), mk = (val, set, label, numeric = true) => { const td = el('td'), i = el('input'); if (numeric) { i.type = 'number'; i.min = 1; i.max = 5; } i.value = val; i.setAttribute('aria-label', label); i.oninput = () => { set(numeric ? Number(i.value) : i.value); refresh(); }; td.append(i); return td; };
          tr.append(mk(c.nom, v => (c.nom = v), `Critère ${r + 1}`, false), mk(c.poids, v => (c.poids = v), `Poids du critère ${r + 1}`));
          st.options.forEach((o, j) => tr.append(mk(c.notes[j] ?? 3, v => (c.notes[j] = v), `Note de ${o} pour ${c.nom}`)));
          const td = el('td'); td.append(btn('Supprimer', () => { st.criteres.splice(r, 1); draw(); refresh(); })); tr.append(td); tb.append(tr);
        });
        t.append(tb); const w = el('div', undefined, 'table-wrap'); w.append(t);
        const bar = el('div', undefined, 'toolbar');
        bar.append(btn('Ajouter un critère', () => { st.criteres.push({ nom: '', poids: 1, notes: st.options.map(() => 3) }); draw(); refresh(); }),
          btn('Ajouter une option', () => { if (st.options.length >= 5) return; st.options.push('Option ' + String.fromCharCode(65 + st.options.length)); st.criteres.forEach(c => c.notes.push(3)); draw(); refresh(); }),
          btn('Retirer la dernière option', () => { if (st.options.length <= 2) return; st.options.pop(); st.criteres.forEach(c => c.notes.pop()); draw(); refresh(); }));
        body.append(w, bar);
      };
      draw();
    },
    read(st) {
      const poids = st.criteres.reduce((s, c) => s + num(c.poids), 0) || 1;
      const scores = st.options.map((o, j) => ({ o, s: st.criteres.reduce((s, c) => s + num(c.poids) * num(c.notes[j]), 0) / poids }));
      const tri = [...scores].sort((a, b) => b.s - a.s);
      const out = [CHARTS.bars({ title: 'Score pondéré sur 5', categories: scores.map(x => x.o), series: [{ nom: 'Score', valeurs: scores.map(x => x.s) }], format: v => v.toFixed(1), height: 220 }),
        el('p', `Classement : ${tri.map(x => `${x.o} (${x.s.toFixed(2)}/5)`).join(' > ')}.`)];
      if (tri.length > 1 && tri[0].s - tri[1].s < 0.25) out.push(el('p', 'Écart très faible : le choix dépend surtout des pondérations. Testez une autre pondération avant de décider.', 'warning'));
      return out;
    },
    summary(st) { const poids = st.criteres.reduce((s, c) => s + num(c.poids), 0) || 1; return st.options.map((o, j) => `- ${o} : ${(st.criteres.reduce((s, c) => s + num(c.poids) * num(c.notes[j]), 0) / poids).toFixed(2)}/5`).join('\n') + '\nCritères (poids) : ' + st.criteres.map(c => `${c.nom} (${c.poids})`).join(', '); },
  });

  /* ---------- Répartition des responsabilités entre associés ---------- */
  tool({ id: 'associes', mission: 'MISSION 4', title: 'Répartition des responsabilités entre associés', dossier: 'partie 4',
    situation: 'En équipe, chaque domaine doit avoir un seul responsable. Précisez aussi les apports et le temps consacré : ils fondent la répartition du capital et le pacte d’associés.',
    initial: { membres: [{ nom: 'Associé 1', apport: 12000, temps: 100 }, { nom: 'Associé 2', apport: 12000, temps: 100 }],
      domaines: [{ d: 'Commercial et devis', resp: 'Associé 1', appui: '' }, { d: 'Conduite des chantiers', resp: 'Associé 2', appui: '' }, { d: 'Achats et fournisseurs', resp: '', appui: '' }, { d: 'Gestion, trésorerie, administratif', resp: '', appui: '' }, { d: 'Sécurité et qualité', resp: '', appui: '' }] },
    render(body, st, refresh) {
      body.append(el('h3', 'Associés'), rowsEditor(st.membres, [{ k: 'nom', label: 'Nom' }, { k: 'apport', label: 'Apport (€)', type: 'num', min: 0 }, { k: 'temps', label: 'Temps consacré (%)', type: 'num', min: 0, max: 100 }], { nom: '', apport: 0, temps: 100 }, refresh),
        el('h3', 'Domaines de responsabilité'), rowsEditor(st.domaines, [{ k: 'd', label: 'Domaine' }, { k: 'resp', label: 'Responsable (un seul nom)' }, { k: 'appui', label: 'En appui' }], { d: '', resp: '', appui: '' }, refresh));
    },
    read(st) {
      const total = st.membres.reduce((s, m) => s + num(m.apport), 0), noms = st.membres.map(m => m.nom.trim()).filter(Boolean);
      const out = [el('p', 'Répartition des apports : ' + (total ? st.membres.map(m => `${m.nom} ${(100 * num(m.apport) / total).toFixed(0)} %`).join(', ') : 'aucun apport saisi') + ` (total ${eur(total)}).`)];
      const sansResp = st.domaines.filter(d => d.d && !d.resp.trim()).map(d => d.d);
      const inconnus = st.domaines.filter(d => d.resp.trim() && !noms.includes(d.resp.trim())).map(d => d.d);
      if (sansResp.length) out.push(el('p', `Domaines sans responsable : ${sansResp.join(', ')}.`, 'warning'));
      if (inconnus.length) out.push(el('p', `Responsable inconnu (nom différent de la liste des associés) pour : ${inconnus.join(', ')}.`, 'warning'));
      const charge = noms.map(n => [n, st.domaines.filter(d => d.resp.trim() === n).length]);
      out.push(el('p', 'Domaines par associé : ' + charge.map(([n, c]) => `${n} ${c}`).join(', ') + '.'));
      return out;
    },
    summary: st => ['Associés : ' + st.membres.map(m => `${m.nom} (apport ${eur(num(m.apport))}, ${m.temps} %)`).join(' ; '), ...st.domaines.filter(d => d.d).map(d => `- ${d.d} : ${d.resp || 'à attribuer'}${d.appui ? ' (appui ' + d.appui + ')' : ''}`)].join('\n'),
  });

  /* ---------- Matrice des risques ---------- */
  tool({ id: 'risques', mission: 'MISSION 4', title: 'Matrice des risques', dossier: 'partie 4',
    situation: 'Listez au moins cinq risques (impayé, accident de chantier, sinistre décennal, dépendance à un client, départ d’un associé, hausse des matériaux…). Évaluez probabilité et impact de 1 à 4, puis prévoyez une mesure et un responsable.',
    initial: { rows: [{ nom: 'Impayé d’un client', p: 2, i: 3, mesure: 'Acompte 30 %, vérification de solvabilité', resp: '', echeance: '' }] },
    render(body, st, refresh) {
      body.append(rowsEditor(st.rows, [{ k: 'nom', label: 'Risque' }, { k: 'p', label: 'Probabilité (1-4)', type: 'num', min: 1, max: 4 }, { k: 'i', label: 'Impact (1-4)', type: 'num', min: 1, max: 4 },
        { k: 'mesure', label: 'Mesure de prévention ou de réduction' }, { k: 'resp', label: 'Responsable' }, { k: 'echeance', label: 'Échéance' }], { nom: '', p: 2, i: 2, mesure: '', resp: '', echeance: '' }, refresh));
    },
    read(st) {
      const rows = st.rows.filter(r => r.nom).map((r, n) => ({ ...r, n: n + 1, c: num(r.p) * num(r.i) }));
      const out = [CHARTS.heatmap({ title: 'Matrice probabilité × impact', items: rows.map(r => ({ n: r.n, nom: r.nom, p: r.p, i: r.i })) })];
      const crit = rows.filter(r => r.c >= 9).sort((a, b) => b.c - a.c);
      out.push(el('p', `${rows.length} risque(s) ; ${crit.length} critique(s) (criticité ≥ 9)` + (crit.length ? ` : ${crit.map(r => `${r.n}. ${r.nom} (${r.c})`).join(', ')}.` : '.')));
      if (rows.length < 5) out.push(el('p', 'Identifiez au moins cinq risques.', 'warning'));
      const sansMesure = rows.filter(r => !String(r.mesure).trim()); if (sansMesure.length) out.push(el('p', `Risques sans mesure : ${sansMesure.map(r => r.nom).join(', ')}.`, 'warning'));
      return out;
    },
    summary: st => st.rows.filter(r => r.nom).map((r, n) => `${n + 1}. ${r.nom} — P${r.p} × I${r.i} = ${num(r.p) * num(r.i)} ; mesure : ${r.mesure || '—'} ; responsable : ${r.resp || '—'} ; échéance : ${r.echeance || '—'}`).join('\n'),
  });

  /* ---------- Plan d'action à 100 jours ---------- */
  tool({ id: 'plan100', mission: 'MISSION 6', title: 'Plan d’action à 100 jours', dossier: 'partie 6',
    situation: 'Que faites-vous entre le jour de l’immatriculation (ou de la reprise) et le centième jour ? Répartissez les actions sur trois jalons, avec un responsable et un indicateur de réussite.',
    initial: { rows: [{ jalon: 'J30', action: 'Souscrire les assurances et ouvrir le compte bancaire professionnel', resp: '', indicateur: 'Attestations reçues', statut: 'a' }] },
    render(body, st, refresh) {
      body.append(rowsEditor(st.rows, [{ k: 'jalon', label: 'Jalon', type: 'select', options: [['J30', 'J+30'], ['J60', 'J+60'], ['J100', 'J+100']] }, { k: 'action', label: 'Action' }, { k: 'resp', label: 'Responsable' },
        { k: 'indicateur', label: 'Indicateur de réussite' }, { k: 'statut', label: 'Statut', type: 'select', options: [['a', 'À faire'], ['c', 'En cours'], ['f', 'Fait']] }], { jalon: 'J30', action: '', resp: '', indicateur: '', statut: 'a' }, refresh));
    },
    read(st) {
      const rows = st.rows.filter(r => r.action), by = j => rows.filter(r => r.jalon === j).length;
      const out = [el('p', `Actions : J+30 ${by('J30')}, J+60 ${by('J60')}, J+100 ${by('J100')} ; ${rows.filter(r => r.statut === 'f').length} faite(s).`)];
      if (['J30', 'J60', 'J100'].some(j => !by(j))) out.push(el('p', 'Chaque jalon doit comporter au moins une action.', 'warning'));
      const sansInd = rows.filter(r => !r.indicateur.trim()).length; if (sansInd) out.push(el('p', `${sansInd} action(s) sans indicateur mesurable.`, 'warning'));
      if (LAB.read().fields.nature === 'reprise' && !rows.some(r => /cédant|salarié|client/i.test(r.action))) out.push(el('p', 'Reprise : prévoyez la transition avec le cédant, les salariés et les clients clés.', 'warning'));
      return out;
    },
    summary: st => ['J30', 'J60', 'J100'].map(j => `${j.replace('J', 'J+')} : ` + (st.rows.filter(r => r.jalon === j && r.action).map(r => `${r.action} (${r.resp || 'resp. ?'} ; ${r.indicateur || 'indicateur ?'})`).join(' ; ') || '—')).join('\n'),
  });

  /* ---------- Montage de la page ---------- */
  const nav = $('toolnav'), root = $('tools');
  function markDone() { nav.querySelectorAll('a').forEach(a => a.classList.toggle('done', !!LAB.getField('outil_' + a.dataset.id))); }
  for (const def of TOOLS) {
    const a = el('a', def.title); a.href = '#' + def.id; a.dataset.id = def.id; nav.append(a);
    root.append(mountTool(def));
  }
  markDone();
  window.TOOLS = TOOLS;
})();
