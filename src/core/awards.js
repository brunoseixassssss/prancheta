// Conquistas, desafios, prêmios de fim de temporada, histórico de carreira e Hall da Fama.
import { G, P, msg, table, posOf, myDiv } from './state.js';
import { ACH, CHALLENGES, COMP } from './constants.js';
/** @typedef {import('./types.js').Player} Player */

const ACH_KEY = 'prancheta-conquistas';

/** Conquistas de todas as carreiras neste navegador. @returns {string[]} */
export function globalAch() {
  try { return JSON.parse(localStorage.getItem(ACH_KEY) || '[]'); } catch { return []; }
}

/** @param {keyof typeof ACH} id */
export function unlock(id) {
  if (!G.ach) G.ach = [];
  if (G.ach.includes(id)) return;
  G.ach.push(id);
  msg('Conquista desbloqueada', `${ACH[id]}.`);
  try {
    const all = globalAch();
    if (!all.includes(id)) { all.push(id); localStorage.setItem(ACH_KEY, JSON.stringify(all)); }
  } catch { /* sem armazenamento */ }
}

/** Conquistas ligadas a uma partida do usuário. @param {any} m @param {string} res */
export function matchAch(m, res) {
  if (res !== 'W') return;
  const i = m.sides[0].tid === G.my ? 0 : 1;
  const me = m.sides[i], op = m.sides[1 - i];
  unlock('estreia');
  if (m.derby) unlock('classico');
  if (me.g - op.g >= 5) unlock('goleada');
  if (m.trail[i]) unlock('virada');
}

/** Média de notas (ou 0 sem jogos). @param {Player} p */
const avg = (p) => (p.ap ? p.rs / p.ap : 0);

/** Prêmios da temporada da divisão do usuário. @returns {any} */
export function seasonAwards() {
  const div = myDiv();
  const pool = Object.values(G.pl).filter((p) => p.t >= 0 && G.teams[p.t].div === div);
  /** @param {Player|undefined} p */
  const card = (p) => (p ? { n: p.n, t: G.teams[p.t].s, pos: p.pos, r: avg(p).toFixed(1).replace('.', ','), g: p.g, id: p.id } : null);
  const craque = pool.filter((p) => p.ap >= 15).sort((a, b) => avg(b) - avg(a))[0];
  const rev = pool.filter((p) => p.ap >= 10 && p.age <= 21).sort((a, b) => avg(b) - avg(a))[0];
  const art = pool.slice().sort((a, b) => b.g - a.g)[0];
  const shape = { GOL: 1, LAT: 2, ZAG: 2, VOL: 1, MEI: 2, ATA: 3 };
  /** @type {any[]} */
  const team = [];
  for (const [pos, n] of Object.entries(shape)) {
    pool.filter((p) => p.pos === pos && p.ap >= 12).sort((a, b) => avg(b) - avg(a)).slice(0, n).forEach((p) => team.push(card(p)));
  }
  const aw = { div, craque: card(craque), rev: card(rev), art: card(art), team };
  G.awards[G.season] = aw;
  const mine = [aw.craque, aw.rev, aw.art, ...team].filter((x) => x && P(x.id) && P(x.id).t === G.my);
  if (mine.length) msg('Prêmios da temporada', `Jogadores do seu elenco premiados: ${[...new Set(mine.map((x) => x.n))].join(', ')}.`);
  return aw;
}

/** Guarda a temporada de cada jogador no histórico dele. */
export function recordCareers() {
  for (const p of Object.values(G.pl)) {
    if (!p.ap || p.t < 0) continue;
    p.car = p.car || [];
    p.car.push({ s: G.season, t: G.teams[p.t].s, ap: p.ap, g: p.g + (p.gc || 0), as: p.as, r: Math.round(avg(p) * 10) / 10 });
    if (p.car.length > 15) p.car.shift();
  }
}

