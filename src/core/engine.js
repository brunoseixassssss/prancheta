// Motor de partida: simula minuto a minuto, usando os atributos e as funções táticas.
// Também cuida de VAR, pênaltis, bola parada, marcação individual, clima, público e da linha de pressão.
import { G, P, squad, avail } from './state.js';
import { ROLES, MENT, XB, XD } from './constants.js';
import { rnd, ri, clamp, pick, gauss, wpick, getSeed } from './util.js';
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
  squad(tid).forEach((p) => { if (p.sus > 0) p.sus--; });
  /** @type {Side} */
  const sd = {
    tid, form: t.form, roles: teamRoles(tid).slice(), ment: tid === G.my ? t.ment : 'eq', xi, bench: benchFor(tid, xi),
    start: /** @type {number[]} */ (xi.filter((x) => x != null)), subs: 0, g: 0, sh: 0, ot: 0, yel: {}, red: 0, rat: {}, pl: {}, sc: [], ch,
  };
  xi.forEach((id) => { if (id != null) { sd.pl[id] = 1; sd.rat[id] = 6.4; } });
  return sd;
}

/** Capacidade do estádio do clube. @param {number} tid */
export const capacity = (tid) => Math.round((12000 + G.teams[tid].rep ** 2 * 8) / 100) * 100;
const LEAGUE_LIKE = ['A', 'B', 'sp', 'rj', 'mg', 'rs', 'csul', 'ne', 'cov'];

/** @param {Fixture} fx */
export function newMatch(fx) {
  const sides = [mkSide(fx.h), mkSide(fx.a)];
  const derby = G.teams[fx.h].c === G.teams[fx.a].c;
  const r = rnd();
  const weather = r < 0.15 ? 'chuva' : r < 0.4 ? 'nublado' : 'sol';
  const night = !LEAGUE_LIKE.includes(fx.comp) || rnd() < 0.45;
  const cap = capacity(fx.h);
  const fill = fx.h === G.my ? 40 + (G.fans ?? 55) * 0.6 : 50 + G.teams[fx.h].rep * 0.3;
  const att = Math.round((cap * clamp(fill + (derby ? 15 : 0) + (fx.neutral ? -10 : 0) + gauss() * 4, 15, 100)) / 100);
  const m = {
    fx, min: 0, end: false, sides, ev: /** @type {any[]} */ ([]), poss: [0, 0], stop: ri(2, 5), paused: false, auto: false, done: 0,
    weather, night, att, cap, derby, mom: /** @type {number[]} */ ([]), trail: [0, 0], varA: [0, 0], seed: getSeed(), mark: /** @type {any} */ (null), ball: 0.5,
  };
  // marcação individual no destaque do adversário (instrução do usuário)
  const ui = fx.h === G.my ? 0 : fx.a === G.my ? 1 : -1;
  if (ui >= 0 && G.setp && G.setp.mark) {
    const us = sides[ui], op = sides[1 - ui];
    /** @param {Side} s @param {string[]} pos */
    const pl = (s, pos) => /** @type {Player[]} */ (s.xi.map((id) => (id == null ? null : P(id))).filter((p) => p && pos.includes(p.pos)));
    const tgt = pl(op, ['ATA', 'MEI']).sort((a, b) => b.ovr - a.ovr)[0];
    const mk = pl(us, ['ZAG', 'VOL']).sort((a, b) => b.a.mar + b.a.des - a.a.mar - a.a.des)[0];
    if (tgt && mk) {
      m.mark = { side: ui, t: tgt.id, m: mk.id };
      m.ev.push({ min: 0, k: 'ko', tx: `${mk.n} fará marcação individual em ${tgt.n}.` });
    }
  }
  return m;
}

/** Bônus do usuário: comissão técnica e foco de treino. @param {any} sd */
function userBonus(sd) {
  if (sd.tid !== G.my || !G.staff) return [0, 0, 0];
  const aux = 0.15 * (G.staff.aux ? G.staff.aux.lvl : 1);
  return [aux, aux + (G.focus === 'tat' ? 0.8 : 0), aux + (G.focus === 'def' ? 0.8 : 0)];
}

