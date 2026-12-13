// Motor de partida: simula minuto a minuto, usando os atributos e as funções táticas.
import { G, P, squad, avail } from './state.js';
import { ROLES, MENT, XB, XD } from './constants.js';
import { rnd, ri, clamp, pick, gauss, wpick } from './util.js';
import { eff, bestXI, benchFor, fixXI, teamRoles } from './players.js';
/** @typedef {import('./types.js').Player} Player */
/** @typedef {import('./types.js').Fixture} Fixture */

/**
 * @typedef {object} Side
 * @property {number} tid
 * @property {string} form
 * @property {string[]} roles
 * @property {string} ment
 * @property {(number|null)[]} xi
 * @property {number[]} bench
 * @property {number[]} start  titulares no apito inicial
 * @property {number} subs
 * @property {number} g
 * @property {number} sh
 * @property {number} ot
 * @property {Record<number, number>} yel
 * @property {number} red
 * @property {Record<number, number>} rat
 * @property {Record<number, number>} pl   quem entrou em campo
 * @property {[number, number][]} sc       gols [jogador, minuto]
 * @property {Player[]} ch                 ajustes automáticos na escalação
 * @property {number} [agg]                saldo do jogo de ida (mata-mata)
 */

/** @param {number} tid @returns {Side} */
function mkSide(tid) {
  const t = G.teams[tid];
  /** @type {Player[]} */
  let ch = [];
  if (tid === G.my) ch = fixXI();
  else t.xi = bestXI(tid);
  const xi = /** @type {(number|null)[]} */ (t.xi).slice();
  // quem estava suspenso cumpre a suspensão nesta partida
  squad(tid).forEach((p) => { if (p.sus > 0) p.sus--; });
  /** @type {Side} */
  const sd = {
    tid, form: t.form, roles: teamRoles(tid).slice(), ment: tid === G.my ? t.ment : 'eq', xi, bench: benchFor(tid, xi),
    start: /** @type {number[]} */ (xi.filter((x) => x != null)), subs: 0, g: 0, sh: 0, ot: 0, yel: {}, red: 0, rat: {}, pl: {}, sc: [], ch,
  };
  xi.forEach((id) => { if (id != null) { sd.pl[id] = 1; sd.rat[id] = 6.4; } });
  return sd;
}

/** @param {Fixture} fx */
export function newMatch(fx) {
  return { fx, min: 0, end: false, sides: [mkSide(fx.h), mkSide(fx.a)], ev: /** @type {any[]} */ ([]), poss: [0, 0], stop: ri(2, 5), paused: false, auto: false, done: 0 };
}

/** Força de ataque, meio e defesa de um lado (vaga vazia vale 30). @param {any} sd @param {boolean} home */
export function strength(sd, home) {
  let a = 0, m = 0, d = 0, wa = 0, wm = 0, wd = 0;
  sd.roles.forEach((/** @type {string} */ r, /** @type {number} */ i) => {
    const c = ROLES[r].c;
    wa += c[0]; wm += c[1]; wd += c[2];
    const id = sd.xi[i];
    const e = id == null ? 30 : eff(P(id), r);
    a += e * c[0]; m += e * c[1]; d += e * c[2];
  });
  const mt = MENT[sd.ment] || MENT.eq;
  const h = home ? 1.5 : 0;
  return { a: a / wa + mt[0] + h, m: m / wm + mt[1] + h, d: d / wd + mt[2] + h };
}

/* ---------- lances ---------- */
/** @param {Side} sd */
const onField = (sd) => sd.xi.map((id, k) => (id == null ? null : { p: P(id), r: sd.roles[k], k })).filter((x) => x !== null);
/** @param {Side} sd @param {number} id @param {number} d */
const addR = (sd, id, d) => { sd.rat[id] = (sd.rat[id] ?? 6.4) + d; };

