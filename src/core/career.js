// Carreira: criação, avanço do calendário, semana, diretoria e virada de temporada.
import { G, setG, P, squad, wageBill, winOpen, msg, table, posOf, fxOf, myDiv, seasonOver } from './state.js';
import { F, POS, TR, TGT, COMP, PRIZE, FOCUS, FIFA_AFTER, CHALLENGES } from './constants.js';
import { rnd, ri, clamp, pick, money } from './util.js';
import { value, addPlayer, genPlayer, bestXI, fixXI, shiftAttrs } from './players.js';
import { newMatch, step, simulate, finalize } from './engine.js';
import { buildSeason, afterCupDate, nextQualifiers, teamsIn, afterRegionalDate } from './competitions.js';
import { scoutTick, sawTeam } from './scouting.js';
import { afterMyMatch, moodTick, leaderBoost } from './people.js';
import { makeAIOffer, aiMarket, returnLoans, europeOffer, aiEurope } from './transfers.js';
import { save } from './save.js';
import { createInterior, playCopinha, fifaCall, clearNT, fansAdd, fansWeek, staffBill } from './world.js';
import { unlock, matchAch, seasonAwards, recordCareers, seasonAch, legendCheck } from './awards.js';
import { printPaper } from './paper.js';
/** @typedef {import('./types.js').Player} Player */

const MIN_POS = { GOL: 3, ZAG: 4, LAT: 3, VOL: 3, MEI: 3, ATA: 3 };

/** Completa elencos curtos com jogadores gerados. @param {number} tid @param {number} size @param {string} nat */
export function fillSquad(tid, size, nat) {
  const rep = G.teams[tid].rep;
  for (const pos of POS) {
    const n = squad(tid).filter((p) => p.pos === pos).length;
    for (let k = n; k < MIN_POS[/** @type {keyof typeof MIN_POS} */ (pos)]; k++) genPlayer(pos, 46 + rep * 0.3, tid, undefined, nat);
  }
  while (squad(tid).length < size) genPlayer(pick(POS), 46 + rep * 0.3 - 3, tid, ri(18, 30), nat);
}

/** @param {Player} p */
const maybeClause = (p) => { if (rnd() < 0.4) p.cl = Math.round((value(p) * ri(15, 30)) / 10 / 100000) * 100000; };

/**
 * @param {string} mgr @param {number} my índice do clube (Série A primeiro, depois Série B)
 * @param {any} ds base de dados no formato v2 (ver datasets.js)
 * @param {string} [chal] desafio escolhido
 */
