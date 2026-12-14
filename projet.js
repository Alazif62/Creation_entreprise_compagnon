/* projet.js — Espace projet : plusieurs projets, identification, progression, alertes, journal, contributions, bibliothèque des preuves. */
(() => {
  'use strict';
  const { LAB } = window;
  const $ = id => document.getElementById(id);
  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined) n.textContent = txt; if (cls) n.className = cls; return n; };
  const btn = (txt, fn, cls = 'secondary') => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const F = () => LAB.read().fields;
  const MISSIONS = ['Faire émerger un projet crédible', 'Prouver l’existence d’un marché', 'Construire une offre rentable', 'Sécuriser le projet et les associés', 'Tester la viabilité et le financement', 'Décider et préparer la soutenance'];
  const OUTILS = [['pestel', 'PESTEL'], ['porter', 'Cinq forces'], ['swot', 'SWOT/TOWS'], ['positionnement', 'Concurrence'], ['bmc', 'BMC'], ['multicriteres', 'Multicritères'], ['risques', 'Risques'], ['plan100', 'Plan 100 jours'], ['finances', 'Laboratoire financier'], ['jeu', 'Serious game']];
  const CRITERES = ['Travail fourni — motivation', 'Travail fourni — autonomie et organisation', 'Travail fourni — compétences', 'Travail fourni — résultats',
    'Dossier — illustration', 'Dossier — pertinence de l’analyse', 'Dossier — contenu scientifique et technique', 'Dossier — réflexion et conclusion', 'Dossier — valeur technique des documents',
    'Soutenance — supports', 'Soutenance — réactivité aux questions'];
  const TYPES = ['Devis', 'Compte rendu d’entretien', 'Source datée (statistique, article)', 'Calcul ou tableau', 'Photo ou plan', 'Document juridique', 'Courriel ou courrier', 'Autre'];

  /* ---------- Projets ---------- */
  function renderProjects() {
    const root = $('projets'); root.replaceChildren();
    const cards = el('div', undefined, 'cards');
    LAB.listProjects().forEach(p => {
      const c = el('div', undefined, 'card' + (p.actif ? ' actif' : ''));
      const f = p.data?.fields || {};
      c.append(el('strong', p.nom), el('p', `${f.nature === 'reprise' ? 'Reprise' : 'Création'} · ${f.organisation === 'groupe' ? 'en équipe' : 'individuel'}`, 'hint'));
      if (p.actif) c.append(el('p', 'Projet ouvert', 'tag'));
      else {
        if (p.maj) c.append(el('p', 'Mis de côté le ' + new Date(p.maj).toLocaleDateString('fr-FR'), 'hint'));
        const bar = el('div', undefined, 'toolbar');
        bar.append(btn('Ouvrir ce projet', () => { LAB.switchTo(p.id); location.reload(); }, ''),
          btn('Supprimer', () => { if (confirm(`Supprimer définitivement « ${p.nom} » de cet ordinateur ?`)) { LAB.deleteProject(p.id); renderProjects(); } }));
        c.append(bar);
      }
      cards.append(c);
    });
    const bar = el('div', undefined, 'toolbar');
    bar.append(btn('Nouveau projet', () => { const nom = prompt('Intitulé du nouveau projet :', ''); if (nom === null) return; LAB.createProject(nom.trim()); location.reload(); }, ''));
    const lab = el('label', 'Importer un fichier JSON comme nouveau projet', 'button secondary'); lab.htmlFor = 'importNew'; lab.style.margin = '0';
    const inp = el('input'); inp.type = 'file'; inp.id = 'importNew'; inp.accept = '.json,application/json'; inp.hidden = true;
    inp.onchange = async e => {
      try {
        const d = JSON.parse(await e.target.files[0].text());
        if (d.version !== 2 || !d.fields || typeof d.fields !== 'object' || Array.isArray(d.fields)) throw Error();
        const fields = Object.fromEntries(Object.entries(d.fields).filter(([, v]) => typeof v === 'string'));
        const slides = {}; for (const [k, v] of Object.entries(d.slides || {})) if (v && typeof v === 'object') slides[k] = { body: String(v.body || ''), notes: String(v.notes || '') };
        LAB.stashActive();
        delete fields._projet_id;
        LAB.write({ version: 2, fields, slides }); LAB.activeId(); LAB.markExported();
        location.reload();
      } catch { alert('Fichier JSON invalide ou incompatible.'); } finally { e.target.value = ''; }
    };
    bar.append(lab, inp);
    root.append(cards, bar);
  }

  /* ---------- Identification ---------- */
  function renderIdentite() {
    const f = F();
    for (const id of ['titre', 'formation', 'date']) { const i = $('id-' + id); i.value = f[id] || ''; i.oninput = () => LAB.setField(id, i.value); }
    for (const id of ['nature', 'organisation']) { const s = $('id-' + id); s.value = f[id] || ''; s.onchange = () => { LAB.setField(id, s.value); renderAll(); }; }
    const membres = LAB.getJSON('membres', null) || (f.nom ? f.nom.split(/\s*[,;]\s*/).filter(Boolean).map(n => ({ nom: n, role: '' })) : [{ nom: '', role: '' }]);
    const box = $('membres'); box.replaceChildren();
    const sync = () => { LAB.setJSON('membres', membres); LAB.setField('nom', membres.map(m => m.nom).filter(Boolean).join(', ')); renderContrib(); renderAlerts(); };
    membres.forEach((m, i) => {
      const row = el('div', undefined, 'grid compact');
      for (const [k, label] of [['nom', `Membre ${i + 1} : nom et prénom`], ['role', 'Rôle principal']]) {
        const w = el('div'), id = `membre-${i}-${k}`, l = el('label', label), inp = el('input'); l.htmlFor = id; inp.id = id; inp.value = m[k] || ''; inp.oninput = () => { m[k] = inp.value; sync(); }; w.append(l, inp); row.append(w);
      }
      const w = el('div'); w.append(el('label', ' '), btn('Retirer', () => { membres.splice(i, 1); sync(); renderIdentite(); })); row.append(w);
      box.append(row);
    });
    box.append(btn('Ajouter un membre', () => { membres.push({ nom: '', role: '' }); sync(); renderIdentite(); }));
  }

  /* ---------- Progression et alertes ---------- */
  function progression() {
    const f = F(), mode = f.nature === 'reprise' ? 'reprise' : 'creation';
    const missions = MISSIONS.map((t, i) => {
      const parts = ['facts', 'decision', 'proof', 'author'].filter(k => (f[`mission_${mode}_${i + 1}_${k}`] || '').trim()).length;
      return { t, n: i + 1, parts, transfert: !!(f[`preuve_mission_${mode}_${i + 1}`] || '').trim() };
    });
    const outils = OUTILS.map(([k, t]) => ({ k, t, fait: !!(f['outil_' + k] || '').trim() }));
    return { missions, outils, mode };
  }
  function renderProgress() {
    const { missions, outils } = progression(), root = $('progression'); root.replaceChildren();
    const cards = el('div', undefined, 'cards');
    missions.forEach(m => {
      const c = el('a', undefined, 'card'); c.href = `missions.html#mission${m.n}`; c.style.textDecoration = 'none';
      const pct = m.parts / 4; const bar = el('div', undefined, 'mini-progress'), s = el('span'); s.style.width = `${pct * 100}%`; bar.append(s);
      c.append(el('strong', `Mission ${m.n}`), el('p', m.t), bar, el('small', `${m.parts}/4 rubriques${m.transfert ? ' · transférée au dossier ✔' : ''}`)); cards.append(c);
    });
    root.append(cards, el('h3', 'Outils et laboratoires'));
    const ul = el('p'); outils.forEach(o => { const a = el('a', `${o.fait ? '✔' : '○'} ${o.t}`); a.href = o.k === 'finances' ? 'finances.html' : o.k === 'jeu' ? 'jeu.html' : `outils.html#${o.k}`; a.style.marginRight = '14px'; ul.append(a); });
    root.append(ul);
  }
  function alerts() {
    const f = F(), out = [], { missions, outils } = progression(), m = LAB.meta();
    missions.filter(x => x.parts < 4).forEach(x => out.push([`Mission ${x.n} incomplète (${x.parts}/4 rubriques).`, `missions.html#mission${x.n}`]));
    missions.filter(x => x.parts === 4 && !x.transfert).forEach(x => out.push([`Mission ${x.n} complète mais non transférée au dossier.`, `missions.html#mission${x.n}`]));
    outils.filter(o => !o.fait).forEach(o => out.push([`${o.t} : aucune synthèse transférée au dossier.`, o.k === 'finances' ? 'finances.html' : o.k === 'jeu' ? 'jeu.html' : `outils.html#${o.k}`]));
    if (!f.titre) out.push(['Intitulé du projet manquant.', '#identification']);
    if (f.organisation === 'groupe' && !(LAB.getJSON('membres', []).filter(x => x.nom).length >= 2)) out.push(['Projet en équipe : indiquez au moins deux membres.', '#identification']);
    if (f.organisation === 'groupe') { const j = LAB.getJSON('journal_entries', []); const noms = LAB.getJSON('membres', []).map(x => x.nom).filter(Boolean); noms.filter(n => !j.some(e => e.auteur === n)).forEach(n => out.push([`Aucune contribution enregistrée pour ${n} dans le journal.`, '#journal'])); }
    if (LAB.getJSON('preuves_lib', []).length < 6) out.push(['Moins de six preuves référencées dans la bibliothèque.', '#preuves']);
    if (!m.lastExport) out.push(['Aucune sauvegarde JSON exportée pour ce projet.', null]);
    else if (Date.now() - m.lastExport > 7 * 864e5) out.push(['Dernière sauvegarde JSON il y a plus de 7 jours.', null]);
    if (f.date) { const j = Math.ceil((new Date(f.date) - Date.now()) / 864e5); if (j >= 0 && j <= 21) out.push([`Soutenance dans ${j} jour(s) : préparez le support oral et entraînez-vous aux questions du jury.`, 'soutenance.html']); }
    const filled = Object.values(LAB.read().slides || {}).filter(s => s.body && s.body.trim()).length; if (filled < 10) out.push([`Support oral : ${filled}/10 diapositives rédigées.`, 'soutenance.html']);
    return out;
  }
  function renderAlerts() {
    const list = alerts(), root = $('alertes'); root.replaceChildren();
    root.append(el('p', list.length ? `${list.length} point(s) à traiter.` : 'Aucun élément manquant détecté (cela ne remplace pas la relecture de l’enseignant).', list.length ? 'verdict alerte' : 'verdict ok'));
    const ul = el('ul', undefined, 'alerts');
    list.forEach(([t, href]) => { const li = el('li'); if (href) { const a = el('a', t); a.href = href; li.append(a); } else li.append(t); ul.append(li); });
    root.append(ul);
  }

  /* ---------- Journal de bord ---------- */
  function tableEditor(key, cols, blank, after) {
    const rows = LAB.getJSON(key, []);
    const save = () => { LAB.setJSON(key, rows); after?.(); };
    const wrap = el('div', undefined, 'table-wrap'), t = el('table', undefined, 'edit-table'), hr = el('tr');
    cols.forEach(c => hr.append(el('th', c.label))); hr.append(el('th', ''));
    const th = el('thead'); th.append(hr); const tb = el('tbody'); t.append(th, tb);
    const draw = () => {
      tb.replaceChildren();
      rows.forEach((r, i) => {
        const tr = el('tr');
        cols.forEach(c => {
          const td = el('td'); let inp;
          if (c.options) { inp = el('select'); ['', ...c.options()].forEach(o => { const op = el('option', o || '—'); op.value = o; inp.append(op); }); }
          else { inp = el('input'); inp.type = c.type || 'text'; }
          inp.value = r[c.k] ?? ''; inp.setAttribute('aria-label', `${c.label} — ligne ${i + 1}`);
          inp.oninput = inp.onchange = () => { r[c.k] = inp.value; save(); }; td.append(inp); tr.append(td);
        });
        const td = el('td'); td.append(btn('Supprimer', () => { rows.splice(i, 1); save(); draw(); })); tr.append(td); tb.append(tr);
      });
    };
    draw(); wrap.append(t, btn('Ajouter une ligne', () => { rows.push(blank()); save(); draw(); }));
    return { node: wrap, rows };
  }
  const today = () => new Date().toISOString().slice(0, 10);
  const memberNames = () => LAB.getJSON('membres', []).map(m => m.nom).filter(Boolean);

  function renderJournal() {
    const root = $('journal-table'); root.replaceChildren();
    const ed = tableEditor('journal_entries', [{ k: 'date', label: 'Date', type: 'date' }, { k: 'auteur', label: 'Auteur', options: memberNames }, { k: 'mission', label: 'Mission', options: () => ['1', '2', '3', '4', '5', '6', 'Transversal'] },
      { k: 'action', label: 'Action réalisée' }, { k: 'duree', label: 'Durée (h)', type: 'number' }, { k: 'resultat', label: 'Résultat ou difficulté résolue' }],
    () => ({ date: today(), auteur: memberNames()[0] || '', mission: '', action: '', duree: '', resultat: '' }), () => { renderContrib(); renderAlerts(); });
    root.append(ed.node);
    $('journalToDossier').onclick = () => {
      const rows = LAB.getJSON('journal_entries', []).filter(r => r.action);
      if (!rows.length) { alert('Le journal est vide.'); return; }
      const text = rows.sort((a, b) => String(a.date).localeCompare(String(b.date))).map(r => `${r.date || '—'} · ${r.auteur || '—'} · mission ${r.mission || '—'} · ${r.action}${r.duree ? ` (${r.duree} h)` : ''}${r.resultat ? ' → ' + r.resultat : ''}`).join('\n');
      const prev = LAB.getField('journal');
      if (prev.trim() && !confirm('Remplacer le texte actuel de la rubrique « Journal de travail » du dossier ?')) return;
      LAB.setField('journal', text + '\n\nRecul critique : ');
      alert('Journal copié dans le dossier (partie 6). Ajoutez votre recul critique.');
    };
  }
  function renderContrib() {
    const root = $('contributions'); if (!root) return; root.replaceChildren();
    const rows = LAB.getJSON('journal_entries', []), noms = memberNames();
    if (!noms.length) { root.append(el('p', 'Renseignez les membres du projet pour suivre les contributions.', 'hint')); return; }
    const t = el('table', undefined, 'num-table'), hr = el('tr'); ['Membre', 'Actions', 'Heures', 'Missions couvertes', 'Preuves déposées'].forEach(x => hr.append(el('th', x)));
    const th = el('thead'); th.append(hr); const tb = el('tbody'); t.append(th, tb);
    const preuves = LAB.getJSON('preuves_lib', []);
    noms.forEach(n => {
      const mine = rows.filter(r => r.auteur === n), h = mine.reduce((s, r) => s + (Number(r.duree) || 0), 0);
      const tr = el('tr'); tr.append(el('th', n), el('td', String(mine.length)), el('td', String(h)), el('td', [...new Set(mine.map(r => r.mission).filter(Boolean))].sort().join(', ') || '—'), el('td', String(preuves.filter(p => p.auteur === n).length))); tb.append(tr);
    });
    const total = rows.reduce((s, r) => s + (Number(r.duree) || 0), 0);
    root.append(t, el('p', total ? 'Part des heures : ' + noms.map(n => `${n} ${Math.round(100 * rows.filter(r => r.auteur === n).reduce((s, r) => s + (Number(r.duree) || 0), 0) / total)} %`).join(', ') : 'Aucune heure saisie.', 'hint'));
  }

  /* ---------- Bibliothèque des preuves ---------- */
  function renderPreuves() {
    const root = $('preuves-table'); root.replaceChildren();
    const ed = tableEditor('preuves_lib', [{ k: 'ref', label: 'Réf. annexe' }, { k: 'titre', label: 'Intitulé' }, { k: 'type', label: 'Type', options: () => TYPES }, { k: 'mission', label: 'Mission', options: () => ['1', '2', '3', '4', '5', '6'] },
      { k: 'critere', label: 'Critère USBT93 visé', options: () => CRITERES }, { k: 'date', label: 'Date', type: 'date' }, { k: 'auteur', label: 'Auteur', options: memberNames }, { k: 'lieu', label: 'Emplacement ou lien' }],
    () => ({ ref: 'A' + (LAB.getJSON('preuves_lib', []).length + 1), titre: '', type: '', mission: '', critere: '', date: today(), auteur: memberNames()[0] || '', lieu: '' }), () => { renderCriteres(); renderContrib(); renderAlerts(); });
    root.append(ed.node);
    renderCriteres();
    $('preuvesToAnnexes').onclick = () => {
      const rows = LAB.getJSON('preuves_lib', []).filter(p => p.titre);
      if (!rows.length) { alert('Aucune preuve référencée.'); return; }
      const text = rows.map(p => `${p.ref || '—'} — ${p.titre} (${p.type || 'type ?'}, mission ${p.mission || '?'}, ${p.date || 'date ?'}${p.auteur ? ', ' + p.auteur : ''})${p.lieu ? ' : ' + p.lieu : ''}`).join('\n');
      if (LAB.getField('annexes').trim() && !confirm('Remplacer la liste des annexes du dossier ?')) return;
      LAB.setField('annexes', text); alert('Liste des preuves copiée dans les annexes du dossier.');
    };
  }
  function renderCriteres() {
    const root = $('preuves-criteres'); root.replaceChildren();
    const rows = LAB.getJSON('preuves_lib', []);
    const t = el('table', undefined, 'num-table'), hr = el('tr'); ['Critère de la grille', 'Preuves'].forEach(x => hr.append(el('th', x)));
    const th = el('thead'); th.append(hr); const tb = el('tbody'); t.append(th, tb);
    CRITERES.forEach(c => { const n = rows.filter(p => p.critere === c); const tr = el('tr', undefined, n.length ? '' : 'negatif'); tr.append(el('th', c), el('td', n.length ? n.map(p => p.ref || p.titre).join(', ') : 'aucune')); tb.append(tr); });
    root.append(t);
  }

  function renderAll() { renderProjects(); renderIdentite(); renderProgress(); renderAlerts(); renderJournal(); renderContrib(); renderPreuves(); $('bloc-contrib').hidden = F().organisation !== 'groupe'; }
  renderAll();
})();
