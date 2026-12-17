import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, P, squad, avail } from '../src/core/state.js';
import { simulateSeason, closeSeason, newSeason, advanceToMyMatch, quickMyDate } from '../src/core/career.js';
import { setSeed } from '../src/core/util.js';
import { migrate, valid } from '../src/core/save.js';
import { europeOffer, acceptOffer } from '../src/core/transfers.js';
import { fifaCall, clearNT, acceptNT, ntMatch } from '../src/core/world.js';
import { oppReport } from '../src/core/scouting.js';
import { freshGame } from './helpers.js';

test('mesma semente, mesma temporada (replays e bugs reproduzíveis)', () => {
  const run = () => {
    setSeed(2027);
    freshGame(4);
    for (let i = 0; i < 12; i++) { advanceToMyMatch(); quickMyDate(); }
    return JSON.stringify(G.cal.flatMap((c) => c.fx.filter((f) => f.done).map((f) => [f.h, f.a, f.hg, f.ag])));
  };
  assert.equal(run(), run());
});

test('estaduais no início da temporada, com campeões e clubes do interior', () => {
  setSeed(11);
  freshGame(4); // Bahia: Copa do Nordeste
  const first = G.cal[0];
  assert.equal(first.t, 'R');
  assert.ok(G.teams.some((t) => t.div === 'E'), 'faltam clubes do interior');
  const ne = G.regional.comps.find((c) => c.k === 'ne');
  assert.ok(ne && ne.teams.includes(G.my));
  simulateSeason();
  for (const c of G.regional.comps) assert.ok(c.champ >= 0, `${c.n} sem campeão`);
  // clubes do interior nunca entram nas Séries A e B
  for (const div of ['A', 'B']) assert.equal(G.teams.filter((t) => t.div === div).length, 20);
});

test('Copinha, prêmios, histórico e jornal ao longo da carreira', () => {
  setSeed(5);
  freshGame(0);
  assert.ok(G.copinha && G.copinha.champ >= 0 && P(G.copinha.star));
  simulateSeason();
  assert.ok(G.papers.length > 0 && G.papers[0].head);
  const se = closeSeason();
  assert.ok(se.awards && se.awards.craque && se.awards.team.length >= 10);
  newSeason();
  assert.ok(Object.values(G.pl).some((p) => p.car && p.car.length), 'histórico por temporada vazio');
  assert.equal(G.copinha.s, G.season);
});

test('Data FIFA tira convocados dos clubes e depois devolve', () => {
  setSeed(3);
  freshGame(0);
  fifaCall();
  const called = Object.values(G.pl).filter((p) => p.nt);
  assert.ok(called.length >= 20);
  assert.ok(called.every((p) => !avail(p)));
  clearNT();
  assert.ok(called.every((p) => !p.nt));
});

test('proposta da Europa: vender tira o jogador do Brasil e enche o caixa', () => {
  setSeed(8);
  freshGame(0); // Flamengo tem jogadores que interessam à Europa
  europeOffer();
  const o = G.offers.find((x) => x.eu);
  assert.ok(o, 'nenhuma proposta europeia');
  const cash = G.cash;
  acceptOffer(o.id);
  assert.equal(P(o.pid), undefined);
  assert.equal(G.cash, cash + o.amt);
  assert.equal(G.euSold[0].amt, o.amt);
});

test('relatório do adversário e migração de save antigo', () => {
  setSeed(1);
  freshGame(4);
  const r = oppReport(0);
  assert.ok(r.items.length >= 3);
  const old = structuredClone(G);
  old.v = 3;
  for (const k of ['fans', 'focus', 'setp', 'staff', 'ach', 'papers', 'awards', 'legends', 'euSold', 'nt', 'ntRec', 'stats']) delete old[k];
  const m = migrate(old);
  assert.ok(valid(m));
  assert.equal(m.fans, 55);
  assert.equal(squad(G.my).length > 0, true);
});

test('técnico da Seleção: convocação e amistoso na Data FIFA', () => {
  setSeed(21);
  freshGame(0);
  G.ntOffer = 1;
  acceptNT();
  fifaCall();
  assert.ok(G.ntPending && G.ntPending.pool.length >= 11);
  const r = ntMatch(G.ntPending.pool.slice(0, 11));
  assert.ok(r && r.ga >= 0 && r.gb >= 0);
  assert.equal(G.ntRec.w + G.ntRec.d + G.ntRec.l, 1);
  assert.ok(G.ach.includes('selecao'));
});
