import { test, expect } from '@playwright/test';
import { allPages, prepare } from './helpers.js';

test.describe('Logos des partenaires et favicon', () => {
  for (const p of allPages()) {
    test(`${p} : logos Cnam et Compagnons du Tour de France, favicon`, async ({ page }) => {
      await prepare(page);
      await page.goto(p);
      for (const alt of ['Le Cnam', 'Compagnons du Tour de France – Fédération compagnonnique']) {
        const img = page.locator(`.partner-logos img[alt="${alt}"]`);
        await expect(img).toBeVisible();
        expect(await img.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
      }
      const ico = await page.locator('link[rel="icon"]').first().getAttribute('href');
      expect((await page.request.get(new URL(ico, page.url()).href)).status()).toBe(200);
    });
  }
});

test('ressources CCI : liens en accès libre dans chacune des 7 étapes', async ({ page }) => {
  await prepare(page);
  await page.goto('methode-cci.html');
  for (let i = 1; i <= 7; i++) expect(await page.locator(`#cci${i} .online-list a`).count(), `étape ${i}`).toBeGreaterThanOrEqual(2);
  await expect(page.locator('#cci1 .online-list a').first()).toHaveAttribute('target', '_blank');
});

test('le dossier imprimé porte les logos sur la couverture', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#print');
  await expect(page.locator('#printed .cover-logos img')).toHaveCount(2);
});

test('supports CCI : 31 documents téléchargeables, notes « À actualiser », pas d’exemple nominatif', async ({ page, request }) => {
  await prepare(page);
  await page.goto('methode-cci.html');
  const links = await page.locator('.res a.res-title').evaluateAll(as => as.map(a => a.getAttribute('href')));
  expect(links).toHaveLength(31);
  for (const h of links) expect((await request.head(h)).status(), h).toBe(200);
  expect(await page.locator('.res-note').count()).toBeGreaterThanOrEqual(10);
  await expect(page.locator('#cci4')).toContainText('guichet unique');
  expect(links.some(h => /dossier-presentation-du-projet-copie/.test(h))).toBe(false);
});

test('mode opératoire : sommaire, liens internes valides et accès depuis le menu', async ({ page, request }) => {
  await prepare(page);
  await page.goto('index.html');
  await page.locator('.nav-menu a[href="mode-operatoire.html"]').click();
  await expect(page.locator('h1')).toContainText('Mode opératoire');
  for (let i = 1; i <= 10; i++) await expect(page.locator('.tool-nav a').nth(i - 1)).toBeVisible();
  const hrefs = await page.locator('main a[href]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href')).filter(h => !/^(#|https?:)/.test(h)))]);
  for (const h of hrefs) expect((await request.get(h.split('#')[0])).status(), h).toBe(200);
});

for (const w of [980, 1280]) {
  test(`menu des pages de cours entièrement visible à ${w} px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 700 });
    await prepare(page);
    await page.goto('parcours.html');
    const right = await page.locator('.nav-menu li').last().evaluate(e => e.getBoundingClientRect().right);
    expect(right).toBeLessThanOrEqual(w);
  });
}
