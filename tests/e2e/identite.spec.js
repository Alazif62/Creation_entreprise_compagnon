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
  await expect(page.locator('#archive-cci')).not.toHaveAttribute('open', '');
});

test('le dossier imprimé porte les logos sur la couverture', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#print');
  await expect(page.locator('#printed .cover-logos img')).toHaveCount(2);
});
