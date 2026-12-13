import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, squad, avail } from '../src/core/state.js';
import { genAttrs, calcOvr, bestXI, value, shiftAttrs } from '../src/core/players.js';
import { POS, ATTRS } from '../src/core/constants.js';
import { freshGame } from './helpers.js';

test('atributos gerados batem com o geral pedido', () => {
  for (const pos of POS) {
    for (const ovr of [55, 68, 80, 88]) {
      for (let i = 0; i < 20; i++) {
        const a = genAttrs(pos, ovr);
        assert.equal(Object.keys(a).length, ATTRS.length);
        const got = calcOvr(/** @type {any} */ ({ pos, a }));
        assert.ok(Math.abs(got - ovr) <= 3, `${pos} pediu ${ovr}, veio ${got}`);
      }
    }
  }
});

test('melhor escalação tem 11 jogadores diferentes e disponíveis', () => {
  freshGame(4);
  for (let t = 0; t < G.teams.length; t += 7) {
    const xi = bestXI(t);
    const ids = xi.filter((x) => x != null);
    assert.equal(ids.length, 11);
    assert.equal(new Set(ids).size, 11);
    ids.forEach((id) => assert.ok(avail(G.pl[id])));
  }
});

test('valor cresce com o geral e evolução respeita o potencial ao longo do tempo', () => {
  freshGame(4);
  const p = squad(G.my)[0];
  const base = { ...p, a: { ...p.a } };
  assert.ok(value({ ...base, ovr: 80 }) > value({ ...base, ovr: 70 }));
  const before = p.ovr;
  shiftAttrs(p, 9);
  assert.ok(p.ovr >= before);
  shiftAttrs(p, -30);
  assert.ok(p.ovr < before + 3);
});