const T = {
  cross: {
    goal: ['{c} cruza na medida e {p} cabeceia para o gol!', 'Escanteio cobrado por {c}, {p} sobe mais que todo mundo e marca!', '{c} levanta na área e {p} completa de cabeça!'],
    save: ['{c} cruza, {p} cabeceia firme e {g} faz grande defesa!', 'Cabeçada de {p} após cruzamento de {c}; {g} espalma!'],
    miss: ['{c} cruza e {p} cabeceia por cima do gol.', '{p} desvia o cruzamento de {c}, mas a bola sai.', 'Cruzamento de {c}, a zaga afasta antes de {p} chegar.'],
  },
  through: {
    goal: ['{c} enfia a bola e {p} sai cara a cara com o goleiro: gol!', 'Lançamento perfeito de {c}, {p} domina e finaliza com categoria!', 'Tabela entre {c} e {p}, que bate no canto e marca!'],
    save: ['{p} recebe de {c} na cara do gol, mas {g} fecha o ângulo!', 'Passe de {c}, {p} chuta e {g} salva!'],
    miss: ['{p} recebe de {c} e chuta para fora!', 'Boa trama entre {c} e {p}, mas a finalização sai torta.', '{c} tenta o passe para {p} e o zagueiro corta.'],
  },
  dribble: {
    goal: ['{p} passa por dois marcadores e bate no canto: gol!', 'Jogada individual de {p}, que dribla o zagueiro e marca!', '{p} arranca pela ponta, corta para dentro e é gol!'],
    save: ['{p} limpa a marcação e chuta; {g} espalma!', 'Arrancada de {p}, finalização forte e defesaça de {g}!'],
    miss: ['Bom drible de {p}, mas o chute sai fraco e para fora.', '{p} tenta passar pelo marcador e é desarmado.', '{p} dribla e bate rasteiro, raspando a trave!'],
  },
  long: {
    goal: ['{p} arrisca de fora da área... golaço!', 'Bomba de {p} de longe, sem chance para o goleiro!'],
    save: ['{p} tenta de longe e {g} segura firme.', 'Chute forte de {p} de fora da área, {g} espalma para escanteio.'],
    miss: ['{p} arrisca de longe, por cima do gol.', '{p} isola a bola na arquibancada.'],
  },
};
/** @param {string} t @param {Record<string,string>} o */
const fill = (t, o) => t.replace(/\{(\w)\}/g, (_, k) => o[k] || '');

const CROSSERS = ['lof', 'ldef', 'pon', 'pta', 'mat'];
const PASSERS = ['vcon', 'arm', 'mat', 'mov', 'zcon'];
const DRIBBLERS = ['pon', 'pta', 'mat', 'mov', 'lof'];

/** Média dos dois melhores de um grupo num atributo. @param {any[]} f @param {string[]} roles @param {(p:Player)=>number} val */
function top2(f, roles, val) {
  const v = f.filter((x) => roles.includes(x.r)).map((x) => val(x.p)).sort((a, b) => b - a).slice(0, 2);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 30;
}

