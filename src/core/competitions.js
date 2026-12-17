// Calendário da temporada e competições: Séries A e B, Copa do Brasil, Libertadores e Sul-Americana.
import { G, msg, addResult, sortRows } from './state.js';
import { CDB_AFTER, CONT_AFTER, CDB_STAGES, CONT_STAGES, COMP, PRIZE, ROUNDS, REGIONS, REGIONAL_ROUNDS, CITY_UF } from './constants.js';
import { rnd, money } from './util.js';
import { bestXI } from './players.js';
import { shootout } from './engine.js';
/** @typedef {import('./types.js').Fixture} Fixture */

/** @template T @param {T[]} a @returns {T[]} */
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** @param {number[]} ids */
const byRep = (ids) => ids.slice().sort((a, b) => G.teams[b].rep - G.teams[a].rep);
/** @param {string} div */
export const teamsIn = (div) => G.teams.map((t, i) => (t.div === div ? i : -1)).filter((i) => i >= 0);

/** Turno e returno pelo método do círculo. @param {number[]} ids */
function roundRobin(ids) {
  const arr = shuffle(ids);
  const n = arr.length;
  /** @type {{h:number,a:number}[][]} */
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const rd = [];
    for (let i = 0; i < n / 2; i++) {
      let h = arr[i], a = arr[n - 1 - i];
      if ((i === 0 && r % 2) || (i > 0 && (r + i) % 2)) [h, a] = [a, h];
      rd.push({ h, a });
    }
    rounds.push(rd);
    arr.splice(1, 0, /** @type {number} */ (arr.pop()));
  }
  return [...rounds, ...rounds.map((rd) => rd.map((f) => ({ h: f.a, a: f.h })))];
}

const GROUP_MD = [[[0, 1], [2, 3]], [[3, 0], [1, 2]], [[0, 2], [3, 1]], [[1, 0], [3, 2]], [[0, 3], [2, 1]], [[2, 0], [1, 3]]];
const LETTERS = 'ABCDEFGH';

/** Monta o calendário e sorteia as copas da temporada. */
export function buildSeason() {
  const A = roundRobin(teamsIn('A')), B = roundRobin(teamsIn('B'));
  /** @type {import('./types.js').CalDate[]} */
  const cal = regionalDates();
  for (let lr = 0; lr < ROUNDS; lr++) {
    cal.push({ t: 'L', lr, label: `${lr + 1}ª rodada`, fx: [...A[lr].map((f) => ({ ...f, comp: 'A' })), ...B[lr].map((f) => ({ ...f, comp: 'B' }))] });
    const n = lr + 1;
    const ci = CDB_AFTER.indexOf(n);
    if (ci >= 0) {
      const st = ci >> 1, leg = (ci % 2) + 1;
      cal.push(/** @type {any} */ ({ t: 'C', comp: 'cdb', st, leg, label: `${COMP.cdb} · ${CDB_STAGES[st]} (${leg === 1 ? 'ida' : 'volta'})`, fx: [] }));
    }
    const k = CONT_AFTER.indexOf(n);
    if (k >= 0) {
      /** @type {any} */
      const d = { t: 'C', comp: 'cont', fx: [] };
      if (k < 6) { d.gmd = k; d.label = `Libertadores e Sul-Americana · grupos, ${k + 1}ª rodada`; }
      else if (k < 12) { d.st = (k - 6) >> 1; d.leg = ((k - 6) % 2) + 1; d.label = `Libertadores e Sul-Americana · ${CONT_STAGES[d.st]} (${d.leg === 1 ? 'ida' : 'volta'})`; }
      else { d.st = 3; d.leg = 0; d.label = 'Libertadores e Sul-Americana · Final'; }
      cal.push(d);
    }
  }
  G.cal = cal;
  G.d = 0;
  G.lp = 0;
  G.cups = { cdb: drawCdb(), lib: drawGroups('lib', G.qual.lib), sul: drawGroups('sul', G.qual.sul) };
}

/** @param {string} comp @param {number} st @param {number} leg */
const dateOf = (comp, st, leg) => G.cal.find((/** @type {any} */ c) => c.comp === comp && c.st === st && c.leg === leg);

/** Copa do Brasil: Série A inteira + os 12 maiores da Série B, em confrontos de ida e volta. */
function drawCdb() {
  const ids = byRep([...teamsIn('A'), ...byRep(teamsIn('B')).slice(0, 12)]);
  const p1 = shuffle(ids.slice(0, 16)), p2 = shuffle(ids.slice(16));
  const ties = p1.map((b, i) => ({ a: p2[i], b }));
  const cup = { name: COMP.cdb, teams: ids, stages: [{ ties }], champ: -1, out: /** @type {number[]} */ ([]) };
  fillTies('cdb', 0, ties);
  return cup;
}

