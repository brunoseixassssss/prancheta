import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, squad } from '../src/core/state.js';
import { tryBuy, loanIn, wantWage } from '../src/core/transfers.js';
import { freshGame } from './helpers.js';

/** Melhor jogador de um clube da Série A que não é o do usuário. */
function target() {
  const t = G.teams.findIndex((x, i) => x.div === 'A' && i !== G.my);
  return squad(t).sort((a, b) => b.ovr - a.ovr)[0];
}

test('com a janela fechada não dá para comprar de outro clube', () => {
  freshGame(4);
  G.lp = 10;
  const p = target();
  const r = tryBuy(p, 1e9, 1e6, 3);
  assert.ok(!r.ok);
  assert.match(r.m, /janela/i);
});

test('pagar a multa rescisória obriga o clube a vender', () => {
  freshGame(4);
  const p = target();
  p.cl = 1000000;
  G.cash = 50000000;
  G.wcap = 1e9;
  const r = tryBuy(p, 1000000, wantWage(p) * 2, 3);
  assert.ok(r.ok, r.m);
  assert.equal(p.t, G.my);
});

test('titular de outro clube não é emprestado', () => {
  freshGame(4);
  G.wcap = 1e9;
  const p = target();
  p.age = 28;
  const r = loanIn(p, 1);
  assert.ok(!r.ok);
});
