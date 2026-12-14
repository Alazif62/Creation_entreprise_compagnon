const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../../finance-model.js');
const J = require('../../jeu-events.js');

test('une même graine produit la même partie (événements et montants)', () => {
  assert.deepEqual(J.tirerPartie(4242), J.tirerPartie(4242));
  assert.notDeepEqual(J.tirerPartie(4242), J.tirerPartie(4243));
  assert.equal(J.tirerPartie(7).length, 6);
});

test('reprise : « passif découvert » toujours présent ; conflit d’associés seulement en équipe', () => {
  for (let s = 1; s < 40; s++) {
    assert.ok(J.tirerPartie(s, { reprise: true }).some(e => e.id === 'passif'));
    assert.ok(!J.tirerPartie(s).some(e => e.id === 'passif' || e.id === 'conflit'));
  }
});

test('les événements sont triés par mois et sans doublon', () => {
  const p = J.tirerPartie(99, { reprise: true, groupe: true });
  const mois = p.map(x => J.EVENTS.find(e => e.id === x.id).mois);
  assert.deepEqual(mois, [...mois].sort((a, b) => a - b));
  assert.equal(new Set(p.map(x => x.id)).size, p.length);
});

test('toutes les options de tous les événements produisent des états financiers valides', () => {
  for (const ev of J.EVENTS) {
    const ctx = ev.tirage(J.rng(1));
    for (const o of ev.options) {
      const h = J.rejouer(F.casReprise(), [{ id: ev.id, ctx }], [o.id]);
      const r = F.calculer(h);
      for (const c of r.compteResultat) assert.ok(Number.isFinite(c.resultatNet), `${ev.id}/${o.id}`);
      assert.ok(Number.isFinite(r.pointBas.solde), `${ev.id}/${o.id}`);
    }
  }
});

test('rejouer ne modifie pas les hypothèses de départ et un impayé réduit le résultat', () => {
  const h0 = F.defaults(), copie = JSON.stringify(h0);
  const h = J.rejouer(h0, [{ id: 'impaye', ctx: { montant: 5000 } }], ['perte']);
  assert.equal(JSON.stringify(h0), copie);
  const avant = F.calculer(h0).compteResultat[0], apres = F.calculer(h).compteResultat[0];
  assert.ok(Math.abs(apres.resultatAvantImpot - (avant.resultatAvantImpot - 5000)) < 0.01);
});