/** @param {string} comp @param {number} st @param {{a:number,b:number}[]} ties */
function fillTies(comp, st, ties) {
  const d1 = dateOf(comp === 'cdb' ? 'cdb' : 'cont', st, 1), d2 = dateOf(comp === 'cdb' ? 'cdb' : 'cont', st, 2);
  ties.forEach((t) => {
    /** @type {any} */ (d1).fx.push({ h: t.a, a: t.b, comp });
    /** @type {any} */ (d2).fx.push({ h: t.b, a: t.a, comp });
  });
}

/** Fase de grupos: 32 clubes em 8 grupos de 4, potes por reputação. @param {string} comp @param {number[]} br */
function drawGroups(comp, br) {
  const taken = new Set([...G.qual.lib, ...G.qual.sul]);
  const foreign = byRep(teamsIn('F'));
  const need = 32 - br.length;
  const fx = comp === 'lib' ? foreign.slice(0, 25) : foreign.slice(25);
  const ids = byRep([...br, ...fx.filter((x) => !taken.has(x)).slice(0, need)]);
  const pots = [0, 1, 2, 3].map((k) => shuffle(ids.slice(k * 8, k * 8 + 8)));
  const groups = Array.from({ length: 8 }, (_, g) => pots.map((p) => p[g]).filter((x) => x != null));
  groups.forEach((gr, g) => {
    GROUP_MD.forEach((md, k) => {
      const d = G.cal.find((/** @type {any} */ c) => c.comp === 'cont' && c.gmd === k);
      md.forEach(([x, y]) => { if (gr[x] != null && gr[y] != null) /** @type {any} */ (d).fx.push({ h: gr[x], a: gr[y], comp, g }); });
    });
  });
  return { name: COMP[comp], teams: ids, groups, stages: /** @type {any[]} */ ([]), champ: -1, out: /** @type {number[]} */ ([]) };
}

/** Classificação de um grupo. @param {string} comp @param {number} g */
export function groupTable(comp, g) {
  const ids = G.cups[comp].groups[g];
  /** @type {Record<number, any>} */
  const rows = {};
  ids.forEach((/** @type {number} */ i) => (rows[i] = { i, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0, f: [] }));
  G.cal.forEach((/** @type {any} */ c) => {
    if (c.comp !== 'cont' || c.gmd == null) return;
    c.fx.forEach((/** @type {any} */ f) => { if (f.comp === comp && f.g === g && f.done) addResult(rows[f.h], rows[f.a], f.hg, f.ag); });
  });
  return sortRows(Object.values(rows));
}
export const groupName = (/** @type {number} */ g) => 'Grupo ' + LETTERS[g];

/** Resolve um confronto (ida e volta, ou jogo único) e devolve o vencedor. @param {string} comp @param {number} st @param {any} tie */
function resolveTie(comp, st, tie) {
  const dc = comp === 'cdb' ? 'cdb' : 'cont';
  const single = comp !== 'cdb' && st === 3;
  let ga, gb;
  if (single) {
    const f = /** @type {any} */ (dateOf(dc, 3, 0)).fx.find((/** @type {any} */ x) => x.comp === comp);
    ga = f.hg; gb = f.ag;
  } else {
    const f1 = /** @type {any} */ (dateOf(dc, st, 1)).fx.find((/** @type {any} */ x) => x.comp === comp && x.h === tie.a && x.a === tie.b);
    const f2 = /** @type {any} */ (dateOf(dc, st, 2)).fx.find((/** @type {any} */ x) => x.comp === comp && x.h === tie.b && x.a === tie.a);
    ga = f1.hg + f2.ag; gb = f1.ag + f2.hg;
  }
  tie.agg = [ga, gb];
  if (ga === gb) {
    /** @param {number} tid */
    const side = (tid) => ({ xi: G.teams[tid].xi || bestXI(tid), start: [] });
    const pen = shootout(/** @type {any} */ (side(tie.a)), /** @type {any} */ (side(tie.b)));
    tie.pen = pen;
    tie.w = pen[0] > pen[1] ? tie.a : tie.b;
  } else tie.w = ga > gb ? tie.a : tie.b;
  return tie.w;
}

/** @param {string} comp @param {number} st Prêmio por fase alcançada para o clube do usuário. */
function prize(comp, st) {
  const v = PRIZE[/** @type {'cdb'|'lib'|'sul'} */ (comp)][st];
  if (v) { G.cash += v; G.fin.push({ d: G.d, s: G.season, i: v, o: 0, tr: 1, cup: comp }); }
  return v || 0;
}

