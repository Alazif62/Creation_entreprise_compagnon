import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, prepare } from './helpers.js';

// Corrections de contenu du lot 0 bis : elles ne doivent pas réapparaître.
test('les récits d’entrepreneurs sont explicitement présentés comme fictifs', async ({ page }) => {
  await prepare(page);
  await page.goto('temoignages.html');
  await expect(page.locator('h1')).toContainText('fictifs');
  await expect(page.locator('body')).not.toContainText('grâce au portail');
  await expect(page.locator('text=PROFIL FICTIF')).toHaveCount(3);
});

for (const f of ['pages/phase4.html', 'ressources/GLOSSAIRE_Entrepreneurial.json']) {
  test(`${f} : SPI facultatif, RNE, qualification diplôme OU expérience`, () => {
    const s = readFileSync(path.join(ROOT, f), 'utf8');
    expect(s).not.toMatch(/SPI[^<]*obligatoire|Formation CMA obligatoire/);
    expect(s).not.toContain('Inscription au RM');
    expect(s).not.toContain('CAP + 3 ans');
    expect(s).toMatch(/facultati/);
  });
}

test('partenaire compagnonnique : Compagnons du Tour de France sur toutes les pages', async ({ page }) => {
  const { allPages } = await import('./helpers.js');
  for (const p of allPages()) {
    const s = readFileSync(path.join(ROOT, p), 'utf8');
    expect(s, p).not.toContain('Compagnons du Devoir');
  }
  await prepare(page);
  await page.goto('evaluation.html');
  await expect(page.locator('header')).toContainText('CNAM × Compagnons du Tour de France');
});
