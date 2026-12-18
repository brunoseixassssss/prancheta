// Jogadores: atributos, geral, valor, salário, geração e escalação.
import { G, P, squad, avail } from './state.js';
import { F, ATTRS, ROLES, PHYS, FIRST, LAST, FIRST_ES, LAST_ES, defaultRoles, fitPos, rolesOf } from './constants.js';
import { rnd, ri, clamp, pick, gauss, wpick } from './util.js';
/** @typedef {import('./types.js').Player} Player */
/** @typedef {import('./types.js').Attrs} Attrs */

/* ---------- atributos ---------- */

/** Nota de um jogador numa função tática (média ponderada dos atributos). @param {Player} p @param {string} role */
export function roleRating(p, role) {
  const w = ROLES[role].w;
  let s = 0, t = 0;
  for (const k in w) { s += (p.a[k] || 0) * w[k]; t += w[k]; }
  return s / t;
}
/** Função em que o jogador rende mais, entre as da sua posição. @param {Player} p */
export function bestRole(p) {
  let best = '', v = -1;
  for (const r of rolesOf(p.pos)) { const x = roleRating(p, r); if (x > v) { v = x; best = r; } }
  return best;
}
/** Geral = nota na melhor função da posição. @param {Player} p */
export const calcOvr = (p) => Math.round(roleRating(p, bestRole(p)));

// Estilos de jogador por posição (peso do sorteio): define quais atributos se destacam.
const ARCH = { GOL: [['gk', 4], ['gkl', 1]], ZAG: [['zag', 7], ['zcon', 3]], LAT: [['ldef', 5], ['lof', 5]], VOL: [['vmar', 5], ['vcon', 5]], MEI: [['arm', 4], ['mat', 3], ['pon', 3]], ATA: [['cen', 5], ['pta', 3], ['mov', 2]] };

/** Gera atributos coerentes com a posição, um estilo de jogo e o geral desejado. @param {string} pos @param {number} ovr @param {string} [style] @returns {Attrs} */
export function genAttrs(pos, ovr, style) {
  const role = style || /** @type {string} */ (wpick(ARCH[/** @type {keyof typeof ARCH} */ (pos)], (x) => /** @type {number} */ (x[1]))[0]);
  const w = ROLES[role].w;
  /** @type {Attrs} */
  const a = {};
  for (const k of ATTRS) {
    if (k in w) a[k] = ovr + gauss() * 4;
    else if (pos === 'GOL') a[k] = (['pas', 'dec', 'for', 'vel'].includes(k) ? ovr - 14 : 28) + gauss() * 5;
    else if (k === 'ref') a[k] = 18 + gauss() * 4;
    else a[k] = ovr - 13 + gauss() * 5.5;
  }
  // ajusta os atributos-chave para que o geral bata com o desejado
  let tw = 0, s = 0;
  for (const k in w) { s += a[k] * w[k]; tw += w[k]; }
  const d = ovr - s / tw;
  for (const k in w) a[k] += d;
  for (const k of ATTRS) a[k] = clamp(Math.round(a[k]), 12, 99);
  return a;
}

/**
 * Muda o nível do jogador em `steps` pontos de atributo (positivo = evolução).
 * Na queda, os físicos caem primeiro.
 * @param {Player} p @param {number} steps
 */
export function shiftAttrs(p, steps) {
  const w = ROLES[bestRole(p)].w;
  const keys = Object.keys(w);
  for (let i = 0; i < Math.abs(steps); i++) {
    const k = steps < 0 && rnd() < 0.55 ? pick(PHYS) : wpick(keys, (x) => w[x]);
    p.a[k] = clamp(p.a[k] + (steps > 0 ? 1 : -1), 12, 99);
  }
  p.ovr = calcOvr(p);
}

/* ---------- valor e salário ---------- */
/** @param {number} ovr */
const curve = (ovr) => Math.pow(Math.max(ovr - 42, 1), 2.45) * 1100;