/** Avança as copas depois de uma data de meio de semana. @param {any} c */
export function afterCupDate(c) {
  if (c.comp === 'cdb') { if (c.leg === 2) advance('cdb', c.st); return; }
  if (c.gmd === 5) { finishGroups('lib'); finishGroups('sul'); return; }
  if (c.st != null && (c.leg === 2 || c.st === 3)) { advance('lib', c.st); advance('sul', c.st); }
}

/** @param {string} comp */
function finishGroups(comp) {
  const cup = G.cups[comp];
  const tabs = cup.groups.map((/** @type {any} */ _, /** @type {number} */ g) => groupTable(comp, g));
  /** @type {{a:number,b:number}[]} */
  const ties = [];
  for (let g = 0; g < 8; g += 2) {
    ties.push({ a: tabs[g + 1][1].i, b: tabs[g][0].i });
    ties.push({ a: tabs[g][1].i, b: tabs[g + 1][0].i });
  }
  const adv = new Set(ties.flatMap((t) => [t.a, t.b]));
  cup.teams.forEach((/** @type {number} */ t) => { if (!adv.has(t)) cup.out.push(t); });
  cup.stages.push({ ties });
  fillTies(comp, 0, ties);
  if (cup.teams.includes(G.my)) {
    if (adv.has(G.my)) { const v = prize(comp, 1); msg(`${cup.name}: classificado!`, `O ${G.teams[G.my].n} avançou às oitavas de final da ${cup.name}. Premiação: ${money(v)}.`); }
    else msg(`${cup.name}: eliminado`, `O ${G.teams[G.my].n} não passou da fase de grupos da ${cup.name}.`);
  }
}

/** @param {string} comp @param {number} st */
function advance(comp, st) {
  const cup = G.cups[comp];
  const stage = cup.stages[st];
  if (!stage || stage.done) return;
  stage.done = 1;
  const winners = stage.ties.map((/** @type {any} */ t) => resolveTie(comp, st, t));
  stage.ties.forEach((/** @type {any} */ t) => cup.out.push(t.w === t.a ? t.b : t.a));
  const last = comp === 'cdb' ? CDB_STAGES.length - 1 : CONT_STAGES.length - 1;
  const names = comp === 'cdb' ? CDB_STAGES : CONT_STAGES;
  const myTie = stage.ties.find((/** @type {any} */ t) => t.a === G.my || t.b === G.my);
  const pIdx = comp === 'cdb' ? st + 1 : st + 2;
  if (myTie) {
    const opp = myTie.a === G.my ? myTie.b : myTie.a;
    const pen = myTie.pen ? ` (${myTie.pen[myTie.a === G.my ? 0 : 1]} x ${myTie.pen[myTie.a === G.my ? 1 : 0]} nos pênaltis)` : '';
    if (myTie.w === G.my) {
      const v = prize(comp, pIdx);
      if (st === last) msg(`CAMPEÃO da ${cup.name}!`, `O ${G.teams[G.my].n} venceu o ${G.teams[opp].n} e é campeão da ${cup.name}${pen}! Premiação: ${money(v)}.`);
      else msg(`${cup.name}: classificado`, `O ${G.teams[G.my].n} eliminou o ${G.teams[opp].n} na fase "${names[st]}"${pen} e ganhou ${money(v)}.`);
    } else msg(`${cup.name}: eliminado`, `O ${G.teams[G.my].n} foi eliminado pelo ${G.teams[opp].n} na fase "${names[st]}"${pen}.`);
  }
  if (st === last) {
    cup.champ = winners[0];
    if (cup.champ !== G.my) msg(`${cup.name}: temos campeão`, `O ${G.teams[cup.champ].n} é o campeão da ${cup.name} ${G.season}.`);
    return;
  }
  const next = shuffle(winners);
  /** @type {{a:number,b:number}[]} */
  const ties = [];
  for (let i = 0; i < next.length; i += 2) {
    const [x, y] = G.teams[next[i]].rep >= G.teams[next[i + 1]].rep ? [next[i + 1], next[i]] : [next[i], next[i + 1]];
    ties.push({ a: x, b: y });
  }
  cup.stages.push({ ties });
  if (comp !== 'cdb' && st + 1 === 3) {
    /** @type {any} */ (dateOf('cont', 3, 0)).fx.push({ h: ties[0].b, a: ties[0].a, comp, neutral: 1 });
  } else fillTies(comp, st + 1, ties);
}

/** Competições em que o clube ainda está vivo. @param {number} tid */
export function aliveIn(tid) {
  const r = [];
  for (const k of ['cdb', 'lib', 'sul']) {
    const c = G.cups && G.cups[k];
    if (c && c.teams.includes(tid) && !c.out.includes(tid) && c.champ !== tid) r.push(k);
  }
  return r;
}