export function newGame(mgr, my, ds, chal) {
  setG(/** @type {any} */ ({
    v: 4, league: ds.name || 'Brasileirão', mgr, my, season: ds.season || 2027, nid: 1, mid: 1, teams: [], pl: {}, cal: [], d: 0, lp: 0,
    cups: null, qual: { lib: [], sul: [] }, cash: 0, wcap: 0, conf: 60, tgt: 10, train: 'normal', inbox: [], offers: [], fin: [], hist: [], gains: {},
    known: {}, scout: [], scoutLvl: 0, news: [], press: { pre: -1, post: -1, risk: 0 }, fired: 0,
    fans: 55, focus: 'eq', setp: { ck: null, fk: null, pk: null, mark: 0 },
    staff: { aux: { n: 'Auxiliar da casa', lvl: 1 }, fis: { n: 'Preparador da casa', lvl: 1 }, ana: { n: 'Analista da casa', lvl: 1 } },
    ach: [], papers: [], awards: {}, legends: [], euSold: [], nt: 0, ntRec: { w: 0, d: 0, l: 0, games: [] },
    stats: { derbyL: 0, unbeaten: 0, z4at30: 0 }, copinha: null, regional: null, chal: null,
  }));
  for (const dv of ds.divisions) {
    for (const c of dv.clubs) {
      const i = G.teams.length;
      G.teams.push({ n: c.n, c: c.c || '', s: c.s, c1: c.c1, c2: c.c2, ...(c.k ? { k: c.k, c3: c.c3 } : {}), rep: c.rep, div: dv.div, form: pick(Object.keys(F)), ment: 'eq', xi: null });
      (c.players || []).forEach((/** @type {any} */ p) => addPlayer(p, i, c.rep));
      fillSquad(i, 22, 'BRA');
    }
  }
  for (const c of ds.foreign || []) {
    const i = G.teams.length;
    G.teams.push({ n: c.n, c: c.c || '', s: c.s, c1: c.c1, c2: c.c2, ...(c.k ? { k: c.k, c3: c.c3 } : {}), rep: c.rep, div: 'F', cc: c.cc || 'ARG', form: pick(Object.keys(F)), ment: 'eq', xi: null });
    fillSquad(i, 22, c.cc || 'ARG');
  }
  G.teams.forEach((t) => { t.base = t.rep; });
  createInterior(fillSquad);
  for (let i = 0; i < 45; i++) genPlayer(pick(POS), ri(52, 68), -1, ri(19, 33)).c = 0;
  Object.values(G.pl).forEach((p) => { if (p.t >= 0 && p.t !== my) maybeClause(p); });
  /** @param {string[]|undefined} names @param {number} n @param {number[]} skip */
  const pickQ = (names, n, skip) => {
    const byName = (names || []).map((x) => G.teams.findIndex((t) => t.n === x && t.div === 'A')).filter((i) => i >= 0);
    const rest = teamsIn('A').filter((i) => !byName.includes(i) && !skip.includes(i)).sort((a, b) => G.teams[b].rep - G.teams[a].rep);
    return [...byName, ...rest].slice(0, n);
  };
  G.qual.lib = pickQ(ds.libertadores, 7, []);
  G.qual.sul = pickQ(ds.sulamericana, 6, G.qual.lib);
  G.teams.forEach((t, i) => { if (i !== my) t.xi = bestXI(i); });
  const t = G.teams[my];
  t.form = '4-3-3';
  t.roles = undefined;
  t.xi = bestXI(my);
  G.cash = Math.round((t.rep * t.rep * 2200) / 100000) * 100000;
  G.wcap = Math.round((wageBill() * 1.12) / 1000) * 1000;
  const ch = chal ? CHALLENGES.find((x) => x.id === chal) : null;
  if (ch) {
    G.chal = { id: ch.id, end: G.season + ch.seasons - 1 };
    if (ch.cash != null) G.cash = ch.cash;
    if (ch.id === 'reconstrucao') G.fans = 35;
  }
  playCopinha();
  buildSeason();
  setTarget();
  cupEntryPrizes();
  msg('Bem-vindo ao ' + t.n, `A diretoria do ${t.n} dá as boas-vindas a ${G.mgr}. Objetivo na ${COMP[/** @type {'A'|'B'} */ (t.div)]}: ${tgtText().toLowerCase()}. Você tem ${money(G.cash)} em caixa e teto salarial de ${money(G.wcap)} por semana. A janela de transferências está aberta até a 3ª rodada.`);
  const star = squad(my).sort((a, b) => b.ovr - a.ovr)[0];
  const kid = squad(my).filter((p) => p.age <= 20).sort((a, b) => b.pot - a.pot)[0];
  if (ch) msg(`Desafio: ${ch.t}`, ch.d);
  msg('Relatório do auxiliar técnico', `O destaque do elenco é ${star.n} (${star.pos}, ${star.ovr}).` + (kid ? ` Fique de olho em ${kid.n}, de ${kid.age} anos: tem potencial para chegar a ${kid.pot}.` : '') + ' Revise a escalação e as funções táticas na aba Tática antes da estreia.');
  save();
}

/** Prêmio de participação nas copas em que o usuário entra. */
function cupEntryPrizes() {
  for (const k of /** @type {('cdb'|'lib'|'sul')[]} */ (['cdb', 'lib', 'sul'])) {
    if (!G.cups[k].teams.includes(G.my)) continue;
    G.cash += PRIZE[k][0];
    msg(`${COMP[k]} ${G.season}`, `O ${G.teams[G.my].n} está na ${COMP[k]}. Cota de participação: ${money(PRIZE[k][0])}. Acompanhe na aba Copas.`);
  }
}