/** @param {any} m @param {Side} X @param {Side} Y @param {number} i @param {any[]} out */
function shot(m, X, Y, i, out) {
  const f = onField(X);
  if (!f.length) return;
  X.sh++;
  const kinds = {
    cross: top2(f, CROSSERS, (p) => p.a.cru),
    through: top2(f, PASSERS, (p) => (p.a.pas + p.a.vis) / 2),
    dribble: top2(f, DRIBBLERS, (p) => p.a.dri),
    long: 48,
  };
  const typ = /** @type {keyof typeof T} */ (wpick(Object.keys(kinds), (k) => Math.pow(kinds[/** @type {keyof typeof kinds} */ (k)] / 50, 3)));
  const outfield = f.filter((x) => x.r !== 'gk' && x.r !== 'gkl');
  /** @type {any} */
  let cre = null, sh;
  if (typ === 'cross') {
    cre = wpick(f.filter((x) => CROSSERS.includes(x.r)).concat(outfield.slice(0, 1)), (x) => x.p.a.cru ** 2);
    sh = wpick(outfield.filter((x) => x !== cre), (x) => (ROLES[x.r].c[0] + (x.r === 'zag' ? 0.25 : 0.05)) * x.p.a.cab ** 2);
  } else if (typ === 'through') {
    cre = wpick(f.filter((x) => PASSERS.includes(x.r)).concat(outfield.slice(0, 1)), (x) => (x.p.a.pas + x.p.a.vis) ** 2);
    sh = wpick(outfield.filter((x) => x !== cre), (x) => (ROLES[x.r].c[0] + 0.05) * ((x.p.a.fin + x.p.a.vel) / 2) ** 2);
  } else if (typ === 'dribble') {
    sh = wpick(outfield, (x) => (DRIBBLERS.includes(x.r) ? 1 : 0.15) * x.p.a.dri ** 2);
  } else {
    sh = wpick(outfield, (x) => (ROLES[x.r].c[1] + 0.05) * x.p.a.fin ** 2);
  }
  if (!sh) sh = pick(outfield.length ? outfield : f);
  const sp = sh.p;
  const skill = typ === 'cross' ? sp.a.cab * 0.75 + sp.a.for * 0.25 : typ === 'through' ? sp.a.fin * 0.8 + sp.a.vel * 0.2 : typ === 'dribble' ? sp.a.fin * 0.6 + sp.a.dri * 0.4 : sp.a.fin;
  const def = onField(Y).filter((x) => ['ZAG', 'LAT', 'VOL'].includes(x.p.pos));
  const dk = typ === 'cross' ? (/** @type {Player} */ p) => p.a.cab : typ === 'through' ? (/** @type {Player} */ p) => (p.a.pos + p.a.vel) / 2 : typ === 'dribble' ? (/** @type {Player} */ p) => p.a.des : (/** @type {Player} */ p) => p.a.pos;
  const dq = def.length ? def.reduce((s, x) => s + dk(x.p), 0) / def.length : 30;
  const gid = Y.xi[0];
  const gk = gid != null ? P(gid) : null;
  const gq = gk ? (gk.a.ref * 0.65 + gk.a.pos * 0.35) * (0.85 + (0.15 * gk.fit) / 100) * (gk.pos === 'GOL' ? 1 : 0.4) : 25;
  const mult = { cross: 0.85, through: 1.15, dribble: 1, long: 0.55 }[typ];
  const conv = clamp(0.118 * Math.exp((skill - (gq * 0.65 + dq * 0.35)) / 40) * mult, 0.03, 0.3);
  const names = { p: sp.n, c: cre ? cre.p.n : '', g: gk ? gk.n : 'o goleiro' };
  const r = rnd();
  const tn = G.teams[X.tid].s;
  if (r < conv) {
    X.g++; X.ot++; sp.g++; addR(X, sp.id, 1.1); X.sc.push([sp.id, m.min]);
    let as = '';
    if (cre && cre.p.id !== sp.id) { cre.p.as++; addR(X, cre.p.id, 0.6); as = cre.p.id; }
    if (gk) addR(Y, gk.id, -0.35);
    out.push({ min: m.min, k: 'goal', s: i, typ, p: sp.id, as, tx: `GOL do ${G.teams[X.tid].n}! ` + fill(pick(T[typ].goal), names) });
  } else if (r < conv + 0.27 && gk) {
    X.ot++; addR(Y, gk.id, 0.15);
    out.push({ min: m.min, k: 'save', s: i, typ, p: sp.id, tx: fill(pick(T[typ].save), names) + ` (${tn})` });
  } else out.push({ min: m.min, k: 'miss', s: i, typ, p: sp.id, tx: fill(pick(T[typ].miss), names) + ` (${tn})` });
}

/** @param {any} m @param {Side} X @param {number} i @param {any[]} out @param {boolean} red */
function card(m, X, i, out, red) {
  const f = onField(X);
  if (!f.length) return;
  const x = wpick(f, (o) => (o.r === 'gk' || o.r === 'gkl' ? 0.08 : (ROLES[o.r].c[2] + 0.4) * (o.p.per === 'tem' ? 1.6 : 1) * (0.6 + o.p.a.des / 120)));
  const p = x.p;
  const tn = G.teams[X.tid].s;
  if (red || X.yel[p.id]) {
    X.xi[x.k] = null; X.red++; p.sus = red ? 2 : 1; addR(X, p.id, red ? -1.6 : -1.2);
    out.push({ min: m.min, k: 'red', s: i, p: p.id, tx: (red ? 'Cartão vermelho direto para ' : 'Segundo amarelo e expulsão de ') + p.n + ` (${tn})!` });
  } else {
    X.yel[p.id] = 1; p.yc++; addR(X, p.id, -0.3);
    if (p.yc % 3 === 0) p.sus = Math.max(p.sus, 1);
    out.push({ min: m.min, k: 'yel', s: i, p: p.id, tx: `Cartão amarelo para ${p.n} (${tn})` + (p.yc % 3 === 0 ? ' — terceiro amarelo, está suspenso.' : '.') });
  }
}

