import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { prepare, readStore, writeStore, stubPrint, STORAGE_KEY } from './helpers.js';

const norm = s => s.replace(/[  ]/g, ' ');

test.describe('Bandeau de sauvegarde (toutes les pages)', () => {
  test('export JSON depuis le bandeau et remise à zéro du compteur', async ({ page }) => {
    await prepare(page);
    await page.goto('missions.html');
    await page.fill('#mission_creation_1_facts', 'faits');
    await expect(page.locator('.lab-bar [data-info]')).toContainText('non exportée', { timeout: 5000 });
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.lab-bar [data-export]')]);
    expect(dl.suggestedFilename()).toMatch(/^projet-compagnons-projet-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(readFileSync(await dl.path(), 'utf8')).fields.mission_creation_1_facts).toBe('faits');
    await expect(page.locator('.lab-bar [data-info]')).toContainText('Dernier export : à l’instant');
  });

  test('rappel après 30 minutes de travail non exporté', async ({ page }) => {
    await prepare(page);
    await page.goto('index.html');
    await page.evaluate(() => localStorage.setItem('compagnons.meta', JSON.stringify({ dirtySince: Date.now() - 40 * 60000, lastExport: Date.now() - 3600000 })));
    await writeStore(page, { version: 2, fields: { titre: 'X' }, slides: {} });
    await page.goto('outils.html');
    await expect(page.locator('.lab-bar')).toHaveClass(/lab-bar--alerte/);
    await expect(page.locator('.lab-bar')).toContainText('pensez à sauvegarder');
  });

  test('effacement du projet de l’ordinateur (avec copies de secours)', async ({ page }) => {
    await prepare(page);
    await page.goto('index.html');
    await writeStore(page, { version: 2, fields: { titre: 'À effacer' }, slides: {} });
    await page.evaluate(k => localStorage.setItem(k + '.avant-import', '{}'), STORAGE_KEY);
    await page.goto('projet.html');
    await page.click('.lab-bar [data-erase]');   // les deux confirmations sont acceptées (export puis effacement)
    await page.waitForLoadState('load');
    expect(await page.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + '.')), STORAGE_KEY)).toEqual([]);
    expect((await readStore(page))?.fields?.titre).toBeUndefined();
  });

  test('aucune requête vers un service tiers (polices hébergées localement)', async ({ page }) => {
    const external = [];
    page.on('request', r => { if (!r.url().startsWith('http://localhost')) external.push(r.url()); });
    for (const p of ['index.html', 'parcours.html', 'pages/phase2.html', 'missions.html', 'finances.html']) await page.goto(p);
    expect(external).toEqual([]);
  });
});