export const tgtText = () => /** @type {any} */ (TGT)[myDiv()][G.tgt] || '';

/** Objetivo da diretoria conforme a reputação do clube na sua divisão. */
export function setTarget() {
  const div = myDiv();
  const order = teamsIn(div).sort((a, b) => G.teams[b].rep - G.teams[a].rep);
  const rk = order.indexOf(G.my) + 1;
  G.tgt = div === 'A' ? (rk <= 3 ? 3 : rk <= 6 ? 6 : rk <= 12 ? 10 : rk <= 16 ? 14 : 16) : (rk <= 4 ? 4 : rk <= 10 ? 8 : rk <= 16 ? 12 : 16);
}

/* ---------- avanço do calendário ---------- */

/** Simula as datas em que o usuário não joga, até chegar a um jogo dele. Devolve os nomes das datas puladas. */
export function advanceToMyMatch() {
  /** @type {string[]} */
  const skipped = [];
  while (!seasonOver() && !fxOf(G.d) && !G.fired) {
    skipped.push(G.cal[G.d].label);
    closeDate(null);
  }
  return skipped;
}

/** Cria a partida do usuário na data atual (chame advanceToMyMatch antes). */
export function myMatch() {
  const f = fxOf(G.d);
  if (!f) return null;
  leaderBoost();
  const m = newMatch(f);
  const tie = aggInfo(f);
  if (tie) { m.sides[0].agg = tie[0]; m.sides[1].agg = tie[1]; }
  return m;
}

/** Placar da ida num jogo de volta, do ponto de vista do mandante da volta. @param {any} f @param {number} [d] */
export function aggInfo(f, d = G.d) {
  const c = /** @type {any} */ (G.cal[d]);
  if (!c || c.t !== 'C' || c.leg !== 2) return null;
  const st = c.st;
  const d1 = G.cal.find((/** @type {any} */ x) => x.comp === c.comp && x.st === st && x.leg === 1);
  const f1 = d1 && d1.fx.find((/** @type {any} */ x) => x.comp === f.comp && x.h === f.a && x.a === f.h);
  return f1 && f1.done ? [f1.ag, f1.hg] : null;
}

/** Fecha a data atual depois do jogo do usuário. Devolve { d, res, fired }. @param {any} m */
export function finishMyDate(m) {
  finalize(m);
  afterMyMatch(m);
  const opp = m.sides.find((/** @type {any} */ s) => s.tid !== G.my);
  sawTeam(opp.tid);
  const me = m.sides.find((/** @type {any} */ s) => s.tid === G.my);
  const res = me.g > opp.g ? 'W' : me.g < opp.g ? 'D' : 'E';
  const d = G.d;
  matchAch(m, res);
  const big = Math.abs(me.g - opp.g) >= 3;
  const home = m.fx.h === G.my && !m.fx.neutral ? 3 : m.fx.a === G.my && !m.fx.neutral ? -3 : 0;
  const expct = 1 / (1 + Math.exp(-(G.teams[G.my].rep - G.teams[opp.tid].rep + home) / 8));
  const got = res === 'W' ? 1 : res === 'E' ? 0.5 : 0;
  fansAdd((got - expct) * 5 * (m.derby ? 1.6 : 1) * (big ? 1.3 : 1), res === 'D' && m.derby ? 'depois da derrota no clássico' : res === 'W' && m.derby ? 'depois da vitória no clássico' : undefined);
  if (m.derby && res === 'D' && /** @type {any} */ (G.cal[d]).t === 'L') G.stats.derbyL++;
  const fired = closeDate(res);
  return { d, res, fired };
}

/** Simula o jogo do usuário sem assistir. */
export function quickMyDate() {
  const m = myMatch();
  if (!m) return null;
  m.auto = true;
  while (!m.end) step(m);
  return { m, ...finishMyDate(m) };
}

