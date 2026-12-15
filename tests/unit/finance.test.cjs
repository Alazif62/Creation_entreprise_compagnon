// Tests unitaires du moteur financier (node:test, inclus dans Node — aucune dépendance).
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../../finance-model.js');

const near = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b} (±${tol})`);
const sum = a => a.reduce((s, x) => s + x, 0);

test('échéancier : mensualité constante, capital intégralement remboursé', () => {
  const e = F.echeancier(30000, 4, 60);
  near(e.mensualite, 552.50, 0.01);
  near(sum(e.lignes.map(l => l.capital)), 30000, 0.01);
  near(e.lignes.at(-1).restant, 0, 0.01);
  near(sum(e.parAnnee.map(a => a.interets)), e.mensualite * 60 - 30000, 0.01);
  assert.equal(F.echeancier(12000, 0, 12).mensualite, 1000);
});

test('impôt sur les sociétés : taux réduit puis normal, nul si perte', () => {
  const imp = { tauxReduit: 15, plafondReduit: 42500, tauxNormal: 25 };
  assert.equal(F.impotSocietes(-5000, imp), 0);
  near(F.impotSocietes(40000, imp), 6000);
  near(F.impotSocietes(52500, imp), 42500 * 0.15 + 10000 * 0.25);
});

test('compte de résultat : enchaînement des soldes intermédiaires (cas Éco-Bois)', () => {
  const r = F.calculer(F.defaults());
  const c = r.compteResultat[0];
  near(c.ca, 44 * 4800); near(c.achats, 44 * 2300);
  near(c.margeBrute, c.ca - c.achats);
  near(c.valeurAjoutee, c.margeBrute - c.fraisGeneraux);
  near(c.ebe, c.valeurAjoutee - c.chargesPersonnel);
  near(c.ebe, 32600);
  near(c.resultatExploitation, c.ebe - c.dotations);
  near(c.dotations, 42000 / 5);
  near(c.resultatNet, c.resultatAvantImpot - c.impot);
  near(c.caf, c.resultatNet + c.dotations);
});

test('capacité, coût horaire et prix de revient', () => {
  const r = F.calculer(F.defaults());
  near(r.capacite.heuresDisponibles, 2 * 1607 * 0.7, 0.01);
  near(r.couts.chargesPersonnel, 36000 * 1.45);
  near(r.couts.coutHoraireMO, 52200 / 2249.8, 0.01);
  near(r.couts.deboursesSec, 2300 + 36 * r.couts.coutHoraireMO, 0.01);
  near(r.couts.prixRevient, r.couts.deboursesSec + r.couts.fraisParChantier, 0.01);
  assert.equal(r.capacite.chantiersMax, Math.floor(2249.8 / 36));
});

test('seuil de rentabilité : au CA seuil, le résultat avant impôt est nul', () => {
  const h = F.defaults();
  const r = F.calculer(h);
  const chantiersSeuil = r.seuil.ca / h.activite.prixMoyen;
  const h2 = JSON.parse(JSON.stringify(h)); h2.activite.chantiers[0] = chantiersSeuil;
  near(F.calculer(h2).compteResultat[0].resultatAvantImpot, 0, 0.01);
});

test('trésorerie mensuelle : CA réparti intégralement, encaissements décalés', () => {
  const h = F.defaults(); h.bfr.delaiClients = 0; h.bfr.delaiFournisseurs = 0;
  const r = F.calculer(h);
  const apports = 24000 + 30000;
  const encaisse = sum(r.tresorerie.map(t => t.encaissements)) - apports;
  near(encaisse, r.compteResultat[0].ca, 0.01);
  const r60 = F.calculer({ ...h, bfr: { delaiClients: 60, delaiFournisseurs: 0 } });
  assert.ok(r60.pointBas.solde < r.pointBas.solde, 'un délai client plus long doit creuser la trésorerie');
});

test('plan de financement : soldes cumulés et BFR cohérents', () => {
  const r = F.calculer(F.defaults());
  near(r.bfr[0], 211200 * 30 / 360 - 101200 * 30 / 360, 0.01);
  near(r.planFinancement[2].cumul, sum(r.planFinancement.map(p => p.solde)), 0.01);
  near(r.planFinancement[0].ressources.emprunts, 30000);
  near(r.planFinancement[0].besoins.investissements, 42000);
});

test('scénarios et sensibilité : ordre logique', () => {
  const s = F.scenarios(F.defaults());
  const rn = id => s.find(x => x.id === id).resultatsNets[0];
  assert.ok(rn('pessimiste') < rn('central') && rn('central') < rn('optimiste'));
  const sens = F.sensibilite(F.defaults());
  assert.equal(sens[0].variable, 'prix', 'le prix est la variable la plus sensible dans le cas de référence');
  for (const x of sens) assert.ok(x.amplitude >= 0);
});

test('hypothèses vides : pas de NaN ni d’exception', () => {
  const h = F.defaults(); h.activite = { chantiers: [0, 0, 0], prixMoyen: 0, coutVariable: 0, heuresParChantier: 0 }; h.capacite.personnes = 0;
  const r = F.calculer(h);
  for (const c of r.compteResultat) for (const v of Object.values(c)) assert.ok(!Number.isNaN(v));
});