/** Força de ataque, meio e defesa de um lado (vaga vazia vale 30). @param {any} sd @param {boolean} home @param {any} [m] */
export function strength(sd, home, m) {
  let a = 0, mm = 0, d = 0, wa = 0, wm = 0, wd = 0;
  sd.roles.forEach((/** @type {string} */ r, /** @type {number} */ i) => {
    const c = ROLES[r].c;
    wa += c[0]; wm += c[1]; wd += c[2];
    const id = sd.xi[i];
    const e = id == null ? 30 : eff(P(id), r);
    a += e * c[0]; mm += e * c[1]; d += e * c[2];
  });
  const mt = MENT[sd.ment] || MENT.eq;
  // mando de campo: a torcida do usuário pesa mais ou menos conforme o humor
  const h = home ? (sd.tid === G.my ? 1.5 + ((G.fans ?? 55) - 50) / 40 : 1.5) : 0;
  const b = userBonus(sd);
  const mark = m && m.mark && m.sides[m.mark.side] === sd ? -0.6 : 0;
  return { a: a / wa + mt[0] + h + b[0], m: mm / wm + mt[1] + h + b[1], d: d / wd + mt[2] + h + b[2] + mark };
}

/* ---------- lances ---------- */
/** @param {Side} sd */
const onField = (sd) => /** @type {{p:Player,r:string,k:number}[]} */ (sd.xi.map((id, k) => (id == null ? null : { p: P(id), r: sd.roles[k], k })).filter((x) => x !== null));
/** @param {Side} sd @param {number} id @param {number} d */
const addR = (sd, id, d) => { sd.rat[id] = (sd.rat[id] ?? 6.4) + d; };