/** Simula os outros jogos da data e processa a semana. Devolve true se o técnico foi demitido. @param {string|null} res */
function closeDate(res) {
  const c = G.cal[G.d];
  c.fx.forEach((f) => { if (!f.done) simulate(f); });
  let fired = false;
  if (c.t === 'L') {
    G.lp++;
    if (G.ntClear && G.lp >= G.ntClear) clearNT();
    weekly();
    if (res) fired = boardUpdate(res);
    printPaper(G.d);
    if (FIFA_AFTER.includes(G.lp)) fifaCall();
  } else if (c.t === 'R') {
    weekly();
    regionalDone(afterRegionalDate(c));
  } else {
    midweek();
    afterCupDate(c);
  }
  G.d++;
  if (G.teams[G.my].xi) fixXI();
  save();
  return fired;
}

/** Campeões estaduais e regionais. @param {any[]} champs */
function regionalDone(champs) {
  if (!champs.length) return;
  const mine = champs.find((x) => x.w === G.my);
  const lost = champs.find((x) => x.l === G.my);
  if (mine) {
    G.cash += 2000000; G.conf = clamp(G.conf + 6, 0, 100);
    fansAdd(12, `com o título do ${mine.n}`);
    unlock('regional');
  } else if (lost) fansAdd(-6, `com o vice no ${lost.n}`);
  msg('Estaduais e regionais', champs.map((x) => `${x.n}: ${G.teams[x.w].n}${x.pen ? ' (nos pênaltis)' : ''}`).join(' · ') + '.' + (mine ? ` Título para o ${G.teams[G.my].n}! Prêmio de ${money(2000000)}.` : ''));
  G.news.unshift(...champs.map((x) => `${G.teams[x.w].n} é campeão do ${x.n}`));
  G.news.length = Math.min(G.news.length, 40);
}

function midweek() {
  for (const p of Object.values(G.pl)) p.fit = Math.min(100, p.fit + 9);
}

/** Ritmo da evolução semanal dos jovens (calibrado com tools/balance.mjs). */
const GROW = 0.2;