/** @param {Player} p */
export function value(p) {
  let v = curve(p.ovr);
  const a = p.age;
  v *= a <= 21 ? 1.5 : a <= 24 ? 1.3 : a <= 28 ? 1.1 : a <= 30 ? 0.85 : a <= 32 ? 0.55 : 0.3;
  if (p.pot > p.ovr) v *= 1 + (p.pot - p.ovr) / 30;
  if (p.t >= 0 && p.c <= 1) v *= 0.8;
  return Math.max(50000, Math.round(v / 10000) * 10000);
}
/** @param {Player} p */
export const wageFor = (p) => Math.max(1500, Math.round((curve(p.ovr) * 0.0036) / 100) * 100);

/* ---------- criação ---------- */
const PERS_W = [['pro', 30], ['tra', 25], ['amb', 20], ['tem', 15], ['lid', 10]];
const randPers = () => /** @type {string} */ (wpick(PERS_W, (x) => /** @type {number} */ (x[1]))[0]);

/**
 * @param {string} n @param {string} pos @param {number} age @param {number} ovr @param {number} pot
 * @param {number} team @param {string} nat @param {Attrs} [attrs]
 */
function make(n, pos, age, ovr, pot, team, nat, attrs) {
  /** @type {Player} */
  const p = {
    id: G.nid++, n, pos, age, ovr, pot, a: attrs || genAttrs(pos, ovr), t: team, c: age >= 34 ? 1 : ri(1, 4),
    w: 0, fit: ri(90, 100), mor: ri(58, 78), inj: 0, sus: 0, yc: 0, g: 0, gc: 0, as: 0, ap: 0, rs: 0, lst: 0,
    per: randPers(), nat,
  };
  p.ovr = calcOvr(p);
  p.pot = Math.max(p.ovr, pot);
  p.w = Math.round((wageFor(p) * (0.85 + rnd() * 0.3)) / 100) * 100;
  G.pl[p.id] = p;
  return p;
}

/**
 * Cria um jogador a partir de um arquivo de dados. Idade e geral são opcionais:
 * sem eles, o jogo estima a partir da reputação do clube.
 * @param {{n:string,pos:string,age?:number,ovr?:number,pot?:number,a?:Attrs}} d @param {number} team @param {number} rep @param {string} nat
 */
export function addPlayer(d, team, rep, nat = 'BRA') {
  const age = d.age ?? ri(20, 31);
  const ovr = d.ovr ?? Math.round(clamp(46 + rep * 0.3 + gauss() * 4 - (age <= 20 ? 5 : 0), 40, 85));
  const pot = d.pot ?? Math.min(95, ovr + (age <= 20 ? ri(6, 14) : age <= 23 ? ri(2, 8) : age <= 26 ? ri(0, 3) : 0));
  return make(d.n, d.pos, age, ovr, pot, team, nat, d.a ? { ...d.a } : undefined);
}

/** Nome aleatório conforme a nacionalidade. @param {string} nat */
export const randName = (nat) => (nat === 'BRA' ? pick(FIRST) + ' ' + pick(LAST) : pick(FIRST_ES) + ' ' + pick(LAST_ES));

/** Gera um jogador fictício. @param {string} pos @param {number} base @param {number} team @param {number} [age] @param {string} [nat] */
export function genPlayer(pos, base, team, age, nat = 'BRA') {
  age = age || ri(18, 34);
  const ovr = Math.round(clamp(base + gauss() * 4.5 - (age <= 20 ? 6 : 0), 36, 91));
  const gr = age <= 19 ? ri(8, 24) : age <= 21 ? ri(5, 16) : age <= 24 ? ri(1, 9) : age <= 27 ? ri(0, 3) : 0;
  return make(randName(nat), pos, age, ovr, clamp(ovr + gr, ovr, 95), team, nat);
}

export const avgR = (/** @type {Player} */ p) => (p.ap ? (p.rs / p.ap).toFixed(1).replace('.', ',') : '–');

/* ---------- escalação ---------- */

