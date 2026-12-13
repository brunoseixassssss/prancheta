// Motor de partida: simula minuto a minuto, para a partida ao vivo e para as demais da rodada.
import { G, P, squad, avail } from './state.js';
import { F, W, MENT, XB, XD } from './constants.js';
import { rnd, ri, clamp, pick, gauss, wpick } from './util.js';
import { eff, bestXI, benchFor, fixXI } from './players.js';

function mkSide(tid) {
  const t = G.teams[tid];
  let ch = [];
  if (tid === G.my) ch = fixXI();
  else t.xi = bestXI(tid, t.form);
  const xi = t.xi.slice();
  // quem estava suspenso cumpre a suspensão nesta partida
  squad(tid).forEach((p) => { if (p.sus > 0) p.sus--; });
  const sd = { tid, form: t.form, ment: tid === G.my ? t.ment : 'eq', xi, bench: benchFor(tid, xi), subs: 0, g: 0, sh: 0, ot: 0, yel: {}, red: 0, rat: {}, pl: {}, sc: [], ch };
  xi.forEach((id) => { if (id != null) { sd.pl[id] = 1; sd.rat[id] = 6.4; } });
  return sd;
}

export function newMatch(fx) {
  return { fx, min: 0, end: false, sides: [mkSide(fx.h), mkSide(fx.a)], ev: [], poss: [0, 0], stop: ri(2, 5), paused: false };
}

/** Força de ataque, meio e defesa de um lado (uma vaga vazia vale 30). */
export function strength(sd, home) {
  const slots = F[sd.form];
  let a = 0, m = 0, d = 0, wa = 0, wm = 0, wd = 0;
  slots.forEach((s, i) => {
    const w = W[s[0]];
    wa += w[0]; wm += w[1]; wd += w[2];
    const pp = sd.xi[i] == null ? null : P(sd.xi[i]);
    const e = pp ? eff(pp, s[0]) : 30;
    a += e * w[0]; m += e * w[1]; d += e * w[2];
  });
  const mt = MENT[sd.ment] || MENT.eq;
  const h = home ? 1.5 : 0;
  return { a: a / wa + mt[0] + h, m: m / wm + mt[1] + h, d: d / wd + mt[2] + h };
}

const addR = (sd, id, d) => { if (id != null) sd.rat[id] = (sd.rat[id] ?? 6.4) + d; };

const T_GOAL = ['{p} recebe na área, bate cruzado e é gol!', 'Golaço de {p}! Chute de fora da área no ângulo!', '{p} sobe mais que todo mundo e cabeceia para o fundo da rede!', 'Contra-ataque mortal e {p} só empurra para o gol!', '{p} dribla o goleiro e marca!', 'Bola parada bem cobrada e {p} completa para o gol!'];
const T_SAVE = ['{p} finaliza e {g} faz grande defesa!', 'Chute forte de {p}, {g} espalma para escanteio.', '{p} tenta de longe e {g} segura firme.', '{g} sai bem do gol e abafa a chance de {p}.'];
const T_MISS = ['{p} bate por cima do gol.', '{p} cabeceia para fora, com perigo!', 'Finalização de {p} travada pela zaga.', '{p} chuta e a bola passa raspando a trave!', '{p} isola a bola na arquibancada.'];
const fill = (t, o) => t.replace(/\{(\w)\}/g, (_, k) => o[k]);

