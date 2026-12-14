import { test, expect } from '@playwright/test';
import { prepare } from './helpers.js';

// Grille USBT93 2027 (cahier des charges § 13) : 3 notes sur 20, moyenne, réactivité au jury = 8/20 de la soutenance.
test('la grille de référence totalise 20 points par bloc et 8 points de réactivité', async ({ page }) => {
  await prepare(page);
  await page.goto('evaluation.html');
  const sums = await page.locator('main section.panel table').evaluateAll(ts => ts.map(t =>
    [...t.querySelectorAll('tbody tr')].reduce((s, r) => s + Number(r.cells[1].textContent), 0)));
  expect(sums).toEqual([20, 20, 20]);
  await expect(page.locator('tr', { hasText: 'Réactivité' }).locator('td').nth(1)).toHaveText('8');
  await expect(page.locator('.notice')).toContainText('40 min');
  await expect(page.locator('.notice')).toContainText('(travail + écrit + oral) / 3');
});

test('l’autoévaluation des missions reprend la même grille et calcule la moyenne des trois notes', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  const maxima = await page.locator('#rubric select').evaluateAll(ss => ss.map(s => Number(s.options[s.options.length - 1].value)));
  expect(maxima.slice(0, 4).reduce((a, b) => a + b)).toBe(20);
  expect(maxima.slice(4, 11).reduce((a, b) => a + b)).toBe(20);
  expect(maxima.slice(11).reduce((a, b) => a + b)).toBe(20);
  const selects = page.locator('#rubric select');
  for (let i = 0; i < maxima.length; i++) await selects.nth(i).selectOption(String(i < 4 ? 4 : i < 11 ? maxima[i] : 1));
  // Travail 16, dossier 20, soutenance 7 → moyenne 14,33
  await expect(page.locator('#score')).toContainText('moyenne indicative 14,33/20');
});

test('l’autoévaluation est présentée comme indicative, pas comme une note officielle', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  await expect(page.locator('#auto')).toContainText('notes officielles sont attribuées par le chef de projet et le jury');
});