test.describe('Espace projet', () => {
  test('plusieurs projets sur un même ordinateur : création, bascule, suppression', async ({ page }) => {
    const { dialogs } = await prepare(page);
    page.removeAllListeners('dialog');
    page.on('dialog', d => { dialogs.push(d.message()); d.type() === 'prompt' ? d.accept('Projet Bois') : d.accept(); });
    await page.goto('index.html');
    await writeStore(page, { version: 2, fields: { titre: 'Projet Couverture', profil: 'couvreur' }, slides: {} });
    await page.goto('projet.html');
    await page.getByRole('button', { name: 'Nouveau projet' }).click();
    await page.waitForLoadState('load');
    await expect(page.locator('#id-titre')).toHaveValue('Projet Bois');
    await expect(page.locator('#projets .card')).toHaveCount(2);
    await page.locator('#projets .card', { hasText: 'Projet Couverture' }).getByRole('button', { name: 'Ouvrir ce projet' }).click();
    await page.waitForLoadState('load');
    await expect(page.locator('#id-titre')).toHaveValue('Projet Couverture');
    expect((await readStore(page)).fields.profil).toBe('couvreur');
    await page.locator('#projets .card', { hasText: 'Projet Bois' }).getByRole('button', { name: 'Supprimer' }).click();
    await expect(page.locator('#projets .card')).toHaveCount(1);
  });

  test('identification, membres, journal, contributions et preuves', async ({ page }) => {
    await prepare(page);
    await page.goto('projet.html');
    await page.fill('#id-titre', 'Atelier test');
    await page.selectOption('#id-organisation', 'groupe');
    await page.fill('#membre-0-nom', 'Alice');
    await page.getByRole('button', { name: 'Ajouter un membre' }).click();
    await page.fill('#membre-1-nom', 'Bruno');
    expect((await readStore(page)).fields.nom).toBe('Alice, Bruno');
    await expect(page.locator('#alertes')).toContainText('Aucune contribution enregistrée pour Bruno');
    await page.locator('#journal').getByRole('button', { name: 'Ajouter une ligne' }).click();
    await page.getByLabel('Action réalisée — ligne 1').fill('Entretien avec un architecte');
    await page.getByLabel('Durée (h) — ligne 1').fill('2');
    await expect(page.locator('#contributions')).toContainText('Alice');
    await page.locator('#preuves').getByRole('button', { name: 'Ajouter une ligne' }).click();
    await page.getByLabel('Intitulé — ligne 1').fill('Devis cuisine');
    await page.getByLabel('Critère USBT93 visé — ligne 1').selectOption('Dossier — valeur technique des documents');
    await expect(page.locator('#preuves-criteres tr', { hasText: 'valeur technique' })).toContainText('A1');
    await page.getByRole('button', { name: 'Copier la liste dans les annexes du dossier' }).click();
    await page.getByRole('button', { name: 'Copier le journal dans le dossier' }).click();
    const f = (await readStore(page)).fields;
    expect(f.annexes).toContain('A1 — Devis cuisine');
    expect(f.journal).toContain('Alice · mission — · Entretien avec un architecte (2 h)');
  });
});

test.describe('Outils entrepreneuriaux', () => {
  test('neuf outils, lecture automatique et transfert au dossier', async ({ page }) => {
    const { dialogs } = await prepare(page);
    await page.goto('outils.html');
    await expect(page.locator('section.tool')).toHaveCount(9);
    const pestel = page.locator('#pestel');
    await pestel.getByLabel('Constat — ligne 1').fill('RE2020 : exigences renforcées');
    await expect(pestel.locator('.result')).toContainText('1 constat(s)');
    await expect(pestel.locator('.result')).toContainText('sans source datée');
    await pestel.getByRole('button', { name: 'Transférer au dossier' }).click();
    expect(dialogs.at(-1)).toContain('décision argumentée');
    await pestel.getByLabel('Décision argumentée').fill('Se positionner sur la rénovation performante');
    await pestel.getByRole('button', { name: 'Transférer au dossier' }).click();
    expect((await readStore(page)).fields.outil_pestel).toContain('RE2020');
    await expect(page.locator('#toolnav a[data-id="pestel"]')).toHaveClass(/done/);
  });

  test('matrice multicritères : score pondéré', async ({ page }) => {
    await prepare(page);
    await page.goto('outils.html');
    const m = page.locator('#multicriteres');
    await m.getByLabel('Note de Option A pour Rentabilité attendue').fill('5');
    await expect(m.locator('.result')).toContainText('Option A (3.86/5) > Option B (3.00/5)');
  });

  test('matrice des risques : criticité et risques critiques', async ({ page }) => {
    await prepare(page);
    await page.goto('outils.html');
    const r = page.locator('#risques');
    await r.getByLabel('Probabilité (1-4) — ligne 1').fill('3');
    await r.getByLabel('Impact (1-4) — ligne 1').fill('4');
    await expect(r.locator('.result')).toContainText('1 critique(s) (criticité ≥ 9) : 1. Impayé d’un client (12)');
    await expect(r.locator('svg')).toHaveCount(1);
  });

  test('le BMC et le radar de Porter sont imprimés dans le dossier', async ({ page }) => {
    await prepare(page);
    await page.goto('outils.html');
    await page.locator('#bmc').getByLabel('Proposition de valeur').fill('Rénovation bois biosourcée clé en main');
    await page.locator('#bmc').getByLabel('Décision argumentée').fill('Cibler les maisons des années 1970');
    await page.locator('#bmc').getByRole('button', { name: 'Transférer au dossier' }).click();
    await page.locator('#porter').getByLabel('Décision argumentée').fill('Différenciation');
    await page.locator('#porter').getByRole('button', { name: 'Transférer au dossier' }).click();
    await page.goto('atelier-projet.html');
    await stubPrint(page);
    await page.click('#print');
    await expect(page.locator('#printed .bmc .valeur')).toContainText('Rénovation bois biosourcée');
    await expect(page.locator('#printed svg[aria-label*="Porter"]')).toHaveCount(1);
    await expect(page.locator('#printed')).not.toContainText('Analyse PESTEL');   // outil non utilisé : pas imprimé
  });

  test('une preuve décochée n’est pas imprimée', async ({ page }) => {
    await prepare(page);
    await page.goto('index.html');
    await writeStore(page, { version: 2, fields: { outil_swot: 'SWOT SECRET', outil_risques: 'RISQUES VISIBLES' }, slides: {} });
    await page.goto('atelier-projet.html');
    await page.uncheck('#inclure-outil_swot');
    await stubPrint(page);
    await page.click('#print');
    await expect(page.locator('#printed')).not.toContainText('SWOT SECRET');
    await expect(page.locator('#printed')).toContainText('RISQUES VISIBLES');
  });
});

