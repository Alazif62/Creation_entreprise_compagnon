/*
 * pptx-export.js — export du support oral en PowerPoint modifiable (.pptx), généré dans le navigateur
 * avec PptxGenJS (licence MIT, vendor/pptxgen.bundle.js). Aucune donnée n'est envoyée à un serveur.
 * Diapositives : couverture + les 10 diapositives de « Mon oral » avec leurs notes orateur ;
 * graphique natif modifiable (CA, EBE, résultat net) si le laboratoire financier est renseigné.
 */
(() => {
  'use strict';
  const { LAB } = window;
  const TITRES = ['Le projet et son porteur', 'Le besoin et le marché', 'Clients, concurrence et positionnement', 'Le modèle économique', 'La stratégie commerciale',
    'Organisation, moyens et conformité', 'Prévisions et rentabilité', 'Financement et trésorerie', 'Plan d’action et pilotage', 'Conclusion et décision'];
  const BRUN = '754729', VERT = '2C4A3E', CUIVRE = 'C17A3D', TEXTE = '29241F';

  function build() {
    if (typeof window.PptxGenJS !== 'function') throw new Error('Bibliothèque PowerPoint indisponible.');
    const d = LAB.read(), f = d.fields, slides = d.slides || {};
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = f.nom || 'Étudiant'; pptx.title = f.titre || 'Projet de création ou de reprise'; pptx.company = 'CNAM × Compagnons du Tour de France';
    pptx.defineSlideMaster({ title: 'LAB', background: { color: 'FFFFFF' },
      objects: [{ rect: { x: 0, y: 0, w: '100%', h: 0.12, fill: { color: BRUN } } }, { text: { text: 'CNAM × COMPAGNONS DU DEVOIR · USBT93', options: { x: 0.5, y: 7.0, w: 8, h: 0.3, fontSize: 9, color: '8A7F75', fontFace: 'Arial' } } }],
      slideNumber: { x: 12.4, y: 7.0, fontSize: 9, color: '8A7F75' } });

    const cover = pptx.addSlide();
    cover.background = { color: VERT };
    cover.addShape(pptx.ShapeType.roundRect, { x: 0.7, y: 0.6, w: 3.35, h: 0.84, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF' }, rectRadius: 0.08 });
    cover.addImage({ path: 'assets/logos/logo-cnam.png', x: 0.8, y: 0.7, w: 0.64, h: 0.64, altText: 'Le Cnam' });
    cover.addImage({ path: 'assets/logos/logo-compagnons-tour-de-france.png', x: 1.6, y: 0.7, w: 2.27, h: 0.64, altText: 'Compagnons du Tour de France' });
    cover.addText(f.titre || 'Mon projet', { x: 0.7, y: 2.2, w: 12, h: 1.3, fontSize: 40, bold: true, color: 'FFFFFF', fontFace: 'Georgia' });
    cover.addText(`${f.nature === 'reprise' ? 'Reprise' : 'Création'} d’entreprise — ${f.organisation === 'groupe' ? 'projet en équipe' : 'projet individuel'}`, { x: 0.7, y: 3.5, w: 12, h: 0.5, fontSize: 20, color: 'F6C48F', fontFace: 'Arial' });
    cover.addText([f.nom, f.formation, f.date ? 'Soutenance du ' + new Date(f.date).toLocaleDateString('fr-FR') : ''].filter(Boolean).join('\n'), { x: 0.7, y: 4.4, w: 12, h: 1.2, fontSize: 16, color: 'FFFFFF', fontFace: 'Arial' });
    cover.addNotes('Se présenter, annoncer le plan et la décision finale en une phrase.');

    TITRES.forEach((titre, i) => {
      const s = pptx.addSlide({ masterName: 'LAB' }), sl = slides[i] || {};
      s.addText(`${String(i + 1).padStart(2, '0')}`, { x: 0.5, y: 0.35, w: 1, h: 0.5, fontSize: 14, bold: true, color: CUIVRE, fontFace: 'Arial' });
      s.addText(titre, { x: 0.5, y: 0.75, w: 12.3, h: 0.8, fontSize: 30, bold: true, color: BRUN, fontFace: 'Georgia' });
      const lignes = String(sl.body || '').split('\n').map(x => x.replace(/^[•\-–]\s*/, '').trim()).filter(Boolean);
      const hasChart = i === 6 && LAB.getField('fin_hyp') && window.FIN;
      const w = hasChart ? 6.2 : 12.3;
      if (lignes.length) s.addText(lignes.map(t => ({ text: t, options: { bullet: { code: '25A0' }, paraSpaceAfter: 8 } })), { x: 0.6, y: 1.7, w, h: 5.0, fontSize: lignes.length > 6 ? 16 : 20, color: TEXTE, fontFace: 'Arial', valign: 'top' });
      else s.addText('À compléter', { x: 0.6, y: 1.7, w, h: 1, fontSize: 20, italic: true, color: '8A7F75' });
      if (hasChart) {
        const r = window.FIN.calculer(LAB.getJSON('fin_hyp', null)), cr = r.compteResultat, labels = ['Année 1', 'Année 2', 'Année 3'];
        s.addChart(pptx.ChartType.bar, [{ name: 'Chiffre d’affaires', labels, values: cr.map(c => Math.round(c.ca)) }, { name: 'EBE', labels, values: cr.map(c => Math.round(c.ebe)) }, { name: 'Résultat net', labels, values: cr.map(c => Math.round(c.resultatNet)) }],
          { x: 6.9, y: 1.6, w: 6.0, h: 5.0, barGrouping: 'clustered', chartColors: [BRUN, VERT, CUIVRE], showLegend: true, legendPos: 'b', valAxisLabelFormatCode: '#,##0 €', catAxisLabelFontSize: 12, valAxisLabelFontSize: 10, showTitle: true, title: 'Prévisionnel (€ HT)', titleFontSize: 14 });
      }
      s.addNotes(sl.notes || 'Notes orateur : arguments, chiffres clés, réponses possibles au jury.');
    });
    return pptx;
  }

  async function exportPptx() {
    const status = document.getElementById('status');
    try {
      const pptx = build();
      await pptx.writeFile({ fileName: `support-oral-${LAB.slug(LAB.getField('titre'))}-${LAB.today()}.pptx` });
      if (status) status.textContent = 'Fichier PowerPoint téléchargé : il est entièrement modifiable (textes, graphique, notes orateur).';
    } catch (e) { alert('Export PowerPoint impossible : ' + e.message); }
  }
  window.PPTX_EXPORT = { build, exportPptx };
  const mount = () => { const b = document.getElementById('exportPptx'); if (b) b.onclick = exportPptx; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
