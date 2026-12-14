import { test, expect } from '@playwright/test';
import { prepare } from './helpers.js';

// Projet « smartphone » uniquement : aucune page ne doit déborder horizontalement.
const pages = ['projet.html', 'outils.html', 'finances.html', 'jeu.html', 'index.html', 'missions.html', 'atelier-projet.html', 'soutenance.html', 'evaluation.html', 'methode-cci.html',
  'veille-btp.html', 'parcours.html', 'diagnostic.html', 'ressources.html', 'pages/phase1.html', 'pages/phase2.html',
  'pages/phase3.html', 'pages/phase4.html', 'pages/phase5.html', 'pages/phase6.html'];
// Défauts constatés lors de l'audit du lot 0 (tableaux trop larges) : test.fail les documente
// et signalera automatiquement leur correction.
const KNOWN = new Set(); // défauts du lot 0 corrigés au lot 0 bis

for (const p of pages) {
  test(`${p} : pas de débordement horizontal sur smartphone`, async ({ page }) => {
    test.fail(KNOWN.has(p), 'Défaut connu (audit lot 0) : tableau plus large que l’écran');
    await prepare(page);
    await page.goto(p);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