function weekly() {
  const tr = TR[/** @type {keyof typeof TR} */ (G.train)] || TR.normal;
  const my = G.my;
  for (const p of Object.values(G.pl)) {
    const mine = p.t === my;
    const t = mine ? tr : TR.normal;
    p.fit = Math.min(100, p.fit + t.rec + (mine ? G.staff.fis.lvl - 1 : 0));
    if (p.inj > 0) p.inj--;
    if (p.t < 0) continue;
    const loaned = p.loan && p.loan.from === my ? 1.3 : 1;
    const coach = mine ? 1 + 0.06 * (G.staff.aux.lvl - 1) : 1;
    if (p.age <= 24 && p.ovr < p.pot && rnd() < GROW * ((p.pot - p.ovr) / 45) * t.g * loaned * coach * (p.age <= 20 ? 1.3 : 1)) {
      const before = p.ovr;
      shiftAttrs(p, 3);
      if (p.ovr > p.pot) p.pot = p.ovr;
      if (mine && p.ovr > before) G.gains[p.id] = (G.gains[p.id] || 0) + (p.ovr - before);
    }
    if (p.age >= 31 && rnd() < (p.age >= 33 ? 0.05 : 0.025)) { shiftAttrs(p, -3); if (p.pot > p.ovr) p.pot = Math.max(p.ovr, p.pot - 1); }
    // foco de treino: pequenos ganhos nos atributos treinados
    const fo = FOCUS[/** @type {keyof typeof FOCUS} */ (G.focus)];
    if (mine && fo && fo.a.length && p.age <= 29 && rnd() < 0.08) {
      const k = pick(fo.a);
      if (p.a[k] < Math.min(99, p.pot + 8)) p.a[k]++;
    }
    if (mine && G.train === 'intensa' && !p.inj && rnd() < 0.006 * (1.1 - 0.1 * G.staff.fis.lvl)) {
      p.inj = ri(1, 3);
      msg('Lesão no treino', `${p.n} se machucou no treino intenso e desfalca o time por ${p.inj} rodada(s).`);
    }
    p.mor += (65 - p.mor) * 0.05;
  }
  // finanças: TV, patrocínio e bilheteria (somada em G.wk) contra salários
  const tm = G.teams[my];
  const wages = wageBill();
  const tv = tm.div === 'A' ? 220000 : 90000, sp = Math.round(tm.rep * (tm.div === 'A' ? 2500 : 1500) * (0.85 + G.fans / 330));
  const staff = staffBill();
  G.cash += tv + sp - wages - staff;
  G.fin.push({ d: G.d, lp: G.lp, s: G.season, i: tv + sp + (G.wk || 0), o: wages + staff });
  fansWeek();
  if (G.fin.length > 50) G.fin.shift();
  G.wk = 0;
  scoutTick();
  moodTick();
  if (G.lp % 6 === 0) {
    const gs = Object.entries(G.gains).map(([id, v]) => (P(id) && P(id).t === my ? `${P(id).n} (+${v})` : null)).filter(Boolean);
    msg('Relatório de treinos', gs.length ? 'Evoluíram nas últimas semanas: ' + gs.join(', ') + '.' : 'Nenhum jogador evoluiu de forma visível nas últimas semanas. Treinos mais intensos aceleram a evolução dos jovens, mas cansam o elenco.');
    G.gains = {};
  }
  G.offers = G.offers.filter((o) => o.exp > G.lp && P(o.pid) && P(o.pid).t === my);
  if (winOpen()) {
    const mine = squad(my).filter((p) => !p.loan);
    mine.filter((p) => p.lst).forEach((p) => { if (rnd() < 0.4) makeAIOffer(p, 0.75 + rnd() * 0.45); });
    if (rnd() < 0.18) { const p = pick(mine.filter((x) => x.ovr >= 64 && !x.lst)); if (p) makeAIOffer(p, 1.05 + rnd() * 0.4); }
    if (G.lp >= 1 && rnd() < 0.22) europeOffer();
    const news = [...aiMarket(), ...(rnd() < 0.3 ? aiEurope() : [])];
    if (news.length) { G.news.unshift(...news); G.news.length = Math.min(G.news.length, 40); msg('Mercado da bola', news.join('. ') + '.'); }
  }
  if (G.lp === 17) msg('Janela de transferências aberta', 'A janela do meio da temporada abriu e vai até a 22ª rodada. Bom momento para reforçar o elenco, emprestar jovens ou fazer caixa.');
  if (G.lp === 2) msg('Janela fecha em breve', 'A janela de transferências fecha depois da próxima rodada.');
  if (G.lp === 30 && posOf(table(myDiv()), my) >= 17) G.stats.z4at30 = 1;
  if (G.lp === 30) {
    const ex = squad(my).filter((p) => p.c <= 1 && !p.loan);
    if (ex.length) msg('Contratos terminando', `Estes jogadores ficam livres no fim da temporada se não renovarem: ${ex.map((p) => p.n).join(', ')}. Renove pela ficha do jogador no Elenco.`);
  }
}

/** Atualiza a confiança da diretoria. Devolve true se o técnico foi demitido. @param {string} res */
function boardUpdate(res) {
  const pos = posOf(table(myDiv()), G.my);
  let d = res === 'W' ? 2 : res === 'D' ? -2 : 0;
  if (G.lp >= 5) d += clamp((G.tgt - pos) * 0.4, -3, 3);
  if (G.fans < 25) d -= 1;
  G.conf = clamp(Math.round(G.conf + d), 0, 100);
  if (G.lp >= 8 && G.conf <= 5) {
    G.fired = 1;
    G.fireReason = 'A diretoria perdeu a confiança no seu trabalho depois da sequência de maus resultados.';
    msg('Você foi demitido', G.fireReason);
    return true;
  }
  if (G.conf <= 20 && G.lp % 4 === 0) msg('Recado da diretoria', 'A diretoria está preocupada com a campanha. Os resultados precisam melhorar logo.');
  return false;
}

/* ---------- fim de temporada ---------- */

