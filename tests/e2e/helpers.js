import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const STORAGE_KEY = 'compagnons.projet.v2';

/** Toutes les pages HTML publiées (hors tests et docs). */
export function allPages(dir = ROOT, base = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (['tests', '.git', 'node_modules', 'docs', '.github'].includes(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...allPages(full, base + name + '/'));
    else if (name.endsWith('.html')) out.push(base + name);
  }
  return out.sort();
}

/** Prépare une page : réseau externe coupé (tests hors ligne), dialogues acceptés et mémorisés, erreurs JS collectées. */
export async function prepare(page) {
  const errors = [], dialogs = [];
  await page.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => { dialogs.push(d.message()); d.accept(); });
  return { errors, dialogs };
}

export async function readStore(page) {
  return page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), STORAGE_KEY);
}

export async function writeStore(page, value) {
  await page.evaluate(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)), [STORAGE_KEY, value]);
}

/** Neutralise window.print pour pouvoir inspecter le contenu préparé pour l'impression. */
export async function stubPrint(page) {
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
}
