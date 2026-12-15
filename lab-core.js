/*
 * lab-core.js — socle commun à toutes les pages (Entrepreneurship Lab BTP).
 * - Lecture/écriture de la sauvegarde partagée « compagnons.projet.v2 » (format inchangé, voir AGENTS.md § 4).
 * - Bandeau de sauvegarde : date du dernier export, modifications non exportées, export JSON, effacement.
 * - Plusieurs projets sur un même ordinateur (le projet actif reste dans « compagnons.projet.v2 »).
 * Les outils structurés (PESTEL, finances, jeu…) stockent leur état sous forme de chaînes JSON dans `fields`,
 * ce qui garde les fichiers d'export compatibles avec l'import existant.
 */
(() => {
  'use strict';
  const KEY = 'compagnons.projet.v2';
  const META = 'compagnons.meta';
  const LIB = 'compagnons.projets';            // { id: { nom, data, maj } } — projets inactifs
  const REMIND_MINUTES = 30;                    // travail non exporté depuis 30 min → rappel
  const REMIND_DAYS = 7;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
    keys() { try { return Object.keys(localStorage); } catch { return []; } },
  };
  const parse = (raw, fallback) => { try { const v = JSON.parse(raw); return v ?? fallback; } catch { return fallback; } };
  const empty = () => ({ version: 2, fields: {}, slides: {} });
  let last = store.get(KEY);

  function read() {
    const d = parse(store.get(KEY), null);
    if (!d || d.version !== 2 || !d.fields || typeof d.fields !== 'object') return empty();
    d.slides ??= {};
    return d;
  }
  function write(d) {
    const ok = store.set(KEY, JSON.stringify(d));
    last = store.get(KEY);
    if (ok) touch();
    return ok;
  }
  /** Lecture-modification-écriture atomique (à utiliser par les nouvelles pages). */
  function update(fn) { const d = read(); fn(d); return write(d); }
  const getField = k => { const v = read().fields[k]; return typeof v === 'string' ? v : ''; };
  const setField = (k, v) => update(d => { d.fields[k] = String(v); });
  const getJSON = (k, fallback) => parse(getField(k), fallback);
  const setJSON = (k, v) => setField(k, JSON.stringify(v));

  const meta = () => parse(store.get(META), {}) || {};
  const setMeta = m => store.set(META, JSON.stringify(m));
  function touch() { const m = meta(); m.dirtySince ||= Date.now(); m.lastChange = Date.now(); setMeta(m); refreshBar(); }

  const slug = s => (s || 'projet').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'projet';
  const today = () => new Date().toISOString().slice(0, 10);
  function download(obj, name) {
    const b = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  function exportNow() {
    const d = read();
    download(d, `projet-compagnons-${slug(d.fields.titre)}-${today()}.json`);
    markExported();
  }
  function markExported() { const m = meta(); delete m.dirtySince; m.lastExport = Date.now(); setMeta(m); refreshBar(); }

  /* ---------- Plusieurs projets ---------- */
  const library = () => parse(store.get(LIB), {}) || {};
  const saveLibrary = l => store.set(LIB, JSON.stringify(l));
  const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function activeId() {
    const d = read();
    if (!d.fields._projet_id) { d.fields._projet_id = newId(); store.set(KEY, JSON.stringify(d)); last = store.get(KEY); }
    return d.fields._projet_id;
  }
  function listProjects() {
    const cur = read();
    const out = [{ id: activeId(), nom: cur.fields.titre || 'Projet sans titre', actif: true, data: cur }];
    for (const [id, p] of Object.entries(library())) out.push({ id, nom: p.data?.fields?.titre || p.nom || 'Projet sans titre', maj: p.maj, actif: false, data: p.data });
    return out;
  }
  function stashActive() {
    const d = read(), id = activeId(); d.fields._projet_id = id;
    const l = library(); l[id] = { nom: d.fields.titre || 'Projet sans titre', data: d, maj: Date.now() }; saveLibrary(l);
  }
  function switchTo(id) {
    const l = library(); if (!l[id]) return false;
    stashActive();
    const l2 = library(); const target = l2[id].data; delete l2[id]; saveLibrary(l2);
    store.set(KEY, JSON.stringify(target)); last = store.get(KEY); touch();
    return true;
  }
  function createProject(nom) {
    stashActive();
    const d = empty(); d.fields._projet_id = newId(); if (nom) d.fields.titre = nom;
    store.set(KEY, JSON.stringify(d)); last = store.get(KEY); touch();
    return d.fields._projet_id;
  }
  function deleteProject(id) { const l = library(); delete l[id]; saveLibrary(l); }

  /** Efface le projet actif de cet ordinateur (et ses copies de secours). Un autre projet devient actif s'il en existe. */
  function eraseActive() {
    for (const k of store.keys()) if (k === KEY || k.startsWith(KEY + '.')) store.del(k);
    const l = library(); const ids = Object.keys(l);
    if (ids.length) { const id = ids[0]; store.set(KEY, JSON.stringify(l[id].data)); delete l[id]; saveLibrary(l); }
    setMeta({});
  }

  /* ---------- Bandeau de sauvegarde ---------- */
  let bar;
  const ago = t => {
    if (!t) return 'jamais';
    const min = Math.round((Date.now() - t) / 60000);
    if (min < 1) return 'à l’instant';
    if (min < 60) return `il y a ${min} min`;
    const h = Math.round(min / 60); if (h < 24) return `il y a ${h} h`;
    const j = Math.round(h / 24); return `il y a ${j} jour${j > 1 ? 's' : ''}`;
  };
  function refreshBar() {
    if (!bar) return;
    const m = meta(), d = read();
    const hasWork = Object.entries(d.fields).some(([k, v]) => !k.startsWith('_') && typeof v === 'string' && v.trim());
    const dirty = hasWork && !!m.dirtySince;
    const late = dirty && (Date.now() - m.dirtySince > REMIND_MINUTES * 60000 || !m.lastExport || Date.now() - m.lastExport > REMIND_DAYS * 864e5);
    bar.classList.toggle('lab-bar--alerte', !!late);
    bar.querySelector('[data-info]').textContent =
      `${d.fields.titre ? '« ' + d.fields.titre + ' » · ' : ''}Dernier export : ${ago(m.lastExport)}` +
      (dirty ? ` · modifications non exportées depuis ${ago(m.dirtySince).replace('il y a ', '').replace('à l’instant', 'moins d’une minute')}` : '') +
      (late ? ' — pensez à sauvegarder votre fichier JSON.' : '');
  }
  function mountBar() {
    if (document.querySelector('.lab-bar') || document.body.dataset.noLabBar !== undefined) return;
    const prefix = location.pathname.includes('/pages/') ? '../' : '';
    bar = document.createElement('div');
    bar.className = 'lab-bar no-print';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Sauvegarde du projet');
    bar.innerHTML = '<span data-info aria-live="polite"></span><span class="lab-bar__actions">' +
      '<button type="button" data-export>Sauvegarder (JSON)</button>' +
      `<a href="${prefix}projet.html">Espace projet</a>` +
      '<button type="button" data-erase class="lab-bar__danger">Effacer de cet ordinateur</button></span>';
    bar.querySelector('[data-export]').onclick = exportNow;
    bar.querySelector('[data-erase]').onclick = () => {
      if (!confirm('Effacer le projet actif de CET ordinateur ?\n\nUtile en fin de séance sur un ordinateur partagé. Le travail sera perdu s’il n’a pas été exporté.')) return;
      if (confirm('Télécharger d’abord une sauvegarde JSON du projet ? (recommandé)')) exportNow();
      eraseActive();
      location.reload();
    };
    // Pages historiques à barre de navigation fixe : bandeau en bas d'écran pour ne pas la recouvrir.
    if (document.querySelector('.navbar')) { bar.classList.add('lab-bar--bas'); document.body.style.paddingBottom = '56px'; }
    document.body.prepend(bar);
    refreshBar();
    addEventListener('storage', refreshBar);
    setInterval(refreshBar, 30000);
  }
  // Les scripts historiques (missions.js, projet-app.js) écrivent directement : on détecte leurs écritures.
  setInterval(() => { const now = store.get(KEY); if (now !== last) { last = now; touch(); } }, 1500);

  const css = document.createElement('style');
  css.textContent = `.lab-bar{position:sticky;top:0;z-index:2000;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between;
  padding:6px 14px;background:#2c4a3e;color:#fff;font:500 .85rem/1.4 'Work Sans',system-ui,sans-serif}
  .lab-bar button,.lab-bar a{font:inherit;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.6);border-radius:5px;padding:3px 10px;cursor:pointer;text-decoration:none}
  .lab-bar button:hover,.lab-bar a:hover{background:rgba(255,255,255,.15)}.lab-bar__actions{display:flex;gap:6px;flex-wrap:wrap}
  .lab-bar--alerte{background:#8c4028}.lab-bar--bas{position:fixed;top:auto;bottom:0;left:0;right:0}.lab-bar__danger{border-color:#f3b9a5!important}
  .lab-bar :focus-visible{outline:3px solid #f6c48f;outline-offset:2px}
  @media print{.lab-bar{display:none!important}}`;
  document.head.append(css);

  window.LAB = { KEY, read, write, update, getField, setField, getJSON, setJSON, exportNow, markExported, download, slug, today,
    listProjects, switchTo, createProject, deleteProject, stashActive, eraseActive, activeId, meta, refreshBar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountBar); else mountBar();
})();