test.describe('Laboratoire financier', () => {
  test('états financiers du cas création (valeurs du moteur testé)', async ({ page }) => {
    await prepare(page);
    await page.goto('finances.html');
    const cr = norm(await page.locator('#fin-cr').innerText());
    expect(cr).toContain('211 200 €'); expect(cr).toContain('32 600 €'); expect(cr).toContain('19 636 €');
    expect(norm(await page.locator('#fin-seuil').innerText())).toContain('35');
    await expect(page.locator('#fin-treso svg')).toHaveCount(1);
    await expect(page.locator('#fin-scenarios tbody tr')).toHaveCount(3);
  });

  test('modifier une hypothèse recalcule tout et la sauvegarde', async ({ page }) => {
    await prepare(page);
    await page.goto('finances.html');
    await page.fill('#fin-activite-prixMoyen', '5000');
    await expect(page.locator('#fin-cr')).toContainText(/220\s000/);
    expect(JSON.parse((await readStore(page)).fields.fin_hyp).activite.prixMoyen).toBe(5000);
    await page.reload();
    await expect(page.locator('#fin-activite-prixMoyen')).toHaveValue('5000');
  });

  test('cas reprise : alertes sur le plan de financement et la trésorerie', async ({ page }) => {
    await prepare(page);
    await page.goto('finances.html');
    await page.click('#loadReprise');
    await expect(page.locator('#fin-pf .verdict')).toContainText('déséquilibré');
    await expect(page.locator('#fin-treso .verdict')).toContainText('Découvert');
  });

  test('transfert de la synthèse et tableaux imprimés dans le dossier', async ({ page }) => {
    await prepare(page);
    await page.goto('finances.html');
    await page.fill('#fin_decision', 'Go sous condition de 10 k€ d’apport supplémentaire');
    await page.click('#transfer');
    expect((await readStore(page)).fields.outil_finances).toContain('Seuil de rentabilité');
    await page.goto('atelier-projet.html');
    await stubPrint(page);
    await page.click('#print');
    await expect(page.locator('#printed')).toContainText('Compte de résultat prévisionnel');
    expect(await page.locator('#printed svg').count()).toBeGreaterThanOrEqual(2);
  });
});