/** Fecha a temporada uma única vez (premiação, veredito) e guarda o resumo em G.se. */
export function closeSeason() {
  if (G.se) return G.se;
  const div = myDiv();
  const tbA = table('A'), tbB = table('B');
  const tb = div === 'A' ? tbA : tbB;
  const pos = posOf(tb, G.my);
  const prize = div === 'A' ? (21 - pos) * 900000 + (pos === 1 ? 8000000 : 0) : (21 - pos) * 300000 + (pos <= 4 ? 3000000 : 0);
  G.cash += prize;
  const scorers = Object.values(G.pl).filter((p) => p.t >= 0 && G.teams[p.t].div === div).sort((a, b) => b.g - a.g);
  const top = scorers[0];
  let verdict, fired = false;
  if (div === 'B' && pos <= 4) { verdict = 'ACESSO CONQUISTADO! O clube volta à Série A e a diretoria está em festa.'; G.conf = clamp(G.conf + 25, 0, 100); }
  else if (pos > 16) { verdict = div === 'A' ? 'O time foi rebaixado. A diretoria decidiu encerrar o seu trabalho.' : 'O time terminou na zona de rebaixamento da Série B. A diretoria decidiu encerrar o seu trabalho.'; fired = true; }
  else if (pos > G.tgt + 5) { verdict = `Terminar em ${pos}º ficou muito abaixo do objetivo (${tgtText().toLowerCase()}). Você foi demitido.`; fired = true; }
  else if (pos <= G.tgt) { verdict = 'Objetivo cumprido! A diretoria está satisfeita e conta com você para a próxima temporada.'; G.conf = clamp(G.conf + 20, 0, 100); }
  else { verdict = 'O objetivo não foi cumprido, mas a diretoria vai te dar mais uma chance.'; G.conf = clamp(G.conf - 15, 0, 100); }
  const champs = { A: tbA[0].i, B: tbB[0].i, cdb: G.cups.cdb.champ, lib: G.cups.lib.champ, sul: G.cups.sul.champ };
  const myCups = /** @type {string[]} */ ([]);
  for (const k of /** @type {('cdb'|'lib'|'sul')[]} */ (['cdb', 'lib', 'sul'])) if (champs[k] === G.my) myCups.push(COMP[k]);
  const reg = G.regional ? G.regional.comps.filter((/** @type {any} */ c) => c.champ === G.my).map((/** @type {any} */ c) => c.n) : [];
  myCups.unshift(...reg);
  for (const k of /** @type {('cdb'|'lib'|'sul')[]} */ (['cdb', 'lib', 'sul'])) if (champs[k] === G.my) { unlock(k); fansAdd(15); }
  if (div === 'A' && pos === 1) fansAdd(20);
  G.hist.push({ s: G.season, pos, div, club: G.my, champs, cups: myCups });
  const awards = seasonAwards();
  recordCareers();
  G.se = {
    pos, div, prize, champs, top: top ? top.n + ' · ' + top.g : '—', verdict, fired,
    qual: nextQualifiers(tbA), down: tbA.slice(16).map((r) => r.i), up: tbB.slice(0, 4).map((r) => r.i), awards,
  };
  seasonAch(G.se);
  // convite da CBF para quem brilha
  if (!G.nt && !fired && ((div === 'A' && pos <= 2) || champs.lib === G.my || (G.hist.filter((h) => h.div === 'A' && h.pos <= 4).length >= 2 && rnd() < 0.5))) {
    G.ntOffer = 1;
    msg('Convite da CBF', `A CBF quer ${G.mgr} no comando da Seleção Brasileira, acumulando o cargo no clube. Responda pelo Início.`);
  }
  msg(`Fim da temporada ${G.season}`, `${G.teams[champs.A].n} foi campeão da Série A e ${G.teams[champs.B].n}, da Série B. O ${G.teams[G.my].n} terminou em ${pos}º e recebeu ${money(prize)}. ${verdict}`);
  save();
  return G.se;
}

