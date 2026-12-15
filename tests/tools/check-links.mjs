// Vérifie que chaque lien interne (href/src) de chaque page HTML pointe vers un fichier existant.
// Les ancres générées par JavaScript sont vérifiées par les tests Playwright (navigation.spec.js).
import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIP = new Set(['tests', '.git', 'node_modules', '.github', 'docs']);

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await htmlFiles(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const broken = [];
let count = 0;
for (const file of await htmlFiles(ROOT)) {
  const html = await readFile(file, 'utf8');
  for (const m of html.matchAll(/\s(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
    const url = m[1].trim();
    if (/^(https?:|mailto:|tel:|javascript:|data:|#)/i.test(url)) continue;
    count++;
    const clean = decodeURIComponent(url.split('#')[0].split('?')[0]);
    let target = path.resolve(path.dirname(file), clean);
    if (clean === '' ) continue;
    if (clean.endsWith('/')) target = path.join(target, 'index.html');
    try { await access(target); } catch { broken.push(`${path.relative(ROOT, file)} -> ${url}`); }
  }
}
if (broken.length) { console.error(`Liens internes cassés (${broken.length}) :\n  ` + broken.join('\n  ')); process.exit(1); }
console.log(`Liens internes : ${count} vérifiés, aucun lien cassé.`);
