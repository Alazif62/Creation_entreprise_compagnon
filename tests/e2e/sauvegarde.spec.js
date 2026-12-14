import { test, expect } from '@playwright/test';
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { prepare, readStore, writeStore, STORAGE_KEY } from './helpers.js';

const tmp = mkdtempSync(path.join(tmpdir(), 'lab-btp-'));
const jsonFile = (name, content) => { const p = path.join(tmp, name); writeFileSync(p, content); return p; };

test('les saisies du dossier sont conservées après rechargement', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  await page.fill('#titre', 'Atelier test');
  await page.fill('#profil', 'Compagnon menuisier');
  await page.reload();
  await expect(page.locator('#titre')).toHaveValue('Atelier test');
  await expect(page.locator('#profil')).toHaveValue('Compagnon menuisier');
});

test('missions, dossier et oral partagent la même sauvegarde (clé compagnons.projet.v2)', async ({ page }) => {
  const { dialogs } = await prepare(page);
  await page.goto('missions.html');
  for (const k of ['facts', 'decision', 'proof', 'author']) await page.fill(`#mission_creation_1_${k}`, `valeur ${k}`);
  await page.locator('#mission1 button', { hasText: 'Transférer' }).click();
  expect(dialogs.at(-1)).toContain('Preuve transférée');
  const store = await readStore(page);
  expect(store.version).toBe(2);
  expect(store.fields.preuve_mission_creation_1).toContain('Décision : valeur decision');
  await page.goto('atelier-projet.html');
  await expect(page.locator('#preuve_mission_creation_1')).toHaveValue(/Décision : valeur decision/);
});

test('le transfert d’une mission incomplète est refusé', async ({ page }) => {
  const { dialogs } = await prepare(page);
  await page.goto('missions.html');
  await page.fill('#mission_creation_2_facts', 'seulement les faits');
  await page.locator('#mission2 button', { hasText: 'Transférer' }).click();
  expect(dialogs.at(-1)).toContain('Renseignez les quatre rubriques');
  expect((await readStore(page)).fields.preuve_mission_creation_2).toBeUndefined();
});

test('export JSON : format version 2 avec fields et slides', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  await page.fill('#titre', 'Projet exporté');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  expect(dl.suggestedFilename()).toMatch(/^projet-compagnons-Projet-exporte-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  expect(Object.keys(data).sort()).toEqual(['fields', 'slides', 'version']);
  expect(data.version).toBe(2);
  expect(data.fields.titre).toBe('Projet exporté');
});

test('import JSON valide : restauration après confirmation', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  await page.setInputFiles('#import', jsonFile('ok.json', JSON.stringify({ version: 2, fields: { titre: 'Restauré', nom: 'A. B.' }, slides: { 0: { body: 'x', notes: 'y' } } })));
  await expect(page.locator('#titre')).toHaveValue('Restauré');
  const store = await readStore(page);
  expect(store.slides['0']).toEqual({ body: 'x', notes: 'y' });
});

test('import JSON : les valeurs non textuelles sont filtrées', async ({ page }) => {
  await prepare(page);
  await page.goto('atelier-projet.html');
  await page.setInputFiles('#import', jsonFile('mixte.json', JSON.stringify({ version: 2, fields: { titre: 'ok', piege: { a: 1 }, nombre: 3 }, slides: {} })));
  const store = await readStore(page);
  expect(store.fields).toEqual({ titre: 'ok' });
});

for (const [name, content] of [['invalide.json', '{pas du json'], ['ancien-format.json', JSON.stringify({ version: 1, data: {} })], ['tableau.json', JSON.stringify({ version: 2, fields: [], slides: {} })]]) {
  test(`import refusé sans perte de données : ${name}`, async ({ page }) => {
    const { dialogs } = await prepare(page);
    await page.goto('atelier-projet.html');
    await page.fill('#titre', 'À préserver');
    await page.setInputFiles('#import', jsonFile(name, content));
    await expect.poll(() => dialogs.at(-1)).toContain('invalide ou incompatible');
    await expect(page.locator('#titre')).toHaveValue('À préserver');
    expect((await readStore(page)).fields.titre).toBe('À préserver');
  });
}

test('une sauvegarde locale corrompue ne bloque pas le site', async ({ page }) => {
  const { errors } = await prepare(page);
  await page.goto('index.html');
  await writeStore(page, '{corrompu');
  for (const p of ['missions.html', 'atelier-projet.html', 'soutenance.html']) {
    await page.goto(p);
    await page.waitForLoadState('load');
  }
  expect(errors).toEqual([]);
  await page.goto('missions.html');
  await expect(page.locator('section.mission')).toHaveCount(6);
});

test('anciennes clés de stockage connues (portail_progression) non écrasées', async ({ page }) => {
  await prepare(page);
  await page.goto('index.html');
  await page.evaluate(() => localStorage.setItem('portail_progression', '{"temoin":true}'));
  await page.goto('atelier-projet.html');
  await page.fill('#titre', 'x');
  expect(await page.evaluate(() => localStorage.getItem('portail_progression'))).toBe('{"temoin":true}');
  expect(await page.evaluate(k => Object.keys(localStorage).includes(k), STORAGE_KEY)).toBe(true);
});

test('lot 0 bis : une sauvegarde illisible est conservée sous une autre clé avant toute nouvelle saisie', async ({ page }) => {
  await prepare(page);
  await page.goto('index.html');
  await writeStore(page, '{corrompu');
  await page.goto('atelier-projet.html');
  await page.fill('#titre', 'Nouveau départ');
  const kept = await page.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + '.illisible-')).map(x => localStorage.getItem(x)), STORAGE_KEY);
  expect(kept).toEqual(['{corrompu']);
  await page.goto('missions.html');   // pas de doublon si une autre page relit la même valeur
  expect(await page.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + '.illisible-')).length, STORAGE_KEY)).toBe(1);
});

test('lot 0 bis : le travail en cours est téléchargé et conservé avant un import', async ({ page }) => {
  const { dialogs } = await prepare(page);
  await page.goto('atelier-projet.html');
  await page.fill('#titre', 'Travail en cours');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.setInputFiles('#import', jsonFile('remplacement.json', JSON.stringify({ version: 2, fields: { titre: 'Autre projet' }, slides: {} }))),
  ]);
  expect(dialogs.at(-1)).toContain('avant-import');
  expect(dl.suggestedFilename()).toMatch(/^avant-import-Travail-en-cours-/);
  expect(JSON.parse(readFileSync(await dl.path(), 'utf8')).fields.titre).toBe('Travail en cours');
  await expect(page.locator('#titre')).toHaveValue('Autre projet');
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k + '.avant-import')).fields.titre, STORAGE_KEY)).toBe('Travail en cours');
});