/** @param {Side} sd @param {string} role */
function bestSub(sd, role) {
  const b = sd.bench.map(P).filter(avail);
  if (!b.length) return null;
  return b.sort((a, c) => eff(c, role) - eff(a, role))[0];
}

/** @param {any} m @param {Side} sd @param {number} k @param {number} inId @param {any[]} out @param {number} s */
export function doSub(m, sd, k, inId, out, s) {
  const oid = sd.xi[k];
  const outP = oid == null ? null : P(oid);
  sd.xi[k] = inId;
  sd.bench = sd.bench.filter((x) => x !== inId);
  sd.subs++; sd.pl[inId] = 1; sd.rat[inId] ??= 6.4;
  out.push({ min: m.min, k: 'sub', s, tx: `Substituição no ${G.teams[sd.tid].n}: sai ${outP ? outP.n : '—'}, entra ${P(inId).n}.` });
}

/** @param {any} m @param {Side} X @param {number} i @param {any[]} out */
function injury(m, X, i, out) {
  const f = onField(X);
  if (!f.length) return;
  const x = pick(f);
  x.p.inj = ri(1, 5);
  out.push({ min: m.min, k: 'inj', s: i, p: x.p.id, tx: `${x.p.n} (${G.teams[X.tid].s}) sente uma lesão e não consegue continuar.` });
  const b = X.subs < 5 ? bestSub(X, x.r) : null;
  if (b) doSub(m, X, x.k, b.id, out, i);
  else X.xi[x.k] = null;
}

/** @param {any} m @param {Side} sd @param {number} i @param {any[]} out */
function aiSubs(m, sd, i, out) {
  if (sd.subs >= 5 || m.min < 58 || m.min > 86 || rnd() > 0.35) return;
  let worst = -1, wf = 63;
  sd.xi.forEach((id, k) => { if (id != null && k > 0 && P(id).fit < wf) { wf = P(id).fit; worst = k; } });
  if (worst < 0) return;
  const r = sd.roles[worst];
  const b = bestSub(sd, r);
  if (b && eff(b, r) > eff(P(/** @type {number} */ (sd.xi[worst])), r) * 0.92) doSub(m, sd, worst, b.id, out, i);
}

/** Avança um minuto. Devolve os eventos do minuto. @param {any} m */
export function step(m) {
  m.min++;
  const [A, B] = m.sides;
  /** @type {any[]} */
  const out = [];
  [[A, B], [B, A]].forEach(([X, Y]) => {
    if (X.tid === G.my && !m.auto) return;
    const d = X.g - Y.g + (X.agg || 0);
    if (m.min === 65 && d < 0) X.ment = 'of';
    if (m.min === 80 && d === 1) X.ment = 'def';
  });
  const home = !m.fx.neutral;
  const sa = strength(A, home), sb = strength(B, false);
  const p = clamp(1 / (1 + Math.exp(-(sa.m - sb.m) / 10)), 0.3, 0.7);
  m.poss[0] += p; m.poss[1] += 1 - p;
  m.ball = p;
  [[A, B, sa, sb, p], [B, A, sb, sa, 1 - p]].forEach(([X, Y, sx, sy, px], i) => {
    const xg = XB * Math.exp((sx.a - sy.d) / XD) * Math.pow(px / 0.5, 0.6);
    if (rnd() < (xg * 8.5) / 90) shot(m, X, Y, i, out);
    if (rnd() < 0.021) card(m, X, i, out, false);
    else if (rnd() < 0.0006) card(m, X, i, out, true);
    if (rnd() < 0.0011) injury(m, X, i, out);
  });
  m.sides.forEach((/** @type {Side} */ sd) => {
    const dr = sd.ment === 'pres' ? 0.3 : 0.22;
    sd.xi.forEach((id) => {
      if (id == null) return;
      const q = P(id);
      q.fit = Math.max(5, q.fit - dr * (q.age > 30 ? 1.2 : 1) * (1.25 - q.a.res / 250));
    });
  });
  m.sides.forEach((/** @type {Side} */ sd, /** @type {number} */ i) => { if (sd.tid !== G.my || m.auto) aiSubs(m, sd, i, out); });
  if (m.min === 45) out.push({ min: 45, k: 'ht', tx: `Fim do primeiro tempo: ${G.teams[A.tid].s} ${A.g} x ${B.g} ${G.teams[B.tid].s}.` });
  if (m.min >= 90 + m.stop) {
    m.end = true;
    out.push({ min: m.min, k: 'end', tx: `Apita o árbitro! Fim de jogo: ${G.teams[A.tid].n} ${A.g} x ${B.g} ${G.teams[B.tid].n}.` });
  }
  m.ev.push(...out);
  return out;
}