/** Vagas continentais do ano seguinte, a partir da classificação final da Série A e do campeão da Copa do Brasil. @param {any[]} tbA */
export function nextQualifiers(tbA) {
  const order = tbA.map((r) => r.i);
  const lib = order.slice(0, 6);
  const cdbChamp = G.cups.cdb.champ;
  if (cdbChamp >= 0 && !lib.includes(cdbChamp) && G.teams[cdbChamp].div === 'A') lib.push(cdbChamp);
  else lib.push(order.find((i) => !lib.includes(i)));
  const sul = order.filter((i) => !lib.includes(i)).slice(0, 6);
  return { lib, sul };
}

/* ---------- estaduais e regionais ---------- */

/** Clubes de cada competição regional (Séries A e B do estado + clubes do interior). */
export function regionalParticipants() {
  return REGIONS.map((r) => {
    const real = G.teams.map((t, i) => i).filter((i) => (G.teams[i].div === 'A' || G.teams[i].div === 'B') && r.uf.includes(/** @type {any} */ (CITY_UF)[G.teams[i].c]));
    const top = byRep(real).slice(0, r.max);
    const fill = G.teams.map((t, i) => i).filter((i) => G.teams[i].div === 'E' && /** @type {any} */ (G.teams[i]).reg === r.k);
    let ids = [...top];
    for (const f of fill) if (ids.length < r.min || ids.length % 2) ids.push(f);
    if (ids.length % 2) ids = ids.slice(0, -1);
    return { k: r.k, n: r.n, teams: ids, champ: -1 };
  }).filter((c) => c.teams.length >= 4 && c.teams.some((i) => G.teams[i].div !== 'E'));
}

/** Datas do início da temporada: turno único + final. */
function regionalDates() {
  const comps = regionalParticipants();
  G.regional = { comps };
  /** @type {any[]} */
  const dates = Array.from({ length: REGIONAL_ROUNDS }, (_, i) => ({ t: 'R', rr: i, label: `Estaduais e regionais · ${i + 1}ª rodada`, fx: [] }));
  for (const c of comps) {
    const rounds = roundRobin(c.teams).slice(0, c.teams.length - 1);
    rounds.forEach((rd, i) => { if (i < REGIONAL_ROUNDS) rd.forEach((f) => dates[i].fx.push({ ...f, comp: c.k })); });
  }
  dates.push({ t: 'R', fin: 1, label: 'Estaduais e regionais · finais', fx: [] });
  return dates;
}

/** Classificação de uma competição regional. @param {string} k */
export function regionalTable(k) {
  const c = G.regional && G.regional.comps.find((/** @type {any} */ x) => x.k === k);
  if (!c) return [];
  /** @type {Record<number, any>} */
  const rows = {};
  c.teams.forEach((/** @type {number} */ i) => (rows[i] = { i, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0, f: [] }));
  G.cal.forEach((/** @type {any} */ d) => {
    if (d.t !== 'R' || d.fin) return;
    d.fx.forEach((/** @type {any} */ f) => { if (f.comp === k && f.done && rows[f.h] && rows[f.a]) addResult(rows[f.h], rows[f.a], f.hg, f.ag); });
  });
  return sortRows(Object.values(rows));
}

/**
 * Depois de cada data regional: monta as finais e, depois delas, define os campeões.
 * Devolve a lista de campeões quando a final acontece. @param {any} c
 */
export function afterRegionalDate(c) {
  if (c.rr === REGIONAL_ROUNDS - 1) {
    const fin = /** @type {any} */ (G.cal.find((/** @type {any} */ d) => d.t === 'R' && d.fin));
    for (const comp of G.regional.comps) {
      const tb = regionalTable(comp.k);
      if (tb.length >= 2) fin.fx.push({ h: tb[0].i, a: tb[1].i, comp: comp.k, final: 1 });
    }
    return [];
  }
  if (!c.fin) return [];
  const champs = [];
  for (const f of c.fx) {
    const comp = G.regional.comps.find((/** @type {any} */ x) => x.k === f.comp);
    let w = f.hg > f.ag ? f.h : f.a;
    if (f.hg === f.ag) {
      /** @param {number} tid */
      const side = (tid) => ({ xi: G.teams[tid].xi || bestXI(tid), start: [] });
      f.pen = shootout(/** @type {any} */ (side(f.h)), /** @type {any} */ (side(f.a)));
      w = f.pen[0] > f.pen[1] ? f.h : f.a;
    }
    comp.champ = w;
    champs.push({ k: comp.k, n: comp.n, w, l: w === f.h ? f.a : f.h, pen: f.pen });
  }
  return champs;
}