/** Quanto vale manter o jogador no elenco: o geral, com bônus para jovem de potencial. @param {Player} p */
const keepScore = (p) => p.ovr + (p.age <= 20 ? Math.max(0, p.pot - p.ovr) * 0.5 : 0);

/** Máximo de jogadores sem clube guardados no save. */
const FREE_MAX = 250;

export function newSeason() {
  const se = G.se;
  const my = G.my;
  G.season++;
  // acesso e rebaixamento
  se.down.forEach((/** @type {number} */ i) => { G.teams[i].div = 'B'; });
  se.up.forEach((/** @type {number} */ i) => { G.teams[i].div = 'A'; });
  G.qual = se.qual;
  // reputação
  const tbA = table('A'), tbB = table('B');
  /** @param {any} t */
  const pull = (t) => Math.round(((t.base ?? t.rep) - t.rep) * 0.25);
  tbA.forEach((r, k) => { const t = G.teams[r.i]; t.rep = clamp(t.rep + (k === 0 ? 3 : k < 4 ? 2 : k > 15 ? -3 : k > 11 ? -1 : 0) + pull(t) + ri(-1, 1), 45, 92); });
  tbB.forEach((r, k) => { const t = G.teams[r.i]; t.rep = clamp(t.rep + (k < 4 ? 2 : k > 15 ? -2 : 0) + pull(t) + ri(-1, 1), 40, 85); });
  G.teams.forEach((t) => { if (t.div === 'F') t.rep = clamp(t.rep + ri(-2, 2), 55, 90); });
  const back = returnLoans();
  /** @type {string[]} */
  const gone = [], ret = [];
  for (const p of Object.values(G.pl)) {
    p.age++;
    if (p.t >= 0) p.c--;
    if (p.age >= 30) shiftAttrs(p, -3 * (ri(0, 2) + (p.age >= 33 ? ri(1, 3) : 0)));
    else if (p.age <= 23 && p.ovr < p.pot) shiftAttrs(p, 3 * ri(0, 1));
    if (p.age >= 27 || p.pot < p.ovr) p.pot = Math.max(p.ovr, p.age >= 27 ? p.ovr : p.pot);
    p.g = p.gc = p.as = p.ap = p.rs = p.yc = p.sus = 0;
    p.fit = 100; p.mor = 65; p.lst = 0; delete p.pr; p.unh = 0;
    if (p.age >= 34 && rnd() < (p.age - 33) * 0.3) { if (p.t === my) { ret.push(p.n); legendCheck(p, 'aposentou-se'); } delete G.pl[p.id]; continue; }
    if (p.t >= 0 && p.c <= 0) {
      if (p.t === my) { gone.push(p.n); legendCheck(p, 'saiu ao fim do contrato'); p.t = -1; p.c = 0; }
      else if (rnd() < 0.75) p.c = ri(1, 3);
      else { p.t = -1; p.c = 0; }
    }
    if (p.t < 0 && p.age >= 34) delete G.pl[p.id];
  }
  /** @type {Player[]} */
  const youth = [];
  G.teams.forEach((t, i) => {
    const nat = t.div === 'F' ? t.cc || 'ARG' : 'BRA';
    // base: 2 por clube brasileiro, 1 nos estrangeiros e do interior; joia rara (15%) com potencial bem acima
    const n = t.div === 'A' || t.div === 'B' ? (rnd() < 0.5 ? 2 : 1) : rnd() < 0.4 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const p = genPlayer(pick(POS), 40 + t.rep * 0.25, i, ri(16, 17), nat);
      p.pot = clamp(p.ovr + ri(6, 18) + (rnd() < 0.15 ? ri(6, 14) : 0), p.ovr, 92); p.c = 3; p.w = 1500;
      if (i === my) youth.push(p);
    }
    if (i === my) return;
    let sq = squad(i);
    const br = t.div === 'A' || t.div === 'B';
    while (sq.length > (br ? 28 : 24)) { const w = sq.sort((a, b) => keepScore(a) - keepScore(b))[0]; if (br) { w.t = -1; w.c = 0; } else delete G.pl[w.id]; sq = squad(i); }
    if (t.div === 'A' || t.div === 'B') {
      while (sq.length < 24) {
        const fa = Object.values(G.pl).filter((p) => p.t < 0).sort((a, b) => b.ovr - a.ovr)[0];
        if (fa && fa.ovr > 40 + t.rep * 0.3) { fa.t = i; fa.c = ri(1, 3); } else genPlayer(pick(POS), 46 + t.rep * 0.3, i);
        sq = squad(i);
      }
    } else fillSquad(i, t.div === 'E' ? 18 : 22, nat);
    t.form = rnd() < 0.3 ? pick(Object.keys(F)) : t.form;
    t.roles = undefined;
  });
  for (const p of Object.values(G.pl)) if (p.t < 0 && p.age >= 33) delete G.pl[p.id];
  const free = Object.values(G.pl).filter((p) => p.t < 0).sort((a, b) => value(b) - value(a));
  free.slice(FREE_MAX).forEach((p) => { delete G.pl[p.id]; });
  for (let k = 0; k < 18; k++) genPlayer(pick(POS), ri(52, 70), -1, ri(19, 32)).c = 0;
  G.se = null; G.offers = []; G.scout = [];
  G.stats = { derbyL: 0, unbeaten: 0, z4at30: 0 };
  clearNT();
  if (!G.teams.some((t) => t.div === 'E')) createInterior(fillSquad);
  playCopinha();
  buildSeason();
  setTarget();
  G.wcap = Math.max(G.wcap, Math.round((wageBill() * 1.08) / 1000) * 1000);
  fixXI();
  let b = `Nova temporada na ${COMP[/** @type {'A'|'B'} */ (myDiv())]}, novo objetivo: ${tgtText().toLowerCase()}. Teto salarial: ${money(G.wcap)}/sem.`;
  if (gone.length) b += ` Saíram ao fim do contrato: ${gone.join(', ')}.`;
  if (ret.length) b += ` Se aposentaram: ${ret.join(', ')}.`;
  if (back.length) b += ` Voltaram de empréstimo ou foram devolvidos: ${back.join(', ')}.`;
  if (youth.length) b += ` Subiram da base: ${youth.map((p) => `${p.n} (${p.pos}, ${p.age} anos, potencial ${p.pot})`).join('; ')}.`;
  msg(`Pré-temporada ${G.season}`, b);
  cupEntryPrizes();
  save();
}

