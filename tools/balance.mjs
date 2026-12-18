// Bateria de balanceamento: simula várias temporadas seguidas com o usuário no automático
// e imprime os números da liga ano a ano. Uso: node tools/balance.mjs [temporadas] [semente] [clube]
import { G, squad } from '../src/core/state.js';
import { simulateSeason, closeSeason, newSeason, takeJob, jobOffers } from '../src/core/career.js';
import { setSeed } from '../src/core/util.js';
import { freshGame } from '../tests/helpers.js';

const N = +(process.argv[2] || 20), SEED = +(process.argv[3] || 7), CLUB = +(process.argv[4] || 4);
setSeed(SEED);
freshGame(CLUB);
const r1 = (x) => Math.round(x * 10) / 10;
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const titles = {}, cdb = {}, lib = {};
const rows = [];
let t0 = Date.now();
/** Técnico automático "razoável": renova quem presta e completa o elenco com livres. */
function autoManager() {
  const sq = squad(G.my);
  const avg = mean(sq.map((p) => p.ovr));
  sq.forEach((p) => { if (p.c <= 1 && !p.loan && (p.ovr >= avg - 4 || p.age <= 21)) p.c = 2; });
  let n = squad(G.my).length;
  const free = Object.values(G.pl).filter((p) => p.t < 0).sort((a, b) => b.ovr - a.ovr);
  while (n < 24 && free.length) { const p = free.shift(); p.t = G.my; p.c = 2; n++; }
}
const expRank = [];
for (let s = 0; s < N; s++) {
  autoManager();
  { const d = G.teams[G.my].div; const ids = G.teams.map((t, i) => i).filter((i) => G.teams[i].div === d);
    const str = (i) => mean(squad(i).sort((a, b) => b.ovr - a.ovr).slice(0, 11).map((p) => p.ovr));
    expRank.push(1 + ids.filter((i) => str(i) > str(G.my)).length); }
  const before = Object.fromEntries(Object.values(G.pl).map((p) => [p.id, [p.ovr, p.age]]));
  simulateSeason();
  const fixtures = G.cal.flatMap((c) => c.fx.filter((f) => f.done && (f.comp === 'A' || f.comp === 'B')));
  const gpg = mean(fixtures.map((f) => f.hg + f.ag));
  const home = mean(fixtures.map((f) => (f.hg > f.ag ? 1 : 0))), draw = mean(fixtures.map((f) => (f.hg === f.ag ? 1 : 0)));
  const se = closeSeason();
  const dOfLater = (lo, hi) => mean(Object.values(G.pl).filter((p) => before[p.id] && before[p.id][1] >= lo && before[p.id][1] <= hi).map((p) => p.ovr - before[p.id][0]));
  const tbA = (await import('../src/core/state.js')).table('A');
  const teamsA = G.teams.map((t, i) => i).filter((i) => G.teams[i].div === 'A');
  const xiOvr = (i) => mean(squad(i).sort((a, b) => b.ovr - a.ovr).slice(0, 11).map((p) => p.ovr));
  const xs = teamsA.map(xiOvr);
  const reps = teamsA.map((i) => G.teams[i].rep);
  const all = Object.values(G.pl);
  const brA = all.filter((p) => p.t >= 0 && G.teams[p.t].div === 'A');
  const top100 = all.filter((p) => p.t >= 0).sort((a, b) => b.ovr - a.ovr).slice(0, 100);
  const scorers = all.filter((p) => p.t >= 0 && G.teams[p.t].div === 'A').sort((a, b) => b.g - a.g);
  const tn = (i) => (i >= 0 ? G.teams[i].s : '—');
  titles[tn(se.champs.A)] = (titles[tn(se.champs.A)] || 0) + 1;
  cdb[tn(se.champs.cdb)] = (cdb[tn(se.champs.cdb)] || 0) + 1;
  lib[tn(se.champs.lib)] = (lib[tn(se.champs.lib)] || 0) + 1;
  const ratings = brA.filter((p) => p.ap >= 10).map((p) => p.rs / p.ap);
  rows.push({
    s: G.season, gpg: r1(gpg), casa: Math.round(home * 100), emp: Math.round(draw * 100),
    camp: tn(se.champs.A), pts1: tbA[0].P, pts17: tbA[16].P, cdb: tn(se.champs.cdb), lib: tn(se.champs.lib),
    xiMed: r1(mean(xs)), xiMax: r1(Math.max(...xs)), xiMin: r1(Math.min(...xs)), repMed: r1(mean(reps)), repSd: r1(sd(reps)),
    top100: r1(mean(top100.map((p) => p.ovr))), idade: r1(mean(brA.map((p) => p.age))), jog: all.length, livres: all.filter((p) => p.t < 0).length,
    jov: 0, vet: 0, art: scorers[0] ? scorers[0].g : 0, nota: r1(mean(ratings)), eu: G.euSold.filter((x) => x.s === G.season).length,
    meu: `${tn(G.my)} ${se.div}${se.pos} (esp ${expRank[expRank.length - 1]})`, artN: scorers[0] ? `${scorers[0].n.split(' ').pop()} ${scorers[0].pos}${scorers[0].ovr}` : '', caixa: Math.round(G.cash / 1e6), torc: Math.round(G.fans), dir: G.conf, save: Math.round(JSON.stringify(G).length / 1024),
  });
  if (se.fired) { const o = jobOffers(); G.se = se; newSeason(); takeJob(o[0]); } else newSeason();
  const row = rows[rows.length - 1]; row.jov = r1(dOfLater(16, 21)); row.vet = r1(dOfLater(31, 40));
}
console.table(rows);
const sortObj = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
console.log('Títulos Série A:', sortObj(titles));
console.log('Copa do Brasil:', sortObj(cdb));
console.log('Libertadores:', sortObj(lib));
console.log(`Tempo: ${r1((Date.now() - t0) / 1000)} s para ${N} temporadas`);
const deltas = rows.map((r) => { const m = r.meu.match(/[AB](\d+) \(esp (\d+)\)/); return m ? +m[1] - +m[2] : 0; });
const tops = Object.values(titles).sort((a, b) => b - a);
const last = rows[rows.length - 1];
console.log('RESUMO', JSON.stringify({ seed: SEED, campeoes: Object.keys(titles).length, maiorDono: tops[0], top2: tops[0] + (tops[1] || 0), usuarioVsEsperado: r1(mean(deltas)), xiMedFinal: last.xiMed, top100Final: last.top100, idadeFinal: last.idade, artMax: Math.max(...rows.map((r) => r.art)), artMed: r1(mean(rows.map((r) => r.art))), pts1Max: Math.max(...rows.map((r) => r.pts1)), saveKB: last.save }));
