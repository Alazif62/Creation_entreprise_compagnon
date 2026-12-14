/*
 * oral-tools.js — outils de séance pour la soutenance USBT93 :
 *  - chronomètre en deux temps (exposé + échanges, 40 min au total par défaut), mode plein écran ;
 *  - tirage au sort de questions du jury selon la configuration du projet, sans répétition,
 *    avec un temps de réponse de 90 s (décision → preuve → limite → action).
 * S'installe dans tout élément portant l'attribut data-oral-tools.
 */
(() => {
  'use strict';
  const QUESTIONS = {
    commun: [
      'Pourquoi ce marché et cette zone ? Quelles données contredisent votre hypothèse ?',
      'Comment avez-vous calculé votre prix de vente et la marge d’un chantier ?',
      'Quel est le point bas de votre trésorerie ? Que se passe-t-il si un client paie avec 60 jours de retard ?',
      'Quelles assurances, qualifications et mesures de prévention sont nécessaires ?',
      'Quel indicateur vous ferait changer de stratégie, et à partir de quel seuil ?',
      'Combien d’heures réellement facturables comptez-vous par an ? Comment l’avez-vous estimé ?',
      'Quel est votre seuil de rentabilité, en chiffre d’affaires et en nombre de chantiers ?',
      'Si les prix des matériaux augmentent de 10 %, que devient votre marge ? Que faites-vous ?',
      'Quelle est la source la plus fragile de votre étude de marché ?',
      'Qui sont vos trois concurrents principaux et pourquoi un client vous choisirait-il ?',
      'Quel statut juridique avez-vous retenu et quelle option avez-vous écartée ? Pourquoi ?',
      'Quel est le risque principal de votre projet et quelle mesure le réduit ?',
      'Que ferez-vous dans les 100 premiers jours ?',
      'Quelle rémunération vous versez-vous et est-elle compatible avec la trésorerie ?',
      'Quelle hypothèse de votre prévisionnel est la moins certaine ? Que se passe-t-il si elle est fausse de 20 % ?',
    ],
    creation: [
      'Comment allez-vous trouver vos dix premiers clients ?',
      'Pourquoi créer plutôt que reprendre une entreprise existante ?',
      'Quel investissement pourriez-vous reporter si le démarrage est plus lent que prévu ?',
      'Quelles preuves concrètes de la demande avez-vous recueillies (entretiens, devis, lettres d’intention) ?',
    ],
    reprise: [
      'Pourquoi cette cible ? Quelles pièces manque-t-il au diagnostic ?',
      'Comment justifiez-vous les retraitements de l’EBE et le prix proposé ?',
      'Quelle différence faites-vous entre la valeur de l’entreprise et la valeur des titres ?',
      'Comment financez-vous le prix sans fragiliser la trésorerie et les chantiers ?',
      'Comment gérez-vous la dépendance au cédant, les salariés et les garanties ?',
      'Quel passif caché redoutez-vous et quelle garantie demandez-vous ?',
      'À quel prix renonceriez-vous à la reprise ?',
    ],
    groupe: [
      'Quelle a été votre contribution personnelle et comment la prouvez-vous ?',
      'Comment sont répartis les apports, les décisions et les responsabilités ?',
      'Quel désaccord avez-vous résolu ? Comment ?',
      'Pouvez-vous défendre un calcul produit par un autre membre de l’équipe ?',
      'Que prévoit votre pacte d’associés si l’un de vous veut partir ?',
    ],
  };

  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt !== undefined) n.textContent = txt; if (cls) n.className = cls; return n; };
  const btn = (txt, fn, cls = 'secondary') => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const fmt = s => `${s < 0 ? '−' : ''}${String(Math.floor(Math.abs(s) / 60)).padStart(2, '0')}:${String(Math.abs(s) % 60).padStart(2, '0')}`;
  const config = () => { const f = window.LAB ? window.LAB.read().fields : {}; return { reprise: f.nature === 'reprise', groupe: f.organisation === 'groupe' }; };

  function chrono(root) {
    const box = el('section', undefined, 'panel oral-chrono'); box.id = 'chrono';
    box.append(el('h2', 'Chronomètre de soutenance'), el('p', 'Durée totale de l’épreuve : 40 minutes. Répartition à valider avec l’enseignant.', 'hint'));
    const grid = el('div', undefined, 'grid compact');
    const inputs = {};
    for (const [id, label, def] of [['expose', 'Exposé (min)', 20], ['echanges', 'Échanges avec le jury (min)', 20]]) {
      const w = el('div'), l = el('label', label), i = el('input'); i.type = 'number'; i.min = '1'; i.max = '60'; i.value = def; i.id = 'chrono-' + id; l.htmlFor = i.id;
      w.append(l, i); grid.append(w); inputs[id] = i;
    }
    const phase = el('p', 'Exposé', 'chrono-phase'), clock = el('div', '20:00', 'chrono-clock'); clock.setAttribute('role', 'timer'); clock.setAttribute('aria-live', 'off');
    const status = el('p', '', 'status'); status.setAttribute('aria-live', 'polite');
    let t = null, left = 0, stage = 0;
    const durations = () => [Number(inputs.expose.value || 20) * 60, Number(inputs.echanges.value || 20) * 60];
    const paint = () => {
      clock.textContent = fmt(left);
      phase.textContent = stage === 0 ? 'Exposé' : 'Échanges avec le jury';
      box.classList.toggle('chrono-alerte', left <= 120 && left > 0);
      box.classList.toggle('chrono-depasse', left <= 0);
    };
    const reset = () => { clearInterval(t); t = null; stage = 0; left = durations()[0]; status.textContent = ''; paint(); start.textContent = 'Démarrer'; };
    const tick = () => {
      left--;
      if (left === 120) status.textContent = (stage === 0 ? 'Exposé' : 'Échanges') + ' : 2 minutes restantes.';
      if (left === 0 && stage === 0) { stage = 1; left = durations()[1]; status.textContent = 'Fin de l’exposé : place aux questions du jury.'; }
      else if (left === 0) status.textContent = 'Temps écoulé.';
      paint();
    };
    const start = btn('Démarrer', () => {
      if (t) { clearInterval(t); t = null; start.textContent = 'Reprendre'; return; }
      t = setInterval(tick, 1000); start.textContent = 'Pause';
    }, '');
    const next = btn('Passer aux échanges', () => { stage = 1; left = durations()[1]; paint(); });
    const full = btn('Plein écran', () => { (box.requestFullscreen ? box.requestFullscreen() : Promise.reject()).catch(() => {}); });
    const bar = el('div', undefined, 'toolbar'); bar.append(start, next, btn('Réinitialiser', reset), full);
    Object.values(inputs).forEach(i => i.addEventListener('input', () => { if (!t) reset(); }));
    box.append(grid, phase, clock, bar, status);
    root.append(box);
    reset();
    box._test = { tick: n => { for (let i = 0; i < n; i++) tick(); }, state: () => ({ left, stage }) };
  }

  function tirage(root) {
    const box = el('section', undefined, 'panel oral-tirage'); box.id = 'tirage';
    box.append(el('h2', 'Tirage au sort de questions du jury'),
      el('p', 'Répondez en 60 à 90 secondes : décision → preuve → limite → action. Les questions dépendent de la configuration du projet (création ou reprise, seul ou en équipe).', 'hint'));
    const opts = el('div', undefined, 'toolbar');
    const checks = {};
    for (const [k, label] of [['commun', 'Questions communes'], ['creation', 'Création'], ['reprise', 'Reprise'], ['groupe', 'Équipe']]) {
      const l = el('label', undefined, 'check'); const c = el('input'); c.type = 'checkbox'; c.id = 'tirage-' + k; l.htmlFor = c.id; l.append(c, ' ' + label);
      checks[k] = c; opts.append(l);
    }
    const cfg = config();
    checks.commun.checked = true; checks.creation.checked = !cfg.reprise; checks.reprise.checked = cfg.reprise; checks.groupe.checked = cfg.groupe;
    const q = el('p', 'Cliquez sur « Tirer une question ».', 'tirage-question'); q.setAttribute('aria-live', 'polite');
    const counter = el('p', '', 'hint'), timer = el('span', '', 'tirage-timer');
    let used = new Set(), t = null;
    const pool = () => Object.entries(checks).filter(([, c]) => c.checked).flatMap(([k]) => QUESTIONS[k]);
    const draw = () => {
      const all = pool(); if (!all.length) { q.textContent = 'Cochez au moins une catégorie.'; return; }
      let rest = all.filter(x => !used.has(x)); if (!rest.length) { used.clear(); rest = all; }
      const pick = rest[Math.floor(Math.random() * rest.length)]; used.add(pick);
      q.textContent = pick; counter.textContent = `${used.size} / ${all.length} questions tirées`;
      clearInterval(t); let s = 90; timer.textContent = ` ${fmt(s)}`;
      t = setInterval(() => { s--; timer.textContent = s > 0 ? ` ${fmt(s)}` : ' Temps de réponse écoulé'; if (s <= 0) clearInterval(t); }, 1000);
    };
    const bar = el('div', undefined, 'toolbar'); bar.append(btn('Tirer une question', draw, ''), timer, btn('Recommencer la série', () => { used.clear(); counter.textContent = ''; q.textContent = 'Série réinitialisée.'; clearInterval(t); timer.textContent = ''; }));
    box.append(opts, q, bar, counter);
    root.append(box);
  }

  const css = el('style');
  css.textContent = `.chrono-clock{font:700 clamp(3rem,12vw,7rem)/1 'Work Sans',system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#2c4a3e;margin:8px 0}
  .chrono-phase{font-weight:700;color:#754729;margin:12px 0 0}.chrono-alerte .chrono-clock{color:#b2641e}.chrono-depasse .chrono-clock{color:#a12c1c}
  .oral-chrono:fullscreen{display:flex;flex-direction:column;justify-content:center;align-items:center;background:#fff}.oral-chrono:fullscreen .chrono-clock{font-size:22vw}
  .tirage-question{font:600 clamp(1.2rem,2.6vw,1.7rem)/1.4 'Cormorant Garamond',Georgia,serif;background:#f4eee4;border-left:5px solid #c17a3d;padding:16px 20px;border-radius:8px;min-height:3em}
  .tirage-timer{font-weight:700;font-variant-numeric:tabular-nums}.check{display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:600}.check input{width:auto}`;
  document.head.append(css);
  const mount = () => document.querySelectorAll('[data-oral-tools]').forEach(root => { chrono(root); tirage(root); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.ORAL_QUESTIONS = QUESTIONS;
})();
