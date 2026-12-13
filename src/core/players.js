// Jogadores: valor, salário, geração e escalação.
import { G, P, squad, avail } from './state.js';
import { F, FIRST, LAST, fitPos } from './constants.js';
import { rnd, ri, clamp, pick, gauss } from './util.js';

const curve = (ovr) => Math.pow(Math.max(ovr - 42, 1), 2.45) * 1100;

export function value(p) {
  let v = curve(p.ovr);
  const a = p.age;
  v *= a <= 21 ? 1.5 : a <= 24 ? 1.3 : a <= 28 ? 1.1 : a <= 30 ? 0.85 : a <= 32 ? 0.55 : 0.3;
  if (p.pot > p.ovr) v *= 1 + (p.pot - p.ovr) / 30;
  if (p.t >= 0 && p.c <= 1) v *= 0.8;
  return Math.max(50000, Math.round(v / 10000) * 10000);
}

export const wageFor = (p) => Math.max(1500, Math.round((curve(p.ovr) * 0.0036) / 100) * 100);

function blank(n, pos, age, ovr, pot, team) {
  const p = { id: G.nid++, n, pos, age, ovr, pot: Math.max(ovr, pot), t: team, c: age >= 34 ? 1 : ri(1, 4), fit: ri(90, 100), mor: ri(58, 78), inj: 0, sus: 0, yc: 0, g: 0, as: 0, ap: 0, rs: 0, lst: 0 };
  p.w = Math.round((wageFor(p) * (0.85 + rnd() * 0.3)) / 100) * 100;
  G.pl[p.id] = p;
  return p;
}

/** Cria um jogador a partir dos dados de um arquivo (nome, posição, idade, geral, potencial opcional). */
export function addPlayer(d, team) {
  const pot = d.pot ?? Math.min(95, d.ovr + (d.age <= 20 ? ri(6, 14) : d.age <= 23 ? ri(2, 8) : d.age <= 26 ? ri(0, 3) : 0));
  return blank(d.n, d.pos, d.age, d.ovr, pot, team);
}

/** Gera um jogador fictício. */
export function genPlayer(pos, base, team, age) {
  age = age || ri(18, 34);
  const ovr = Math.round(clamp(base + gauss() * 4.5 - (age <= 20 ? 6 : 0), 36, 91));
  const gr = age <= 19 ? ri(8, 24) : age <= 21 ? ri(5, 16) : age <= 24 ? ri(1, 9) : age <= 27 ? ri(0, 3) : 0;
  return blank(pick(FIRST) + ' ' + pick(LAST), pos, age, ovr, clamp(ovr + gr, ovr, 95), team);
}

/** Potencial exato para o próprio elenco; faixa estimada pelos olheiros para os demais. */
export function potTxt(p) {
  if (p.t === G.my) return String(p.pot);
  return p.pot - 2 - (p.id % 3) + '–' + Math.min(99, p.pot + 2 + (p.id % 2));
}
export const avgR = (p) => (p.ap ? (p.rs / p.ap).toFixed(1).replace('.', ',') : '–');

/** Rendimento efetivo do jogador numa vaga (posição, condição física e moral). */
export function eff(p, slot, sel) {
  return p.ovr * fitPos(p.pos, slot) * (sel ? 0.7 + (0.3 * p.fit) / 100 : 0.78 + (0.22 * p.fit) / 100) * (0.95 + p.mor * 0.001);
}

/** Distribui os jogadores nas vagas da formação, do melhor encaixe para o pior. */
export function assign(ids, form) {
  const slots = F[form];
  const xi = Array(11).fill(null);
  const used = new Set();
  const pairs = [];
  slots.forEach((s, i) => ids.forEach((id) => { const p = P(id); if (p) pairs.push([eff(p, s[0], true), i, id]); }));
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [, i, id] of pairs) if (xi[i] === null && !used.has(id)) { xi[i] = id; used.add(id); }
  return xi;
}

export const bestXI = (tid, form) => assign(squad(tid).filter(avail).map((p) => p.id), form);

export const benchFor = (tid, xi) =>
  squad(tid).filter((p) => avail(p) && !xi.includes(p.id)).sort((a, b) => b.ovr - a.ovr).slice(0, 9).map((p) => p.id);

/** Corrige a escalação do usuário (lesionados, suspensos, vendidos). Devolve quem saiu. */
export function fixXI() {
  const t = G.teams[G.my];
  const slots = F[t.form];
  let xi = (t.xi || []).slice(0, 11);
  while (xi.length < 11) xi.push(null);
  const seen = new Set();
  const ch = [];
  xi = xi.map((id) => {
    const p = P(id);
    if (!p || p.t !== G.my || !avail(p) || seen.has(id)) { if (p && p.t === G.my) ch.push(p); return null; }
    seen.add(id);
    return id;
  });
  slots.forEach((s, i) => {
    if (xi[i] !== null) return;
    const c = squad(G.my).filter((p) => avail(p) && !xi.includes(p.id)).sort((a, b) => eff(b, s[0], true) - eff(a, s[0], true))[0];
    if (c) xi[i] = c.id;
  });
  t.xi = xi;
  return ch;
}