function shot(m, X, Y, i, out) {
  X.sh++;
  const slots = F[X.form];
  const c = X.xi.map((id, k) => (id == null ? null : { id, w: W[slots[k][0]][0] + 0.05 })).filter(Boolean);
  if (!c.length) return;
  const sp = P(wpick(c, (x) => x.w * P(x.id).ovr).id);
  const gk = Y.xi[0] != null ? P(Y.xi[0]) : null;
  const gq = gk ? eff(gk, 'GOL') : 30;
  const conv = clamp(0.1 * Math.exp((sp.ovr - gq) / 40), 0.05, 0.2);
  const r = rnd();
  const tn = G.teams[X.tid].s;
  if (r < conv) {
    X.g++; X.ot++; sp.g++; addR(X, sp.id, 1.1); X.sc.push([sp.id, m.min]);
    let as = '';
    if (rnd() < 0.7) {
      const o = c.filter((x) => x.id !== sp.id);
      if (o.length) {
        const ap = P(wpick(o, (x) => (W[slots[X.xi.indexOf(x.id)][0]][1] + 0.3) * P(x.id).ovr).id);
        ap.as++; addR(X, ap.id, 0.6); as = ` Assistência de ${ap.n}.`;
      }
    }
    if (gk) addR(Y, gk.id, -0.35);
    out.push({ min: m.min, k: 'goal', s: i, tx: `GOL do ${G.teams[X.tid].n}! ` + fill(pick(T_GOAL), { p: sp.n }) + as });
  } else if (r < conv + 0.27 && gk) {
    X.ot++; addR(Y, gk.id, 0.15);
    out.push({ min: m.min, k: 'save', s: i, tx: fill(pick(T_SAVE), { p: sp.n, g: gk.n }) + ` (${tn})` });
  } else out.push({ min: m.min, k: 'miss', s: i, tx: fill(pick(T_MISS), { p: sp.n }) + ` (${tn})` });
}

function card(m, X, i, out, red) {
  const slots = F[X.form];
  const c = X.xi.map((id, k) => (id == null ? null : { id, k })).filter(Boolean);
  if (!c.length) return;
  const x = wpick(c, (o) => (slots[o.k][0] === 'GOL' ? 0.08 : W[slots[o.k][0]][2] + 0.4));
  const p = P(x.id);
  const tn = G.teams[X.tid].s;
  if (red || X.yel[p.id]) {
    X.xi[x.k] = null; X.red++; p.sus = red ? 2 : 1; addR(X, p.id, red ? -1.6 : -1.2);
    out.push({ min: m.min, k: 'red', s: i, tx: (red ? 'Cartão vermelho direto para ' : 'Segundo amarelo e expulsão de ') + p.n + ` (${tn})!` });
  } else {
    X.yel[p.id] = 1; p.yc++; addR(X, p.id, -0.3);
    if (p.yc % 3 === 0) p.sus = Math.max(p.sus, 1);
    out.push({ min: m.min, k: 'yel', s: i, tx: `Cartão amarelo para ${p.n} (${tn})` + (p.yc % 3 === 0 ? ' — terceiro amarelo, está suspenso.' : '.') });
  }
}

function bestSub(sd, slot) {
  const b = sd.bench.map(P).filter(avail);
  if (!b.length) return null;
  return b.sort((a, c) => eff(c, slot) - eff(a, slot))[0];
}

export function doSub(m, sd, k, inId, out, s) {
  const outP = P(sd.xi[k]);
  sd.xi[k] = inId;
  sd.bench = sd.bench.filter((x) => x !== inId);
  sd.subs++; sd.pl[inId] = 1; sd.rat[inId] ??= 6.4;
  out.push({ min: m.min, k: 'sub', s, tx: `Substituição no ${G.teams[sd.tid].n}: sai ${outP ? outP.n : '—'}, entra ${P(inId).n}.` });
}

function injury(m, X, i, out) {
  const c = X.xi.map((id, k) => (id == null ? null : { id, k })).filter(Boolean);
  if (!c.length) return;
  const x = pick(c);
  const p = P(x.id);
  p.inj = ri(1, 5);
  out.push({ min: m.min, k: 'inj', s: i, tx: `${p.n} (${G.teams[X.tid].s}) sente uma lesão e não consegue continuar.` });
  const slot = F[X.form][x.k][0];
  const b = X.subs < 5 ? bestSub(X, slot) : null;
  if (b) doSub(m, X, x.k, b.id, out, i);
  else X.xi[x.k] = null;
}

function aiSubs(m, sd, i, out) {
  if (sd.subs >= 5 || m.min < 58 || m.min > 86 || rnd() > 0.35) return;
  const slots = F[sd.form];
  let worst = -1, wf = 63;
  sd.xi.forEach((id, k) => { if (id != null && k > 0 && P(id).fit < wf) { wf = P(id).fit; worst = k; } });
  if (worst < 0) return;
  const b = bestSub(sd, slots[worst][0]);
  if (b && eff(b, slots[worst][0]) > eff(P(sd.xi[worst]), slots[worst][0]) * 0.92) doSub(m, sd, worst, b.id, out, i);
}