/** Rendimento efetivo do jogador numa função (encaixe de posição, condição física e moral). @param {Player} p @param {string} role @param {boolean} [sel] */
export function eff(p, role, sel) {
  const r = ROLES[role];
  return roleRating(p, role) * fitPos(p.pos, r.pos) * (sel ? 0.7 + (0.3 * p.fit) / 100 : 0.78 + (0.22 * p.fit) / 100) * (0.95 + p.mor * 0.001);
}

/** Funções da equipe para a formação atual. @param {number} tid */
export function teamRoles(tid) {
  const t = G.teams[tid];
  if (!t.roles || t.roles.length !== 11 || t.roles.some((r, i) => ROLES[r].pos !== F[t.form][i][0])) t.roles = defaultRoles(t.form);
  return t.roles;
}

/** Distribui os jogadores nas vagas, do melhor encaixe para o pior. @param {number[]} ids @param {string[]} roles */
export function assign(ids, roles) {
  /** @type {(number|null)[]} */
  const xi = Array(11).fill(null);
  const used = new Set();
  /** @type {[number, number, number][]} */
  const pairs = [];
  roles.forEach((r, i) => ids.forEach((id) => { const p = P(id); if (p) pairs.push([eff(p, r, true), i, id]); }));
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [, i, id] of pairs) if (xi[i] === null && !used.has(id)) { xi[i] = id; used.add(id); }
  return xi;
}

/** @param {number} tid */
export const bestXI = (tid) => assign(squad(tid).filter(avail).map((p) => p.id), teamRoles(tid));

/** @param {number} tid @param {(number|null)[]} xi */
export const benchFor = (tid, xi) =>
  squad(tid).filter((p) => avail(p) && !xi.includes(p.id)).sort((a, b) => b.ovr - a.ovr).slice(0, 9).map((p) => p.id);

/** Corrige a escalação do usuário (lesionados, suspensos, vendidos). Devolve quem saiu. */
/** Abaixo desta condição física o titular entra no rodízio automático. */
export const ROT_FIT = 72;

export function fixXI() {
  const t = G.teams[G.my];
  const roles = teamRoles(G.my);
  const cur = (t.xi || []).slice(0, 11);
  while (cur.length < 11) cur.push(null);
  // escalação preferida: a última que o usuário montou. Se t.xi mudou desde o último ajuste automático, foi ele quem mexeu.
  const edited = !t.auto || cur.some((id, i) => id !== t.auto[i]);
  if (edited || !t.pref) t.pref = cur.slice();
  const pref = /** @type {(number|null)[]} */ (t.pref);
  const seen = new Set();
  /** @type {Player[]} */
  const ch = [];
  /** @type {(number|null)[]} */
  let xi = pref.map((id) => {
    const p = id == null ? null : P(id);
    if (!p || p.t !== G.my || !avail(p) || seen.has(id)) { if (p && p.t === G.my) ch.push(p); return null; }
    seen.add(id);
    return id;
  });
  // rodízio automático: titular cansado descansa se houver reserva que renda mais hoje
  G.rested = [];
  if (G.rot !== 0) {
    roles.forEach((r, i) => {
      const id = xi[i];
      const p = id == null ? null : P(id);
      if (!p || p.fit >= ROT_FIT) return;
      const c = squad(G.my).filter((q) => avail(q) && !xi.includes(q.id) && !pref.includes(q.id)).sort((a, b) => eff(b, r, true) - eff(a, r, true))[0];
      if (c && eff(c, r, true) > eff(p, r, true)) { xi[i] = c.id; G.rested.push(p.n); }
    });
  }
  roles.forEach((r, i) => {
    if (xi[i] !== null) return;
    const c = squad(G.my).filter((p) => avail(p) && !xi.includes(p.id)).sort((a, b) => eff(b, r, true) - eff(a, r, true))[0];
    if (c) xi[i] = c.id;
  });
  t.xi = xi;
  t.auto = xi.slice();
  // avisa só de quem ficou fora pela primeira vez (lesão ou suspensão nova)
  const fresh = ch.filter((p) => !(t.out || []).includes(p.id));
  t.out = ch.map((p) => p.id);
  return fresh;
}
