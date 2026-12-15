/*
 * charts.js — petits graphiques SVG accessibles, sans bibliothèque (écran et impression).
 * Chaque fonction renvoie un élément <figure> contenant un <svg> et une légende.
 */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = ['#754729', '#2c4a3e', '#c17a3d', '#7a8f3a', '#4a6b8a', '#a12c1c'];
  const s = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const euroK = v => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(v / 1000)) + ' k€';
  const fmtDefault = v => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(v);
  function figure(svg, title, caption, compact) {
    const f = document.createElement('figure'); f.className = compact ? 'chart compact' : 'chart';
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', title);
    svg.prepend(s('title', {}, title));
    f.append(svg);
    if (caption) { const c = document.createElement('figcaption'); c.textContent = caption; f.append(c); }
    return f;
  }
  function niceMax(v) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p) * p; }

  /** Barres groupées : categories = ['Année 1',…], series = [{nom, valeurs:[…]}]. Gère les valeurs négatives. */
  function bars({ title, categories, series, format = euroK, width = 640, height = 260, caption }) {
    const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%' });
    const pad = { l: 64, r: 12, t: 16, b: 46 }, W = width - pad.l - pad.r, H = height - pad.t - pad.b;
    const all = series.flatMap(x => x.valeurs).concat(0);
    const max = niceMax(Math.max(...all)), min = Math.min(...all) < 0 ? -niceMax(-Math.min(...all)) : 0;
    const y = v => pad.t + H * (max - v) / (max - min || 1);
    for (let i = 0; i <= 4; i++) { const v = min + (max - min) * i / 4; svg.append(s('line', { x1: pad.l, x2: width - pad.r, y1: y(v), y2: y(v), stroke: '#e5ddd1' }), s('text', { x: pad.l - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5a534e' }, format(v))); }
    svg.append(s('line', { x1: pad.l, x2: width - pad.r, y1: y(0), y2: y(0), stroke: '#29241f' }));
    const gw = W / categories.length, bw = Math.min(42, (gw - 16) / series.length);
    categories.forEach((c, i) => {
      series.forEach((se, j) => {
        const v = se.valeurs[i] || 0, x = pad.l + i * gw + (gw - bw * series.length) / 2 + j * bw;
        const r = s('rect', { x, y: Math.min(y(v), y(0)), width: bw - 3, height: Math.abs(y(v) - y(0)), fill: COLORS[j % COLORS.length] });
        r.append(s('title', {}, `${se.nom} — ${c} : ${format(v)}`)); svg.append(r);
      });
      svg.append(s('text', { x: pad.l + i * gw + gw / 2, y: height - pad.b + 16, 'text-anchor': 'middle', 'font-size': 12, fill: '#29241f' }, c));
    });
    legend(svg, series.map(x => x.nom), pad.l, height - 12);
    return figure(svg, title, caption);
  }

  /** Courbe : points = valeurs, labels = abscisses. Zone sous zéro signalée. */
  function line({ title, labels, series, format = euroK, width = 640, height = 240, caption }) {
    const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%' });
    const pad = { l: 64, r: 12, t: 16, b: 46 }, W = width - pad.l - pad.r, H = height - pad.t - pad.b;
    const all = series.flatMap(x => x.valeurs).concat(0);
    const max = niceMax(Math.max(...all)), min = Math.min(...all) < 0 ? -niceMax(-Math.min(...all)) : 0;
    const y = v => pad.t + H * (max - v) / (max - min || 1), x = i => pad.l + W * i / Math.max(1, labels.length - 1);
    for (let i = 0; i <= 4; i++) { const v = min + (max - min) * i / 4; svg.append(s('line', { x1: pad.l, x2: width - pad.r, y1: y(v), y2: y(v), stroke: '#e5ddd1' }), s('text', { x: pad.l - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5a534e' }, format(v))); }
    if (min < 0) svg.append(s('rect', { x: pad.l, y: y(0), width: W, height: y(min) - y(0), fill: '#a12c1c', opacity: 0.07 }));
    svg.append(s('line', { x1: pad.l, x2: width - pad.r, y1: y(0), y2: y(0), stroke: '#29241f' }));
    labels.forEach((l, i) => svg.append(s('text', { x: x(i), y: height - pad.b + 16, 'text-anchor': 'middle', 'font-size': 11 }, l)));
    series.forEach((se, j) => {
      svg.append(s('polyline', { points: se.valeurs.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: COLORS[j % COLORS.length], 'stroke-width': 2.5 }));
      se.valeurs.forEach((v, i) => { const c = s('circle', { cx: x(i), cy: y(v), r: 3.5, fill: COLORS[j % COLORS.length] }); c.append(s('title', {}, `${se.nom} — ${labels[i]} : ${format(v)}`)); svg.append(c); });
    });
    legend(svg, series.map(x => x.nom), pad.l, height - 12);
    return figure(svg, title, caption);
  }

  /** Nuage de points 1–5 × 1–5 (positionnement). */
  function scatter({ title, points, xLabel, yLabel, width = 420, height = 360, caption, max = 5 }) {
    const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%' });
    const pad = { l: 50, r: 16, t: 16, b: 46 }, W = width - pad.l - pad.r, H = height - pad.t - pad.b;
    const X = v => pad.l + W * (v - 0.5) / (max), Y = v => pad.t + H * (1 - (v - 0.5) / max);
    svg.append(s('rect', { x: pad.l, y: pad.t, width: W, height: H, fill: '#faf7f1', stroke: '#d4c9b8' }));
    svg.append(s('line', { x1: pad.l + W / 2, x2: pad.l + W / 2, y1: pad.t, y2: pad.t + H, stroke: '#d4c9b8', 'stroke-dasharray': '4 4' }), s('line', { x1: pad.l, x2: pad.l + W, y1: pad.t + H / 2, y2: pad.t + H / 2, stroke: '#d4c9b8', 'stroke-dasharray': '4 4' }));
    svg.append(s('text', { x: pad.l + W / 2, y: height - 10, 'text-anchor': 'middle', 'font-size': 12 }, xLabel), s('text', { x: 14, y: pad.t + H / 2, 'text-anchor': 'middle', 'font-size': 12, transform: `rotate(-90 14 ${pad.t + H / 2})` }, yLabel));
    points.forEach(p => {
      const c = s('circle', { cx: X(p.x), cy: Y(p.y), r: p.moi ? 9 : 7, fill: p.moi ? '#c17a3d' : '#2c4a3e', stroke: '#fff', 'stroke-width': 2 });
      c.append(s('title', {}, `${p.nom} (${p.x} ; ${p.y})`)); svg.append(c);
      svg.append(s('text', { x: X(p.x) + 11, y: Y(p.y) + 4, 'font-size': 11, 'font-weight': p.moi ? 700 : 400 }, p.nom));
    });
    return figure(svg, title, caption, true);
  }

  /** Radar (forces de Porter) : axes = [{nom, valeur 0..max}]. */
  function radar({ title, axes, max = 5, size = 340, caption }) {
    const svg = s('svg', { viewBox: `0 0 ${size + 160} ${size}`, width: '100%' });
    const cx = (size + 160) / 2, cy = size / 2, R = size / 2 - 40, n = axes.length;
    const pt = (i, v) => [cx + R * v / max * Math.sin(2 * Math.PI * i / n), cy - R * v / max * Math.cos(2 * Math.PI * i / n)];
    for (let k = 1; k <= max; k++) svg.append(s('polygon', { points: axes.map((_, i) => pt(i, k).join(',')).join(' '), fill: 'none', stroke: '#e5ddd1' }));
    axes.forEach((a, i) => { const [x, y] = pt(i, max); svg.append(s('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: '#d4c9b8' })); const [lx, ly] = pt(i, max + 0.75); svg.append(s('text', { x: lx, y: ly + 4, 'text-anchor': 'middle', 'font-size': 11 }, `${a.nom} (${a.valeur})`)); });
    svg.append(s('polygon', { points: axes.map((a, i) => pt(i, a.valeur || 0).join(',')).join(' '), fill: '#c17a3d', 'fill-opacity': 0.35, stroke: '#754729', 'stroke-width': 2 }));
    return figure(svg, title, caption, true);
  }

  /** Matrice des risques probabilité × impact (1–4). */
  function heatmap({ title, items, size = 4, caption }) {
    const c = 64, pad = 56, svg = s('svg', { viewBox: `0 0 ${pad + c * size + 12} ${pad + c * size + 8}`, width: '100%' });
    const color = v => (v >= 9 ? '#d9846b' : v >= 4 ? '#f0c987' : '#cfe0b8');
    for (let p = 1; p <= size; p++) for (let i = 1; i <= size; i++) {
      const x = pad + (i - 1) * c, y = 8 + (size - p) * c;
      svg.append(s('rect', { x, y, width: c - 2, height: c - 2, fill: color(p * i), rx: 4 }));
      const here = items.filter(r => Number(r.p) === p && Number(r.i) === i);
      here.slice(0, 3).forEach((r, k) => svg.append(s('text', { x: x + 6, y: y + 18 + k * 15, 'font-size': 10 }, `${r.n}. ${String(r.nom).slice(0, 9)}`)));
      if (here.length > 3) svg.append(s('text', { x: x + 6, y: y + 60, 'font-size': 10 }, `+${here.length - 3}`));
    }
    svg.append(s('text', { x: pad + c * size / 2, y: pad + c * size + 6 - 40 + 40, 'text-anchor': 'middle', 'font-size': 12 }, 'Impact →'));
    svg.append(s('text', { x: 14, y: 8 + c * size / 2, 'text-anchor': 'middle', 'font-size': 12, transform: `rotate(-90 14 ${8 + c * size / 2})` }, 'Probabilité →'));
    return figure(svg, title, caption, true);
  }

  function legend(svg, names, x0, y) {
    let x = x0;
    names.forEach((n, j) => { svg.append(s('rect', { x, y: y - 9, width: 10, height: 10, fill: COLORS[j % COLORS.length] }), s('text', { x: x + 14, y, 'font-size': 11 }, n)); x += 22 + n.length * 6.5; });
  }

  const css = document.createElement('style');
  css.textContent = '.chart{margin:12px 0;break-inside:avoid;max-width:680px}.chart.compact{max-width:460px}.chart svg{display:block;max-width:100%;height:auto;font-family:"Work Sans",system-ui,sans-serif}.chart figcaption{font-size:.85rem;color:#5a534e}';
  document.head.append(css);
  window.CHARTS = { bars, line, scatter, radar, heatmap, COLORS, euroK, fmtDefault };
})();
