import { test, expect } from '@playwright/test';
import { prepare, readStore } from './helpers.js';

// Valeurs de référence recalculées à la main (voir docs/audit/rapport-audit-lot0.md, § Laboratoire financier).
const norm = s => s.replace(/[  ]/g, ' ');
const result = (page, n) => page.locator(`#lab section:nth-of-type(${n}) .result`);

test('A. capacité et rentabilité — hypothèses du cas création', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  const t = norm(await result(page, 1).innerText());
  expect(t).toContain('Capacité maximale : 50 chantiers/an ; besoin : 1 584 h');
  expect(t).toContain('CA théorique : 211 200 €');
  expect(t).toContain('Marge sur coûts variables par chantier : 2 500 € (52,08 %)');
  expect(t).toContain('Solde d’exploitation simplifié : 46 000 €');
  expect(t).toContain('Seuil : 26 chantiers (124 800 € de CA');
  expect(t).toContain('Scénario dégradé : 37 chantiers, solde 19 990 €');
});

test('B. financement — mensualité et choc de trésorerie du cas création', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  const t = norm(await result(page, 2).innerText());
  expect(t).toContain('Besoins initiaux : 54 000 € ; ressources : 54 000 €');
  expect(t).toContain('Mensualité indicative : 552 € ; annuité : 6 630 €');
  expect(t).toContain('Créances supplémentaires approximatives : 17 600 €');
  expect(t).toContain('Trésorerie initiale après ce seul choc : -5 600 €');
});

test('C. reprise — EBE retraité, valeur d’entreprise et valeur des titres distinctes', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  const t = norm(await result(page, 3).innerText());
  expect(t).toContain('EBE historique moyen (non retraité) : 49 000 €');
  expect(t).toContain('EBE N retraité : 40 000 €');
  expect(t).toContain('Valeur d’entreprise indicative : 120 000 € à 200 000 €');
  expect(t).toContain('Valeur indicative des titres : 65 000 € à 145 000 €');
  expect(t).toContain('Au-dessus de la fourchette simulée');
});

test('cas reprise chargé : cohérence avec l’énoncé (CA N = 560 k€) et mensualité sur 7 ans', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  await page.click('#exampleReprise');
  expect(norm(await result(page, 1).innerText())).toContain('CA théorique : 560 000 €');
  expect(norm(await result(page, 1).innerText())).toContain('Scénario dégradé : 85 chantiers, solde -18 850 €');
  expect(norm(await result(page, 2).innerText())).toContain('Mensualité indicative : 2 085 €');
});

test('les hypothèses saisies sont sauvegardées', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  await page.fill('#calc_jobs', '40');
  expect((await readStore(page)).fields.calc_jobs).toBe('40');
  await page.reload();
  await expect(page.locator('#calc_jobs')).toHaveValue('40');
});

test('contrôles de saisie : multiples incohérents, baisse > 100 %, valeur vide', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  await page.fill('#calc_high', '2');
  await expect(result(page, 3)).toContainText('Le multiple haut doit être supérieur ou égal au multiple bas');
  await page.fill('#calc_stress', '120');
  await expect(result(page, 1)).toContainText('comprise entre 0 et 100');
  await page.fill('#calc_price', '');
  await expect(result(page, 1)).toContainText('Complétez les valeurs numériques valides');
});

test('EBE retraité négatif : la méthode du multiple est écartée', async ({ page }) => {
  await prepare(page);
  await page.goto('missions.html');
  await page.fill('#calc_ebe3', '-20000');
  await expect(result(page, 3)).toContainText('n’est pas adaptée');
});

test('transfert d’un calcul au dossier avec avertissement sur les données fictives', async ({ page }) => {
  const { dialogs } = await prepare(page);
  await page.goto('missions.html');
  await page.locator('#lab section:nth-of-type(1) button').click();
  expect(dialogs[0]).toContain('chiffres fictifs');
  expect((await readStore(page)).fields.calcul_capacite).toContain('Hypothèses :');
});
