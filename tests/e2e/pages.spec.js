import { test, expect } from '@playwright/test';
import { allPages, prepare } from './helpers.js';

test.describe('Chargement de toutes les pages', () => {
  for (const p of allPages()) {
    test(`${p} se charge sans erreur JavaScript`, async ({ page }) => {
      const { errors } = await prepare(page);
      const resp = await page.goto(p);
      expect(resp.status()).toBe(200);
      await page.waitForLoadState('load');
      expect(errors, errors.join('\n')).toEqual([]);
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
      expect((await page.title()).length).toBeGreaterThan(3);
    });
  }
});
