import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, table } from '../src/core/state.js';
import { simulateSeason, closeSeason, newSeason } from '../src/core/career.js';
import { ROUNDS } from '../src/core/constants.js';
import { freshGame } from './helpers.js';

test('uma temporada inteira: calendário, tabelas, copas e equilíbrio', () => {
  freshGame(4);
  // ninguém joga duas vezes na mesma data
  for (const c of G.cal) {
    const seen = new Set();
    for (const f of c.fx) {
      assert.ok(!seen.has(f.h) && !seen.has(f.a), `clube repetido em ${c.label}`);
      seen.add(f.h); seen.add(f.a);
    }
  }
  simulateSeason();
  assert.equal(G.d, G.cal.length);
  assert.equal(G.lp, ROUNDS);
  let goals = 0, games = 0;
  for (const c of G.cal) for (const f of c.fx) { assert.ok(f.done, `jogo não disputado em ${c.label}`); if (c.t === 'L') { goals += f.hg + f.ag; games++; } }
  const gpg = goals / games;
  assert.ok(gpg > 1.9 && gpg < 3.1, `média de gols fora do esperado: ${gpg.toFixed(2)}`);
  for (const div of ['A', 'B']) {
    const tb = table(div);
    assert.equal(tb.length, 20);
    tb.forEach((r) => assert.equal(r.J, ROUNDS));
    const pts = tb.reduce((s, r) => s + r.P, 0);
    const draws = tb.reduce((s, r) => s + r.E, 0) / 2;
    assert.equal(pts, 380 * 3 - draws);
  }
  for (const k of ['cdb', 'lib', 'sul']) assert.ok(G.cups[k].champ >= 0, `${k} sem campeão`);
});

test('virada de temporada: acesso, rebaixamento e novo calendário', () => {
  freshGame(25);
  simulateSeason();
  const se = closeSeason();
  const down = [...se.down], up = [...se.up];
  newSeason();
  if (G.fired) G.fired = 0;
  assert.equal(G.season, 2028);
  down.forEach((i) => assert.equal(G.teams[i].div, 'B'));
  up.forEach((i) => assert.equal(G.teams[i].div, 'A'));
  assert.equal(G.teams.filter((t) => t.div === 'A').length, 20);
  assert.equal(G.teams.filter((t) => t.div === 'B').length, 20);
  assert.equal(G.d, 0);
  assert.ok(G.cal.length > ROUNDS);
  assert.equal(G.qual.lib.length, 7);
});