/** Disputa de pênaltis. Devolve [gols do mandante, gols do visitante]. @param {Side} A @param {Side} B */
export function shootout(A, B) {
  /** @param {Side} s */
  const takers = (s) => {
    const ids = /** @type {number[]} */ (s.xi.filter((x) => x != null));
    return (ids.length ? ids : s.start).map(P).sort((a, b) => b.a.fin + b.a.dec - (a.a.fin + a.a.dec));
  };
  /** @param {Side} s */
  const keeper = (s) => { const g = s.xi[0] != null ? P(/** @type {number} */ (s.xi[0])) : null; return g ? g.a.ref : 30; };
  const ta = takers(A), tb = takers(B);
  const ka = keeper(A), kb = keeper(B);
  /** @param {Player} p @param {number} k */
  const kick = (p, k) => rnd() < clamp(0.76 + (p.a.fin * 0.6 + p.a.dec * 0.4 - k) / 220, 0.55, 0.92);
  let a = 0, b = 0;
  for (let i = 0; i < 5; i++) {
    if (kick(ta[i % ta.length], kb)) a++;
    if (a > b + (5 - i)) break;
    if (kick(tb[i % tb.length], ka)) b++;
    if (b > a + (4 - i)) break;
  }
  for (let i = 5; a === b && i < 30; i++) {
    if (kick(ta[i % ta.length], kb)) a++;
    if (kick(tb[i % tb.length], ka)) b++;
  }
  return [a, b];
}

/** Simula uma partida inteira sem interface. @param {Fixture} fx */
export function simulate(fx) {
  const m = newMatch(fx);
  m.auto = true;
  while (!m.end) step(m);
  finalize(m);
  return m;
}

/** Grava o resultado, notas, moral e bilheteria. @param {any} m */
export function finalize(m) {
  if (m.done) return;
  m.done = 1;
  const [A, B] = m.sides;
  const f = m.fx;
  f.hg = A.g; f.ag = B.g; f.done = 1;
  f.e = [...A.sc.map((/** @type {number[]} */ x) => [0, x[0], x[1]]), ...B.sc.map((/** @type {number[]} */ x) => [1, x[0], x[1]])];
  const league = f.comp === 'A' || f.comp === 'B';
  if (!league) {
    // gols em copas contam separado da artilharia do campeonato
    [A, B].forEach((s) => s.sc.forEach(([id]) => { const p = P(id); if (p) { p.g--; p.gc = (p.gc || 0) + 1; } }));
  }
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
      .forEach((p) => { if (!X.pl[p.id]) p.mor = clamp(p.mor - (p.per === 'amb' ? 3 : 2) + dm / 2, 0, 100); });
  });
  f.mm = motm ? /** @type {Player} */ (motm).id : null;
  if (f.h === G.my && !f.neutral) {
    const mult = f.comp === 'lib' || f.comp === 'sul' ? 1.3 : 1;
    const derby = G.teams[f.h].c === G.teams[f.a].c ? 1.4 : 1;
    const g = Math.round(G.teams[G.my].rep ** 2 * 38 * (0.8 + rnd() * 0.4) * mult * derby);
    G.cash += g;
    G.wk = (G.wk || 0) + g;
  }
}