const T = {
  cross: {
    goal: ['{c} cruza na medida e {p} cabeceia para o gol!', '{c} levanta na área e {p} completa de cabeça!', 'Cruzamento venenoso de {c} e {p} sobe mais que todo mundo!'],
    save: ['{c} cruza, {p} cabeceia firme e {g} faz grande defesa!', 'Cabeçada de {p} após cruzamento de {c}; {g} espalma!'],
    miss: ['{c} cruza e {p} cabeceia por cima do gol.', '{p} desvia o cruzamento de {c}, mas a bola sai.', 'Cruzamento de {c}, a zaga afasta antes de {p} chegar.'],
  },
  corner: {
    goal: ['Escanteio cobrado por {c}, {p} sobe e marca de cabeça!', 'Jogada ensaiada! {c} cobra o escanteio e {p} completa para o gol!'],
    save: ['Escanteio de {c}, {p} cabeceia e {g} salva em cima da linha!'],
    miss: ['Escanteio de {c}, {p} cabeceia para fora.', '{c} cobra o escanteio, a zaga tira de cabeça.'],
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
  fk: {
    goal: ['Falta perigosa... {p} bate por cima da barreira e é GOLAÇO!', 'Cobrança de falta de {p} no ângulo! Um gol de placa!'],
    save: ['{p} cobra a falta com força e {g} voa para espalmar!'],
    miss: ['{p} cobra a falta na barreira.', 'Falta cobrada por {p}, a bola passa raspando o travessão!'],
  },
};
/** @param {string} t @param {Record<string,string>} o */
const fill = (t, o) => t.replace(/\{(\w)\}/g, (_, k) => o[k] || '');

const CROSSERS = ['lof', 'ldef', 'pon', 'pta', 'mat'];
const PASSERS = ['vcon', 'arm', 'mat', 'mov', 'zcon'];
const DRIBBLERS = ['pon', 'pta', 'mat', 'mov', 'lof'];

/** @param {any[]} f @param {string[]} roles @param {(p:Player)=>number} val */
function top2(f, roles, val) {
  const v = f.filter((x) => roles.includes(x.r)).map((x) => val(x.p)).sort((a, b) => b - a).slice(0, 2);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 30;
}

/** Cobrador de bola parada: o escolhido pelo usuário, se estiver em campo; senão, o melhor. @param {Side} X @param {'ck'|'fk'|'pk'} kind @param {any[]} f */
function taker(X, kind, f) {
  const out = f.filter((x) => x.r !== 'gk' && x.r !== 'gkl');
  if (X.tid === G.my && G.setp && G.setp[kind] != null) { const t = out.find((x) => x.p.id === G.setp[kind]); if (t) return t; }
  const val = kind === 'ck' ? (/** @type {Player} */ p) => p.a.cru : kind === 'fk' ? (/** @type {Player} */ p) => p.a.fin + p.a.pas : (/** @type {Player} */ p) => p.a.fin + p.a.dec;
  return out.sort((a, b) => val(b.p) - val(a.p))[0] || f[0];
}

/** Gol (depois do VAR). @param {any} m @param {Side} X @param {Side} Y @param {number} i @param {any[]} out @param {Player} sp @param {any} cre @param {string} typ @param {string} tx */
function scoreGoal(m, X, Y, i, out, sp, cre, typ, tx) {
  X.g++; X.ot++; sp.g++; addR(X, sp.id, 1.1); X.sc.push([sp.id, m.min]);
  let as = 0;
  if (cre && cre.p.id !== sp.id) { cre.p.as++; addR(X, cre.p.id, 0.6); as = cre.p.id; }
  const gid = Y.xi[0];
  if (gid != null) addR(Y, gid, -0.35);
  out.push({ min: m.min, k: 'goal', s: i, typ, p: sp.id, c: cre ? cre.p.id : 0, as, tx: `GOL do ${G.teams[X.tid].n}! ` + tx });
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
    fk: 36,
  };
  /** @type {string} */
  let typ = wpick(Object.keys(kinds), (k) => Math.pow(kinds[/** @type {keyof typeof kinds} */ (k)] / 50, 3));
  const outfield = f.filter((x) => x.r !== 'gk' && x.r !== 'gkl');
  const marked = m.mark && m.mark.side !== i ? m.mark.t : -1;
  /** @param {any} x */
  const mw = (x) => (x.p.id === marked ? 0.5 : 1);
  /** @type {any} */
  let cre = null, sh;
  if (typ === 'cross') {
    if (rnd() < 0.35) { typ = 'corner'; cre = taker(X, 'ck', f); }
    else cre = wpick(f.filter((x) => CROSSERS.includes(x.r)).concat(outfield.slice(0, 1)), (x) => x.p.a.cru ** 2);
    sh = wpick(outfield.filter((x) => x !== cre), (x) => mw(x) * (ROLES[x.r].c[0] + (x.r === 'zag' ? (typ === 'corner' ? 0.6 : 0.25) : 0.12)) * x.p.a.cab ** 1.5);
  } else if (typ === 'through') {
    cre = wpick(f.filter((x) => PASSERS.includes(x.r)).concat(outfield.slice(0, 1)), (x) => (x.p.a.pas + x.p.a.vis) ** 2);
    sh = wpick(outfield.filter((x) => x !== cre), (x) => mw(x) * (ROLES[x.r].c[0] + 0.12) * ((x.p.a.fin + x.p.a.vel) / 2) ** 1.5);
  } else if (typ === 'dribble') {
    sh = wpick(outfield, (x) => mw(x) * (DRIBBLERS.includes(x.r) ? 1 : 0.2) * x.p.a.dri ** 1.5);
  } else if (typ === 'fk') {
    sh = taker(X, 'fk', f);
  } else {
    sh = wpick(outfield, (x) => mw(x) * (ROLES[x.r].c[1] + 0.05) * x.p.a.fin ** 2);
  }
  if (!sh) sh = pick(outfield.length ? outfield : f);
  const sp = sh.p;
  const head = typ === 'cross' || typ === 'corner';
  let skill = head ? sp.a.cab * 0.75 + sp.a.for * 0.25 : typ === 'through' ? sp.a.fin * 0.8 + sp.a.vel * 0.2 : typ === 'dribble' ? sp.a.fin * 0.6 + sp.a.dri * 0.4 : typ === 'fk' ? sp.a.fin * 0.5 + sp.a.pas * 0.3 + sp.a.dec * 0.2 : sp.a.fin;
  if (sp.id === marked) skill -= 6;
  const def = onField(Y).filter((x) => ['ZAG', 'LAT', 'VOL'].includes(x.p.pos));
  const dk = head ? (/** @type {Player} */ p) => p.a.cab : typ === 'through' ? (/** @type {Player} */ p) => (p.a.pos + p.a.vel) / 2 : typ === 'dribble' ? (/** @type {Player} */ p) => p.a.des : (/** @type {Player} */ p) => p.a.pos;
  const dq = def.length ? def.reduce((s, x) => s + dk(x.p), 0) / def.length : 30;
  const gid = Y.xi[0];
  const gk = gid != null ? P(gid) : null;
  const gq = gk ? (gk.a.ref * 0.65 + gk.a.pos * 0.35) * (0.85 + (0.15 * gk.fit) / 100) * (gk.pos === 'GOL' ? 1 : 0.4) : 25;
  let mult = { cross: 0.85, corner: 0.8, through: 1.15, dribble: 1, long: 0.55, fk: 0.45 }[/** @type {'cross'} */ (typ)];
  if (m.weather === 'chuva') mult *= typ === 'through' || typ === 'dribble' ? 0.9 : typ === 'long' ? 1.15 : 1;
  if (X.tid === G.my) mult *= G.focus === 'fin' ? 1.05 : G.focus === 'bp' && (typ === 'corner' || typ === 'fk') ? 1.3 : 1;
  if (Y.tid === G.my && G.focus === 'def') mult *= 0.95;
  const conv = clamp(0.118 * Math.exp((skill - (gq * 0.65 + dq * 0.35)) / 40) * mult, 0.03, 0.3);
  const names = { p: sp.n, c: cre ? cre.p.n : '', g: gk ? gk.n : 'o goleiro' };
  const tt = T[/** @type {keyof typeof T} */ (typ)];
  const r = rnd();
  const tn = G.teams[X.tid].s;
  if (r < conv) {
    // revisão do VAR
    if (rnd() < 0.08) {
      out.push({ min: m.min, k: 'var', s: i, tx: `Bola na rede para o ${G.teams[X.tid].n}... mas o VAR chama o árbitro para revisar o lance.` });
      if (rnd() < 0.45) {
        X.ot++; m.varA[i]++; addR(X, sp.id, -0.1);
        out.push({ min: m.min, k: 'var', s: i, ann: 1, tx: `Gol anulado! Impedimento de ${sp.n} por centímetros, segundo o VAR.` });
        return;
      }
      out.push({ min: m.min, k: 'var', s: i, tx: 'O VAR confirma: gol legal!' });
    }
    scoreGoal(m, X, Y, i, out, sp, cre, typ, fill(pick(tt.goal), names));
  } else if (r < conv + 0.27 && gk) {
    X.ot++; addR(Y, gk.id, 0.15);
    out.push({ min: m.min, k: 'save', s: i, typ, p: sp.id, tx: fill(pick(tt.save), names) + ` (${tn})` });
  } else out.push({ min: m.min, k: 'miss', s: i, typ, p: sp.id, tx: fill(pick(tt.miss), names) + ` (${tn})` });
}