/** Avança um minuto. Devolve os eventos do minuto. */
export function step(m) {
  m.min++;
  const [A, B] = m.sides;
  const out = [];
  // a IA muda a postura conforme o placar
  [[A, B], [B, A]].forEach(([X, Y]) => {
    if (X.tid === G.my && !m.auto) return;
    const d = X.g - Y.g;
    if (m.min === 65 && d < 0) X.ment = 'of';
    if (m.min === 80 && d === 1) X.ment = 'def';
  });
  const sa = strength(A, true), sb = strength(B, false);
  const p = clamp(1 / (1 + Math.exp(-(sa.m - sb.m) / 10)), 0.3, 0.7);
  m.poss[0] += p; m.poss[1] += 1 - p;
  [[A, B, sa, sb, p], [B, A, sb, sa, 1 - p]].forEach(([X, Y, sx, sy, px], i) => {
    const xg = XB * Math.exp((sx.a - sy.d) / XD) * Math.pow(px / 0.5, 0.6);
    if (rnd() < (xg * 8.5) / 90) shot(m, X, Y, i, out);
    if (rnd() < 0.021) card(m, X, i, out, false);
    else if (rnd() < 0.0006) card(m, X, i, out, true);
    if (rnd() < 0.0011) injury(m, X, i, out);
  });
  m.sides.forEach((sd) => {
    const dr = sd.ment === 'pres' ? 0.3 : 0.22;
    sd.xi.forEach((id) => { if (id != null) { const q = P(id); q.fit = Math.max(5, q.fit - dr * (q.age > 30 ? 1.25 : 1)); } });
  });
  m.sides.forEach((sd, i) => { if (sd.tid !== G.my || m.auto) aiSubs(m, sd, i, out); });
  if (m.min === 45) out.push({ min: 45, k: 'ht', tx: `Fim do primeiro tempo: ${G.teams[A.tid].s} ${A.g} x ${B.g} ${G.teams[B.tid].s}.` });
  if (m.min >= 90 + m.stop) {
    m.end = true;
    out.push({ min: m.min, k: 'end', tx: `Apita o árbitro! Fim de jogo: ${G.teams[A.tid].n} ${A.g} x ${B.g} ${G.teams[B.tid].n}.` });
  }
  m.ev.push(...out);
  return out;
}

/** Simula uma partida inteira sem interface. */
export function simulate(fx) {
  const m = newMatch(fx);
  m.auto = true;
  while (!m.end) step(m);
  finalize(m);
  return m;
}

/** Grava o resultado, notas, moral e bilheteria. */
export function finalize(m) {
  if (m.done) return;
  m.done = 1;
  const [A, B] = m.sides;
  const f = m.fx;
  f.hg = A.g; f.ag = B.g; f.done = 1;
  f.e = [...A.sc.map((x) => [0, x[0], x[1]]), ...B.sc.map((x) => [1, x[0], x[1]])];
  let motm = null, mr = 0;
  [[A, B], [B, A]].forEach(([X, Y]) => {
    const res = X.g > Y.g ? 0.45 : X.g < Y.g ? -0.3 : 0;
    const dm = X.g > Y.g ? 4 : X.g < Y.g ? -4 : 0;
    for (const id in X.pl) {
      const p = P(id);
      if (!p) continue;
      let r = X.rat[id] ?? 6.4;
      if (['GOL', 'ZAG', 'LAT'].includes(p.pos)) { r -= (p.pos === 'GOL' ? 0.15 : 0.12) * Y.g; if (!Y.g) r += 0.5; }
      r = clamp(r + res + gauss() * 0.35, 3, 10);
      p.ap++; p.rs += r; p.mor = clamp(p.mor + dm + 1, 0, 100);
      if (r > mr) { mr = r; motm = p; }
    }
    // quem é titular de nível e ficou de fora perde moral
    squad(X.tid).filter(avail).sort((a, b) => b.ovr - a.ovr).slice(0, 14)
      .forEach((p) => { if (!X.pl[p.id]) p.mor = clamp(p.mor - 2 + dm / 2, 0, 100); });
  });
  f.mm = motm ? motm.id : null;
  if (f.h === G.my) {
    const g = Math.round(G.teams[G.my].rep ** 2 * 38 * (0.8 + rnd() * 0.4));
    G.cash += g;
    G.wk = (G.wk || 0) + g;
  }
}
