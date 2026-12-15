import { test, expect } from '@playwright/test';
import { prepare, stubPrint, writeStore } from './helpers.js';

const base = { version: 2, fields: { titre: 'Atelier Éco-Bois', nom: 'Équipe test', profil: 'Ligne 1 du profil\nLigne 2', cible_reprise: 'Cible (reprise)', equipe_roles: 'Rôles (équipe)' }, slides: {} };

test('dossier A4 : couverture, sommaire, 6 chapitres et annexes', async ({ page }) => {
  await prepare(page);
  await page.goto('index.html');
  await writeStore(page, base);
  await page.goto('atelier-projet.html');
  await stubPrint(page);
  await page.click('#print');
  expect(await page.evaluate(() => window.__printed)).toBe(1);
  const printed = page.locator('#printed');
  await expect(printed.locator('.cover h1')).toHaveText('Atelier Éco-Bois');
  await expect(printed.locator('.print-chapter')).toHaveCount(7);
  await expect(printed).toContainText('Ligne 1 du profil');
  await expect(printed).not.toContainText('Cible (reprise)');   // création individuelle : rubriques reprise et équipe exclues
  await expect(printed).not.toContainText('Rôles (équipe)');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('main')).toBeHidden();
  await expect(printed).toBeVisible();
});

test('dossier en reprise collective : rubriques reprise et équipe incluses', async ({ page }) => {
  await prepare(page);
  await page.goto('index.html');
  await writeStore(page, { ...base, fields: { ...base.fields, nature: 'reprise', organisation: 'groupe' } });
  await page.goto('atelier-projet.html');
  await stubPrint(page);
  await page.click('#print');
  await expect(page.locator('#printed')).toContainText('Cible (reprise)');
  await expect(page.locator('#printed')).toContainText('Rôles (équipe)');
  await expect(page.locator('#printed .cover')).toContainText('Reprise — En équipe');
});

test('support oral : suggestions depuis le dossier, 10 diapositives, notes orateur non imprimées', async ({ page }) => {
  await prepare(page);
  await page.goto('index.html');
  await writeStore(page, { ...base, slides: { 1: { body: '', notes: 'NOTE SECRETE' } } });
  await page.goto('soutenance.html');
  await page.click('#makeSlides');
  await expect(page.locator('#slide-0-body')).toHaveValue('• Ligne 1 du profil');
  await page.click('#show');
  await expect(page.locator('#slideCounter')).toHaveText('1 / 10');
  await page.click('#next');
  await expect(page.locator('#slideCounter')).toHaveText('2 / 10');
  await page.click('#close');
  await stubPrint(page);
  await page.click('#printSlides');
  await expect(page.locator('#printed .slide-print')).toHaveCount(10);
  await expect(page.locator('#printed')).not.toContainText('NOTE SECRETE');
  expect(await page.locator('#printOrientation').textContent()).toContain('landscape');
});

test('les suggestions n’écrasent pas une diapositive déjà rédigée', async ({ page }) => {
  await prepare(page);
  await page.goto('index.html');
  await writeStore(page, { ...base, slides: { 0: { body: 'Mon texte', notes: '' } } });
  await page.goto('soutenance.html');
  await page.click('#makeSlides');
  await expect(page.locator('#slide-0-body')).toHaveValue('Mon texte');
});