test.describe('Serious game', () => {
  async function playAll(page) {
    for (let i = 0; i < 6; i++) {
      await page.fill('#jeu-analyse', 'Je protège la trésorerie en priorité.');
      await page.locator('.choice').first().click();
      await page.locator('#consequence button').click();
    }
  }
  test('partie complète, reproductible et comparée', async ({ page }) => {
    await prepare(page);
    await page.goto('jeu.html');
    await page.fill('#jeu-seed', '2027');
    await page.getByRole('button', { name: 'Commencer la partie' }).click();
    const premier = await page.locator('#event h3').innerText();
    await page.locator('.choice').first().click();
    await expect(page.locator('#jeu-analyse')).toBeFocused();   // justification obligatoire
    await page.fill('#jeu-analyse', 'Je protège la trésorerie en priorité.');
    await page.locator('.choice').first().click();
    await expect(page.locator('#consequence')).toContainText('À retenir');
    await page.locator('#consequence button').click();
    for (let i = 1; i < 6; i++) { await page.fill('#jeu-analyse', 'Choix argumenté pour ce test.'); await page.locator('.choice').first().click(); await page.locator('#consequence button').click(); }
    await expect(page.locator('#bilan')).toContainText('Bilan de la partie n° 2027');
    await expect(page.locator('#bilan tbody tr')).toHaveCount(6);
    await page.getByRole('button', { name: 'Rejouer la même partie (même graine)' }).click();
    await expect(page.locator('#event h3')).toHaveText(premier);
    expect(JSON.parse((await readStore(page)).fields.jeu_parties)).toHaveLength(1);
  });
  test('le bilan est transféré au dossier', async ({ page }) => {
    await prepare(page);
    await page.goto('jeu.html');
    await page.fill('#jeu-seed', '12');
    await page.getByRole('button', { name: 'Commencer la partie' }).click();
    await playAll(page);
    await page.fill('#jeu-bilan', 'Négocier des acomptes.');
    await page.getByRole('button', { name: 'Transférer au dossier' }).click();
    expect((await readStore(page)).fields.outil_jeu).toContain('partie n° 12');
  });
});

test.describe('Outils de séance et export PowerPoint', () => {
  test('chronomètre : exposé puis échanges', async ({ page }) => {
    await prepare(page);
    await page.goto('evaluation.html');
    await page.fill('#chrono-expose', '1');
    await expect(page.locator('.chrono-clock')).toHaveText('01:00');
    await page.evaluate(() => document.getElementById('chrono')._test.tick(60));
    await expect(page.locator('.chrono-phase')).toHaveText('Échanges avec le jury');
    await expect(page.locator('#chrono .status')).toContainText('place aux questions');
  });

  test('tirage de questions selon la configuration, sans répétition', async ({ page }) => {
    await prepare(page);
    await page.goto('index.html');
    await writeStore(page, { version: 2, fields: { nature: 'reprise', organisation: 'groupe' }, slides: {} });
    await page.goto('evaluation.html');
    await expect(page.locator('#tirage-reprise')).toBeChecked();
    await expect(page.locator('#tirage-groupe')).toBeChecked();
    await page.uncheck('#tirage-commun'); await page.uncheck('#tirage-reprise');
    const seen = new Set();
    for (let i = 0; i < 5; i++) { await page.getByRole('button', { name: 'Tirer une question' }).click(); seen.add(await page.locator('.tirage-question').innerText()); }
    expect(seen.size).toBe(5);
    await expect(page.locator('#tirage')).toContainText('5 / 5 questions tirées');
  });

  test('export PowerPoint : 11 diapositives modifiables avec notes orateur', async ({ page }) => {
    await prepare(page);
    await page.goto('index.html');
    await writeStore(page, { version: 2, fields: { titre: 'Atelier Éco-Bois', fin_hyp: '' }, slides: { 0: { body: '• Deux compagnons menuisiers', notes: 'NOTE ORATEUR 1' } } });
    await page.goto('soutenance.html');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exportPptx')]);
    expect(dl.suggestedFilename()).toMatch(/^support-oral-Atelier-Eco-Bois-.*\.pptx$/);
    const buf = readFileSync(await dl.path());
    expect(buf.subarray(0, 2).toString()).toBe('PK');
    const files = await page.evaluate(async b64 => {
      const zip = await window.JSZip.loadAsync(b64, { base64: true });
      const names = Object.keys(zip.files);
      const notes = await zip.file('ppt/notesSlides/notesSlide2.xml').async('string');
      const s2 = await zip.file('ppt/slides/slide2.xml').async('string');
      return { slides: names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, notes, s2 };
    }, buf.toString('base64'));
    expect(files.slides).toBe(11);
    expect(files.notes).toContain('NOTE ORATEUR 1');
    expect(files.s2).toContain('Deux compagnons menuisiers');
  });
});
