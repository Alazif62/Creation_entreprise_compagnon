import { test, expect } from '@playwright/test';
import { prepare } from './helpers.js';

test('les ancres #phase1 à #phase6 du dossier existent (générées par JS)', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  for (let i = 1; i <= 6; i++) await expect(page.locator(`#phase${i}`)).toHaveCount(1);
});

test('les ancres #cci1 à #cci7 de la méthode CCI existent (générées par JS)', async ({ page }) => {
  await prepare(page);
  await page.goto('methode-cci.html');
  for (let i = 1; i <= 7; i++) await expect(page.locator(`#cci${i}`)).toHaveCount(1);
});

test('les six missions et leurs liens de cours sont présents', async ({ page, request }) => {
  await prepare(page);
  await page.goto('missions.html');
  await expect(page.locator('section.mission')).toHaveCount(6);
  const hrefs = await page.locator('section.mission a').evaluateAll(as => as.map(a => a.getAttribute('href')));
  for (const h of hrefs.filter(h => !/^(https?:|#)/.test(h))) {
    const r = await request.get(h.split('#')[0]);
    expect(r.status(), h).toBe(200);
  }
});

test('le passage en mode reprise change le contenu des missions', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  await expect(page.locator('#mission1 .tag')).toContainText('CRÉATION');
  await page.selectOption('#nature', 'reprise');
  await expect(page.locator('#mission1 .tag')).toContainText('REPRISE');
  await expect(page.locator('#mission_reprise_1_facts')).toBeVisible();
});
