// Guarda-costas do balanceamento: valores encontrados com tools/balance.mjs (20 temporadas, 4 sementes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, squad } from '../src/core/state.js';
import { simulateSeason, closeSeason, newSeason, takeJob, jobOffers } from '../src/core/career.js';
import { setSeed } from '../src/core/util.js';
import { freshGame } from './helpers.js';

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const xiA = () => mean(G.teams.map((t, i) => i).filter((i) => G.teams[i].div === 'A').map((i) => mean(squad(i).sort((a, b) => b.ovr - a.ovr).slice(0, 11).map((p) => p.ovr))));

test('quatro temporadas: sem inflação de jogadores, sem inchaço do save, sem supertime', () => {
  setSeed(99);
  freshGame(4);
  const xi0 = xiA();
  const n0 = Object.keys(G.pl).length;
  for (let s = 0; s < 4; s++) {
    simulateSeason();
    const se = closeSeason();
    if (se.fired) { const o = jobOffers(); newSeason(); takeJob(o[0]); } else newSeason();
  }
  const xi1 = xiA();
  assert.ok(Math.abs(xi1 - xi0) < 2, `força média dos titulares mudou demais: ${xi0.toFixed(1)} → ${xi1.toFixed(1)}`);
  assert.ok(Object.keys(G.pl).length < n0 * 1.15, 'o número de jogadores cresce sem parar');
  assert.ok(Object.values(G.pl).filter((p) => p.t < 0).length <= 300, 'lista de livres sem limite');
  const ages = Object.values(G.pl).filter((p) => p.t >= 0 && G.teams[p.t].div === 'A').map((p) => p.age);
  assert.ok(mean(ages) > 24.5 && mean(ages) < 29, `idade média irreal: ${mean(ages).toFixed(1)}`);
  const xis = G.teams.map((t, i) => i).filter((i) => G.teams[i].div === 'A').map((i) => mean(squad(i).sort((a, b) => b.ovr - a.ovr).slice(0, 11).map((p) => p.ovr)));
  assert.ok(Math.max(...xis) - mean(xis) < 9, 'um time ficou forte demais em relação à liga');
});
