// O mundo em volta do campeonato: Copinha, Data FIFA e Seleção, comissão técnica, torcida e clubes do interior.
import { G, P, squad, msg } from './state.js';
import { NATIONS, STAFF, staffWage, INTERIOR, REGIONS, CITY_UF, FIRST, LAST } from './constants.js';
import { rnd, ri, clamp, gauss, pick } from './util.js';
import { genPlayer, shiftAttrs, assign } from './players.js';
import { defaultRoles } from './constants.js';
import { unlock } from './awards.js';
/** @typedef {import('./types.js').Player} Player */

/** Número de gols com distribuição de Poisson. @param {number} l */
export function pois(l) { const L = Math.exp(-clamp(l, 0.1, 3.8)); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
/** @template T @param {T[]} a @returns {T[]} */
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/* ---------- clubes do interior (completam os regionais) ---------- */
const PALETTE = [['#c8102e', '#ffffff'], ['#0b3d91', '#ffffff'], ['#111111', '#ffffff'], ['#2e7d32', '#ffffff'], ['#f9a825', '#111111'], ['#7b1f3a', '#ffffff'], ['#1e88e5', '#ffffff'], ['#ef6c00', '#111111']];
/** Cria os clubes do interior que faltam para cada regional ter pelo menos 6 participantes. @param {(tid:number,size:number,nat:string)=>void} fillSquad */
export function createInterior(fillSquad) {
  let n = 0;
  for (const r of REGIONS) {
    const real = G.teams.filter((t) => (t.div === 'A' || t.div === 'B') && r.uf.includes(/** @type {any} */ (CITY_UF)[t.c])).length;
    if (!real) continue;
    let need = Math.max(0, r.min - Math.min(real, r.max));
    if ((Math.min(real, r.max) + need) % 2) need++;
    for (let k = 0; k < need; k++) {
      const name = INTERIOR[n++ % INTERIOR.length];
      const [c1, c2] = PALETTE[n % PALETTE.length];
      const i = G.teams.length;
      G.teams.push(/** @type {any} */ ({ n: name, c: r.city, s: name.split(' ').pop().slice(0, 3).toUpperCase(), c1, c2, rep: ri(46, 54), div: 'E', reg: r.k, form: '4-4-2', ment: 'eq', xi: null }));
      fillSquad(i, 18, 'BRA');
    }
  }
}

/* ---------- Copinha ---------- */
/** Força do Sub-20 de um clube. @param {number} tid */
function youthStrength(tid) {
  const y = squad(tid).filter((p) => p.age <= 20).sort((a, b) => b.ovr - a.ovr).slice(0, 5);
  const base = 46 + G.teams[tid].rep * 0.22;
  return (y.reduce((s, p) => s + p.ovr, 0) + base * (5 - y.length)) / 5;
}
const COPINHA_ST = ['1ª fase', 'Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];

/** Copa São Paulo de Futebol Júnior, disputada em janeiro, antes da temporada. */
export function playCopinha() {
  let alive = shuffle(G.teams.map((t, i) => i).filter((i) => G.teams[i].div === 'A' || G.teams[i].div === 'B').sort((a, b) => G.teams[b].rep - G.teams[a].rep).slice(0, 32));
  /** @type {any[][]} */
  const rounds = [];
  let myOut = -1;
  while (alive.length > 1) {
    /** @type {any[]} */
    const rd = [];
    const next = [];
    for (let i = 0; i < alive.length; i += 2) {
      const a = alive[i], b = alive[i + 1];
      const sa = youthStrength(a) + gauss() * 4, sb = youthStrength(b) + gauss() * 4;
      const ga = pois(1.3 * Math.exp((sa - sb) / 12)), gb = pois(1.3 * Math.exp((sb - sa) / 12));
      /** @type {any} */
      const g = { a, b, ga, gb };
      g.w = ga > gb ? a : gb > ga ? b : rnd() < 0.5 ? a : b;
      if (ga === gb) g.pen = 1;
      if ((a === G.my || b === G.my) && g.w !== G.my) myOut = rounds.length;
      rd.push(g); next.push(g.w);
    }
    rounds.push(rd);
    alive = next;
  }
  const champ = alive[0];
  const t = G.teams[champ];
  const star = genPlayer(pick(['MEI', 'ATA', 'LAT', 'VOL']), 50 + t.rep * 0.2, champ, ri(17, 18));
  star.pot = clamp(ri(82, 92), star.ovr, 95); star.c = 3; star.w = 2500;
  G.copinha = { s: G.season, rounds, champ, star: star.id, st: COPINHA_ST };
  msg(`Copinha ${G.season}`, `O ${t.n} é campeão da Copa São Paulo de Futebol Júnior. O destaque foi ${star.n} (${star.pos}, ${star.age} anos), que já subiu ao profissional.`);
  const inIt = rounds[0].some((g) => g.a === G.my || g.b === G.my);
  if (inIt && champ !== G.my) {
    const reached = myOut < 0 ? rounds.length : myOut;
    const best = squad(G.my).filter((p) => p.age <= 20).sort((a, b) => b.pot - a.pot)[0];
    if (best && reached >= 3) { shiftAttrs(best, 6); best.pot = Math.min(95, best.pot + 3); }
    msg('Copinha: seu Sub-20', `O Sub-20 do ${G.teams[G.my].n} caiu na fase "${COPINHA_ST[reached] || 'final'}".` + (best && reached >= 3 ? ` A boa campanha fez ${best.n} evoluir.` : ''));
  }
  if (champ === G.my) unlock('copinha');
}

/* ---------- Data FIFA e Seleção ---------- */
/** Convocação: os melhores brasileiros desfalcam os clubes na rodada seguinte. */
export function fifaCall() {
  const pool = Object.values(G.pl).filter((p) => p.nat === 'BRA' && p.t >= 0 && (G.teams[p.t].div === 'A' || G.teams[p.t].div === 'B') && !p.inj).sort((a, b) => b.ovr - a.ovr);
  const gk = pool.filter((p) => p.pos === 'GOL').slice(0, 3);
  const called = [...gk, ...pool.filter((p) => p.pos !== 'GOL').slice(0, 20)];
  called.forEach((p) => { p.nt = 1; });
  G.ntClear = G.lp + 1;
  const mine = called.filter((p) => p.t === G.my);
  msg('Data FIFA: convocação', `A Seleção convocou ${called.length} jogadores${mine.length ? `, entre eles ${mine.map((p) => p.n).join(', ')}, do seu elenco. Eles desfalcam o time na próxima rodada do campeonato, que não para na Data FIFA.` : '. Nenhum é do seu elenco.'}`);
  if (G.nt) {
    const [opp, r] = pick(NATIONS);
    G.ntPending = { opp, r, pool: pool.slice(0, 40).map((p) => p.id) };
    msg('Seleção: hora de convocar', `Você comanda a Seleção contra a ${opp}. Escolha os convocados pelo Início.`);
  }
}
export function clearNT() {
  for (const p of Object.values(G.pl)) if (p.nt) p.nt = 0;
  G.ntClear = 0;
}

/** Jogo da Seleção com os convocados escolhidos. @param {number[]} ids */
export function ntMatch(ids) {
  const np = G.ntPending;
  if (!np) return null;
  const roles = defaultRoles('4-3-3');
  const xi = assign(ids.filter((id) => P(id)), roles).filter((x) => x != null);
  const us = xi.reduce((s, id) => s + P(/** @type {number} */ (id)).ovr, 0) / Math.max(1, xi.length) + (xi.length < 11 ? -10 : 0);
  const ga = pois(1.4 * Math.exp((us - np.r) / 12)), gb = pois(1.1 * Math.exp((np.r - us) / 12));
  const rec = G.ntRec;
  const res = ga > gb ? 'w' : ga < gb ? 'l' : 'd';
  /** @type {any} */ (rec)[res]++;
  rec.games.unshift({ s: G.season, opp: np.opp, ga, gb });
  if (rec.games.length > 20) rec.games.length = 20;
  G.ntPending = null;
  const text = `Brasil ${ga} x ${gb} ${np.opp}.`;
  msg('Seleção Brasileira', text + (res === 'w' ? ' Vitória da Seleção!' : res === 'l' ? ' A imprensa cobra o treinador.' : ''));
  const last3 = rec.games.slice(0, 3);
  if (last3.length === 3 && last3.every((g) => g.ga < g.gb)) {
    G.nt = 0;
    msg('Fim da passagem pela Seleção', 'Depois de três derrotas seguidas, a CBF decidiu trocar o comando da Seleção.');
  }
  return { ga, gb, opp: np.opp };
}

export function acceptNT() {
  G.nt = 1; G.ntOffer = 0;
  unlock('selecao');
  msg('Novo técnico da Seleção', `${G.mgr} acumula o cargo de técnico da Seleção Brasileira. Nas Datas FIFA você escolhe os convocados.`);
}

/* ---------- comissão técnica ---------- */
/** Candidatos para um cargo (renovados a cada temporada). @param {string} role */
export function staffMarket(role) {
  G.staffMk = G.staffMk || {};
  if (!G.staffMk[role] || G.staffMk[role].s !== G.season) {
    /** @type {any[]} */
    const list = Array.from({ length: 4 }, () => {
      const lvl = clamp(Math.round(2 + gauss() * 1.2), 1, 5);
      return { n: pick(FIRST) + ' ' + pick(LAST), lvl };
    });
    // ídolos do Hall da Fama querem voltar como auxiliares
    if (role === 'aux') G.legends.filter((l) => l.club === G.my && !P(l.id)).slice(0, 2).forEach((l) => list.unshift({ n: l.n, lvl: 4, idol: 1 }));
    G.staffMk[role] = { s: G.season, list };
  }
  return G.staffMk[role].list;
}

/** @param {string} role @param {number} idx */
export function hireStaff(role, idx) {
  const c = staffMarket(role)[idx];
  if (!c) return { m: 'Candidato indisponível' };
  const fee = staffWage(c.lvl) * 8;
  if (G.cash < fee) return { m: 'Caixa insuficiente para a multa de contratação' };
  G.cash -= fee;
  G.staff[role] = { n: c.n, lvl: c.lvl };
  G.staffMk[role].list.splice(idx, 1);
  msg('Comissão técnica', `${c.n} é o novo ${STAFF[/** @type {keyof typeof STAFF} */ (role)].n.toLowerCase()} (nível ${c.lvl}).`);
  return { ok: 1, m: `${c.n} contratado` };
}
export const staffBill = () => Object.values(G.staff).reduce((s, x) => s + staffWage(x.lvl), 0);

/* ---------- torcida ---------- */
/** @param {number} d @param {string} [why] */
export function fansAdd(d, why) {
  const before = G.fans;
  G.fans = clamp(Math.round(G.fans + d), 0, 100);
  if (before >= 25 && G.fans < 25) msg('Torcida em protesto', `A torcida do ${G.teams[G.my].n} protestou${why ? ' ' + why : ''}. O público vai cair e a diretoria sente a pressão.`);
  if (before < 85 && G.fans >= 85) msg('Torcida em festa', `A torcida está empolgada${why ? ' ' + why : ''}. Estádio cheio e apoio total nos jogos em casa.`);
}
export const fansText = () => (G.fans >= 80 ? 'Em festa' : G.fans >= 60 ? 'Confiante' : G.fans >= 40 ? 'Desconfiada' : G.fans >= 25 ? 'Irritada' : 'Em protesto');

/** Efeitos semanais da torcida. */
export function fansWeek() {
  G.fans = clamp(G.fans + (55 - G.fans) * 0.03, 0, 100);
  if (G.fans < 25) G.conf = clamp(G.conf - 1, 0, 100);
  if (G.fans > 80) squad(G.my).forEach((p) => { p.mor = clamp(p.mor + 1, 0, 100); });
}