/** Clubes brasileiros que oferecem emprego depois de uma demissão. */
export function jobOffers() {
  const cur = G.teams[G.my].rep;
  return G.teams.map((t, i) => i).filter((i) => i !== G.my && (G.teams[i].div === 'A' || G.teams[i].div === 'B'))
    .sort((a, b) => Math.abs(G.teams[a].rep - cur + 6) - Math.abs(G.teams[b].rep - cur + 6))
    .slice(0, 6).sort(() => rnd() - 0.5).slice(0, 3);
}

/** @param {number} i */
export function takeJob(i) {
  G.my = i; G.fired = 0; G.fireReason = null; G.conf = 55; G.scout = []; G.fans = 55; G.legends = G.legends || [];
  G.setp = { ck: null, fk: null, pk: null, mark: 0 };
  if (G.chal && !G.chal.done) G.chal.done = -1;
  setTarget();
  const t = G.teams[i];
  t.ment = 'eq';
  t.xi = bestXI(i);
  G.offers = [];
  G.cash = Math.round((t.rep * t.rep * 1500) / 100000) * 100000;
  G.wcap = Math.round((wageBill() * 1.1) / 1000) * 1000;
  msg('Novo desafio', `${G.mgr} é o novo técnico do ${t.n}. Objetivo: ${tgtText().toLowerCase()}.`);
  save();
}

/** Simula o resto da temporada com o usuário no automático (usado nos testes). */
export function simulateSeason() {
  let guard = 0;
  while (!seasonOver() && guard++ < 500) {
    advanceToMyMatch();
    if (seasonOver()) break;
    const r = quickMyDate();
    if (r && r.fired) { G.fired = 0; G.conf = 50; }
  }
}