/** Pênalti durante o jogo. @param {any} m @param {Side} X @param {Side} Y @param {number} i @param {any[]} out */
function penalty(m, X, Y, i, out) {
  const f = onField(X);
  if (!f.length) return;
  const tk = taker(X, 'pk', f);
  const gid = Y.xi[0];
  const gk = gid != null ? P(gid) : null;
  const viaVar = rnd() < 0.4;
  out.push({ min: m.min, k: 'pen', s: i, tx: (viaVar ? `Revisão no VAR... o árbitro vai ao monitor e marca pênalti para o ${G.teams[X.tid].n}!` : `Pênalti para o ${G.teams[X.tid].n}!`) + ` ${tk.p.n} vai para a cobrança.` });
  X.sh++;
  const ok = rnd() < clamp(0.76 + (tk.p.a.fin * 0.6 + tk.p.a.dec * 0.4 - (gk ? gk.a.ref : 30)) / 220, 0.55, 0.92);
  if (ok) scoreGoal(m, X, Y, i, out, tk.p, null, 'pk', `${tk.p.n} bate com categoria e converte o pênalti!`);
  else if (gk && rnd() < 0.7) { X.ot++; addR(Y, gk.id, 0.8); out.push({ min: m.min, k: 'save', s: i, typ: 'pk', p: tk.p.id, tx: `${gk.n} DEFENDE O PÊNALTI de ${tk.p.n}!` }); }
  else out.push({ min: m.min, k: 'miss', s: i, typ: 'pk', p: tk.p.id, tx: `${tk.p.n} manda o pênalti para fora!` });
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
  const sa = strength(A, home, m), sb = strength(B, false, m);
  const p = clamp(1 / (1 + Math.exp(-(sa.m - sb.m) / 10)), 0.3, 0.7);
  m.poss[0] += p; m.poss[1] += 1 - p;
  m.ball = p;
  [[A, B, sa, sb, p], [B, A, sb, sa, 1 - p]].forEach(([X, Y, sx, sy, px], i) => {
    const xg = XB * Math.exp((sx.a - sy.d) / XD) * Math.pow(px / 0.5, 0.6);
    if (rnd() < (xg * 8.5) / 90) shot(m, X, Y, i, out);
    else if (rnd() < 0.0028 * (xg / 1.15)) penalty(m, X, Y, i, out);
    if (rnd() < 0.021) card(m, X, i, out, false);
    else if (rnd() < 0.0006) card(m, X, i, out, true);
    if (rnd() < 0.0011 * (G.staff && X.tid === G.my ? 1 - 0.08 * G.staff.fis.lvl : 1)) injury(m, X, i, out);
  });
  const rain = m.weather === 'chuva' ? 1.08 : 1;
  m.sides.forEach((/** @type {Side} */ sd) => {
    const dr = (sd.ment === 'pres' ? 0.3 : 0.22) * rain * (sd.tid === G.my && G.focus === 'fis' ? 0.9 : 1);
    sd.xi.forEach((id) => {
      if (id == null) return;
      const q = P(id);
      q.fit = Math.max(5, q.fit - dr * (q.age > 30 ? 1.2 : 1) * (1.25 - q.a.res / 250));
    });
  });
  m.sides.forEach((/** @type {Side} */ sd, /** @type {number} */ i) => { if (sd.tid !== G.my || m.auto) aiSubs(m, sd, i, out); });
  // linha de pressão: posse + lances do minuto
  let mo = (p - 0.5) * 1.6;
  for (const e of out) {
    if (e.k === 'goal') mo += e.s === 0 ? 0.9 : -0.9;
    else if (['save', 'miss', 'pen', 'var'].includes(e.k)) mo += e.s === 0 ? 0.5 : -0.5;
  }
  m.mom.push(clamp(mo, -1, 1));
  if (A.g < B.g) m.trail[0] = 1;
  if (B.g < A.g) m.trail[1] = 1;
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
    return (ids.length ? ids : s.start).map(P).filter(Boolean).sort((a, b) => b.a.fin + b.a.dec - (a.a.fin + a.a.dec));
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

/** Grava o resultado, notas, moral, números pelo clube do usuário e bilheteria. @param {any} m */
export function finalize(m) {
  if (m.done) return;
  m.done = 1;
  const [A, B] = m.sides;
  const f = m.fx;
  f.hg = A.g; f.ag = B.g; f.done = 1;
  f.e = [...A.sc.map((/** @type {number[]} */ x) => [0, x[0], x[1]]), ...B.sc.map((/** @type {number[]} */ x) => [1, x[0], x[1]])];
  f.att = m.att;
  const league = f.comp === 'A' || f.comp === 'B';
  if (!league) [A, B].forEach((s) => s.sc.forEach(([id]) => { const p = P(id); if (p) { p.g--; p.gc = (p.gc || 0) + 1; } }));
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
      if (X.tid === G.my) { p.mc = p.mc || { ap: 0, g: 0 }; p.mc.ap++; }
      if (r > mr) { mr = r; motm = p; }
    }
    if (X.tid === G.my) X.sc.forEach(([id]) => { const p = P(id); if (p && p.mc) p.mc.g++; });
    squad(X.tid).filter(avail).sort((a, b) => b.ovr - a.ovr).slice(0, 14)
      .forEach((p) => { if (!X.pl[p.id]) p.mor = clamp(p.mor - (p.per === 'amb' ? 3 : 2) + dm / 2, 0, 100); });
  });
  f.mm = motm ? /** @type {Player} */ (motm).id : null;
  if (f.h === G.my && !f.neutral) {
    const mult = f.comp === 'lib' || f.comp === 'sul' ? 1.3 : 1;
    const g = Math.round(G.teams[G.my].rep ** 2 * 38 * (0.8 + rnd() * 0.4) * mult * (m.derby ? 1.4 : 1) * (0.5 + (0.6 * m.att) / m.cap));
    G.cash += g;
    G.wk = (G.wk || 0) + g;
  }
}