/** Jogador marcante saindo do clube do usuário entra no Hall da Fama. @param {Player} p @param {string} why */
export function legendCheck(p, why) {
  if (!p || !p.mc || (p.mc.ap < 80 && p.mc.g < 30)) return;
  if (G.legends.some((l) => l.id === p.id && l.club === G.my)) return;
  G.legends.push({ id: p.id, n: p.n, pos: p.pos, ap: p.mc.ap, g: p.mc.g, club: G.my, s: G.season, why });
  msg('Hall da Fama', `${p.n} deixa o ${G.teams[G.my].n} como ídolo (${p.mc.ap} jogos, ${p.mc.g} gols) e entra para o Hall da Fama do clube.`);
}

/** Conquistas e desafios no fim da temporada. @param {any} se */
export function seasonAch(se) {
  const ch = se.champs;
  if (se.div === 'A' && se.pos === 1) unlock('serieA');
  if (se.div === 'B' && se.pos <= 4) unlock('acesso');
  if (se.div === 'A') {
    const row = table('A').find((r) => r.i === G.my);
    if (row && row.D === 0) unlock('invicto');
    if (G.stats.z4at30 && se.pos <= 16) unlock('fenix');
  }
  if (ch.A === G.my && ch.cdb === G.my && ch.lib === G.my) unlock('triplice');
  challengeSeason(se);
}

/* ---------- desafios ---------- */
export const challengeOf = () => (G.chal ? CHALLENGES.find((c) => c.id === G.chal.id) : null);

/** @param {boolean} ok @param {string} [why] */
function settle(ok, why) {
  const c = challengeOf();
  if (!c || !G.chal || G.chal.done) return;
  G.chal.done = ok ? 1 : -1;
  msg(ok ? `Desafio cumprido: ${c.t}` : `Desafio não cumprido: ${c.t}`, ok ? `Parabéns! ${c.d}` : why || 'O prazo acabou.');
  if (ok) try {
    const all = JSON.parse(localStorage.getItem('prancheta-desafios') || '[]');
    if (!all.includes(c.id)) { all.push(c.id); localStorage.setItem('prancheta-desafios', JSON.stringify(all)); }
  } catch { /* sem armazenamento */ }
}
export function doneChallenges() {
  try { return JSON.parse(localStorage.getItem('prancheta-desafios') || '[]'); } catch { return []; }
}

/** @param {any} se */
function challengeSeason(se) {
  const c = challengeOf();
  if (!c || !G.chal || G.chal.done) return;
  const ch = se.champs;
  const ok = c.id === 'salvacao' ? se.div === 'A' && se.pos <= 16
    : c.id === 'interior' ? se.div === 'A' && se.pos <= 6
    : c.id === 'reconstrucao' ? se.div === 'B' && se.pos <= 4
    : c.id === 'triplice' ? ch.A === G.my && ch.cdb === G.my && ch.lib === G.my
    : c.id === 'bavi' ? G.stats.derbyL === 0 && se.div === 'A' && se.pos <= 6
    : false;
  if (ok) settle(true);
  else if (G.season >= G.chal.end) settle(false, c.id === 'bavi' && G.stats.derbyL ? 'Houve derrota em clássico na temporada.' : 'O prazo acabou.');
}

/** Venda para a Europa conta para o desafio "Fábrica de joias". @param {number} amt */
export function chalEuro(amt) {
  const c = challengeOf();
  if (c && c.id === 'joia' && amt >= 30000000) settle(true);
}

/** Texto curto do andamento do desafio. */
export function challengeStatus() {
  const c = challengeOf();
  if (!c || !G.chal) return '';
  if (G.chal.done) return G.chal.done > 0 ? 'Cumprido!' : 'Não cumprido.';
  const left = G.chal.end - G.season + 1;
  const pos = posOf(table(myDiv()), G.my);
  return `${left} temporada${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''}. Hoje: ${pos}º na ${COMP[/** @type {'A'|'B'} */ (myDiv())]}${c.id === 'bavi' ? `, ${G.stats.derbyL} derrota(s) em clássicos` : ''}.`;
}

