// Visualização 2D da partida: campo em canvas com os 22 jogadores, a bola, os uniformes,
// a torcida, a noite com refletores e a chuva. Também desenha o replay dos gols.
import { G, P } from '../core/state.js';
import { F } from '../core/constants.js';
import { kits } from './crest.js';

const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Gramado, linhas, arquibancadas e iluminação.
 * @param {CanvasRenderingContext2D} ctx @param {number} W @param {number} H
 * @param {{night?:boolean, fill?:number, colors?:string[], seed?:number}} o
 */
export function drawField(ctx, W, H, o = {}) {
  const stand = H * 0.07;
  // arquibancada (público proporcional à ocupação)
  ctx.fillStyle = o.night ? '#0b0f14' : '#2b3330';
  ctx.fillRect(0, 0, W, H);
  const fill = o.fill ?? 0.6;
  const cols = o.colors || ['#ffffff'];
  let s = o.seed || 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const y0 of [0, H - stand]) {
    for (let x = 2; x < W; x += 5) for (let y = y0 + 2; y < y0 + stand - 1; y += 4) {
      if (rnd() > fill) continue;
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      ctx.globalAlpha = o.night ? 0.55 : 0.8;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.globalAlpha = 1;
  const top = stand, h = H - 2 * stand;
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#1a7341' : '#1e7c46'; ctx.fillRect((i * W) / 12, top, W / 12 + 1, h); }
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.5;
  const L = (/** @type {number} */ x, /** @type {number} */ y) => [x * W, top + y * h];
  const rect = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ hh) => { const [a, b] = L(x, y); ctx.strokeRect(a, b, w * W, hh * h); };
  rect(0.02, 0.03, 0.96, 0.94);
  ctx.beginPath(); ctx.moveTo(W / 2, top + h * 0.03); ctx.lineTo(W / 2, top + h * 0.97); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, top + h / 2, h * 0.15, 0, Math.PI * 2); ctx.stroke();
  rect(0.02, 0.24, 0.13, 0.52); rect(0.85, 0.24, 0.13, 0.52); rect(0.02, 0.38, 0.05, 0.24); rect(0.93, 0.38, 0.05, 0.24);
  ctx.strokeStyle = '#fff'; rect(0.006, 0.43, 0.014, 0.14); rect(0.98, 0.43, 0.014, 0.14);
  if (o.night) {
    // noite: escurece o gramado e acende quatro refletores
    ctx.fillStyle = 'rgba(5,10,25,.38)'; ctx.fillRect(0, top, W, h);
    for (const [x, y] of [[0.02, 0], [0.98, 0], [0.02, 1], [0.98, 1]]) {
      const g = ctx.createRadialGradient(x * W, y * H, 2, x * W, y * H, W * 0.55);
      g.addColorStop(0, 'rgba(255,250,220,.35)'); g.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(x * W, y * H + (y ? -4 : 4), 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  return { top, h };
}

/** Jogador como camisa redonda com o desenho do uniforme. @param {CanvasRenderingContext2D} ctx */
function drawPlayer(ctx, x, y, r, k, num, gk) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
  ctx.fillStyle = gk ? '#f2c230' : k.c1; ctx.fill();
  if (!gk && k.pat !== 'plain') {
    ctx.clip();
    ctx.fillStyle = k.c2;
    if (k.pat === 'vstripes') for (let i = -2; i <= 2; i += 2) { ctx.fillStyle = k.c2; ctx.fillRect(x + i * r * 0.35 - r * 0.17, y - r, r * 0.34, 2 * r); if (k.c3) { ctx.fillStyle = k.c3; ctx.fillRect(x + i * r * 0.35 - r * 0.1, y - r, r * 0.2, 2 * r); } }
    else if (k.pat === 'hoops') for (let i = -1; i <= 1; i++) { ctx.fillStyle = k.c3 && i === 0 ? k.c3 : k.c2; ctx.fillRect(x - r, y + i * r * 0.6 - r * 0.15, 2 * r, r * 0.3); }
    else if (k.pat === 'band') { ctx.fillRect(x - r, y - r * 0.2, 2 * r, r * 0.34); if (k.c3) { ctx.fillStyle = k.c3; ctx.fillRect(x - r, y + r * 0.14, 2 * r, r * 0.2); } }
    else if (k.pat === 'sash') { ctx.beginPath(); ctx.moveTo(x - r, y - r * 0.6); ctx.lineTo(x - r * 0.4, y - r); ctx.lineTo(x + r, y + r * 0.6); ctx.lineTo(x + r * 0.4, y + r); ctx.fill(); }
    else if (k.pat === 'halves') ctx.fillRect(x, y - r, r, 2 * r);
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 2; ctx.strokeStyle = gk ? '#222' : k.c2; ctx.stroke();
  // número sempre legível: branco com contorno escuro (goleiro: escuro sobre amarelo)
  ctx.fillStyle = gk ? '#222' : '#fff';
  ctx.strokeStyle = gk ? '#f2c230' : '#0009'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.strokeText(String(num), x, y + 1); ctx.fillText(String(num), x, y + 1);
}

/** Gotas de chuva. @param {CanvasRenderingContext2D} ctx @param {any[]} drops */
function drawRain(ctx, W, H, drops) {
  ctx.strokeStyle = 'rgba(200,220,255,.45)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const d of drops) {
    d.y += d.v; d.x -= d.v * 0.25;
    if (d.y > H) { d.y = -10; d.x = Math.random() * W * 1.2; }
    ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + 10);
  }
  ctx.stroke();
}

export class Pitch2D {
  /** @param {HTMLCanvasElement} canvas @param {any} m */
  constructor(canvas, m) {
    this.cv = canvas;
    this.ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    this.m = m;
    this.ball = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    /** @type {Record<string, {x:number,y:number}>} */
    this.pos = {};
    this.flash = '';
    this.flashT = 0;
    this.raf = 0;
    this.alive = true;
    this.kits = kits(G.teams[m.sides[0].tid], G.teams[m.sides[1].tid]);
    this.drops = m.weather === 'chuva' ? Array.from({ length: 90 }, () => ({ x: Math.random() * 900, y: Math.random() * 600, v: 6 + Math.random() * 5 })) : [];
    /** @type {HTMLCanvasElement|null} */
    this.bg = null;
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  resize() {
    const w = this.cv.clientWidth || 600;
    const h = Math.round(w * 0.66);
    const dpr = window.devicePixelRatio || 1;
    this.cv.width = w * dpr; this.cv.height = h * dpr;
    this.cv.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = w; this.H = h; this.dpr = dpr;
    // o fundo (arquibancada, gramado e luz) é desenhado uma vez só
    const bg = document.createElement('canvas');
    bg.width = w * dpr; bg.height = h * dpr;
    const bctx = /** @type {CanvasRenderingContext2D} */ (bg.getContext('2d'));
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const home = G.teams[this.m.sides[0].tid], away = G.teams[this.m.sides[1].tid];
    const area = drawField(bctx, w, h, { night: this.m.night, fill: (this.m.att || 1) / (this.m.cap || 1), colors: [home.c1, home.c1, home.c1, home.c2, away.c1], seed: this.m.fx.h * 31 + 7 });
    this.top = area.top; this.ph = area.h;
    this.bg = bg;
  }

  /** Chamado a cada minuto simulado. @param {any[]} out eventos do minuto */
  minute(out) {
    const m = this.m;
    const shot = out.find((e) => e.k === 'goal' || e.k === 'save' || e.k === 'miss' || e.k === 'pen');
    if (shot) {
      const right = shot.s === 0;  // mandante ataca para a direita
      this.ball.tx = right ? 0.97 : 0.03;
      this.ball.ty = shot.k === 'miss' ? (Math.random() < 0.5 ? 0.36 : 0.64) : 0.46 + Math.random() * 0.08;
      if (shot.k === 'goal') { this.flash = 'GOL!'; this.flashT = 90; this.reset = 50; }
      if (shot.k === 'pen') { this.ball.tx = right ? 0.9 : 0.1; this.ball.ty = 0.5; }
      return;
    }
    if (out.some((e) => e.k === 'var')) { this.flash = 'VAR'; this.flashT = 70; }
    const home = Math.random() < (m.ball ?? 0.5);
    this.ball.tx = home ? 0.45 + Math.random() * 0.4 : 0.15 + Math.random() * 0.4;
    this.ball.ty = 0.12 + Math.random() * 0.76;
  }

  /** Posição-alvo de cada jogador: formação + deslocamento do bloco em direção à bola. */
  targets() {
    /** @type {Record<string, {x:number,y:number,k:any,n:number,gk:boolean}>} */
    const t = {};
    const shift = (this.ball.x - 0.5) * 0.38;
    this.m.sides.forEach((/** @type {any} */ sd, /** @type {number} */ s) => {
      const slots = F[sd.form];
      sd.xi.forEach((/** @type {number|null} */ id, /** @type {number} */ k) => {
        if (id == null) return;
        const [, sx, sy] = slots[k];
        let x = 0.04 + ((100 - sy) / 100) * 0.46;
        let y = 0.08 + (sx / 100) * 0.84;
        if (s === 1) { x = 1 - x; y = 1 - y; }
        if (k > 0) { x += shift; y += (this.ball.y - y) * 0.15; }
        else x += shift * 0.12;
        t[id] = { x: Math.max(0.02, Math.min(0.98, x)), y, k: this.kits[s], n: k + 1, gk: k === 0 };
      });
    });
    return t;
  }

  loop() {
    if (!this.alive || !this.cv.isConnected) { this.alive = false; return; }
    const k = reduce ? 1 : 0.08;
    if (this.reset !== undefined && --this.reset <= 0) { this.ball.tx = 0.5; this.ball.ty = 0.5; this.reset = undefined; }
    this.ball.x += (this.ball.tx - this.ball.x) * (reduce ? 1 : 0.12);
    this.ball.y += (this.ball.ty - this.ball.y) * (reduce ? 1 : 0.12);
    const tg = this.targets();
    for (const id in tg) {
      const p = this.pos[id] || (this.pos[id] = { x: tg[id].x, y: tg[id].y });
      p.x += (tg[id].x - p.x) * k;
      p.y += (tg[id].y - p.y) * k;
    }
    this.draw(tg);
    if (this.flashT > 0) this.flashT--;
    this.raf = requestAnimationFrame(this.loop);
  }

  /** @param {Record<string, any>} tg */
  draw(tg) {
    const { ctx, W, H, top, ph } = /** @type {any} */ (this);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.bg) ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const Y = (/** @type {number} */ y) => top + y * ph;
    const r = Math.max(7, W / 62);
    ctx.font = `800 ${Math.round(r * 1.05)}px 'DM Sans', sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let near = null, nd = 1e9;
    for (const id in tg) {
      const p = this.pos[id];
      const d = (p.x - this.ball.x) ** 2 + (p.y - this.ball.y) ** 2;
      if (d < nd) { nd = d; near = id; }
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(p.x * W + 2, Y(p.y) + r * 0.9, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      drawPlayer(ctx, p.x * W, Y(p.y), r, tg[id].k, tg[id].n, tg[id].gk);
    }
    ctx.beginPath(); ctx.arc(this.ball.x * W, Y(this.ball.y), r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#111'; ctx.stroke();
    if (near) {
      const p = this.pos[near];
      const pl = P(near);
      if (pl) {
        ctx.font = `600 ${Math.round(r * 1.1)}px 'DM Sans', sans-serif`;
        const txt = pl.n.split(' ').slice(-1)[0];
        const tw = ctx.measureText(txt).width + 10;
        const x = Math.min(W - tw / 2 - 2, Math.max(tw / 2 + 2, p.x * W));
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(x - tw / 2, Y(p.y) - r * 2.9, tw, r * 1.7);
        ctx.fillStyle = '#fff'; ctx.fillText(txt, x, Y(p.y) - r * 2.05);
      }
    }
    if (this.drops.length && !reduce) drawRain(ctx, W, H, this.drops);
    if (this.flashT > 0) {
      ctx.globalAlpha = Math.min(1, this.flashT / 30);
      ctx.font = `800 ${Math.round(H * 0.22)}px 'DM Sans', sans-serif`;
      ctx.fillStyle = this.flash === 'VAR' ? '#f2c230' : '#FFCB05';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.strokeText(this.flash, W / 2, H / 2); ctx.fillText(this.flash, W / 2, H / 2);
      ctx.globalAlpha = 1;
    }
  }

  stop() { this.alive = false; cancelAnimationFrame(this.raf); }
}

/**
 * Replay de um gol: o lance reconstruído a partir do tipo de jogada, de quem criou e de quem finalizou.
 * @param {HTMLCanvasElement} cv @param {any} m @param {any} e evento de gol
 */
export function playReplay(cv, m, e) {
  const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const W = cv.clientWidth || 520, H = Math.round(W * 0.66);
  const dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ks = kits(G.teams[m.sides[0].tid], G.teams[m.sides[1].tid]);
  const atk = ks[e.s], def = ks[1 - e.s];
  const right = e.s === 0;
  /** @param {number} x */
  const fx = (x) => (right ? x : 1 - x);
  // roteiro (coordenadas do campo, atacando para a direita): [criador, finalizador, bola]
  let seed = (e.min * 131 + e.p * 7) % 997;
  const r01 = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const wing = r01() < 0.5 ? 0.1 : 0.9;
  /** @type {Record<string, number[][]>} */
  const plans = {
    cross: [[0.72, wing], [0.88, wing], [0.88, 0.5], [0.97, 0.5]],
    corner: [[0.99, wing > 0.5 ? 0.99 : 0.01], [0.99, wing > 0.5 ? 0.99 : 0.01], [0.92, 0.48], [0.995, 0.5]],
    through: [[0.55, 0.5], [0.68, 0.42], [0.86, 0.47], [0.99, 0.53]],
    dribble: [[0.6, wing], [0.74, wing > 0.5 ? 0.7 : 0.3], [0.86, 0.55], [0.99, 0.46]],
    long: [[0.6, 0.5], [0.68, 0.45], [0.72, 0.45], [0.995, 0.42]],
    fk: [[0.74, 0.4], [0.74, 0.4], [0.74, 0.4], [0.995, 0.44]],
    pk: [[0.89, 0.5], [0.89, 0.5], [0.89, 0.5], [0.995, 0.56]],
  };
  const path = plans[e.typ] || plans.through;
  const defs = Array.from({ length: 5 }, (_, i) => [0.8 + r01() * 0.12, 0.25 + i * 0.12 + (r01() - 0.5) * 0.05]);
  const cre = e.c ? P(e.c) : null, sco = P(e.p);
  const T = reduce ? 1 : 150;
  let f = 0;
  const lerp = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function frame() {
    if (!cv.isConnected) return;
    const t = Math.min(1, f / T);
    const area = drawField(ctx, W, H, { night: m.night, fill: m.att / m.cap, colors: [atk.c1, def.c1], seed: 3 });
    const Y = (/** @type {number} */ y) => area.top + y * area.h;
    // três trechos: criador → finalizador → finalização
    const seg = t < 0.35 ? 0 : t < 0.7 ? 1 : 2;
    const st = seg === 0 ? t / 0.35 : seg === 1 ? (t - 0.35) / 0.35 : (t - 0.7) / 0.3;
    const ball = lerp(path[seg], path[seg + 1], Math.min(1, st));
    const scorerPos = seg === 0 ? lerp([path[1][0] - 0.08, path[1][1] + 0.1], path[1], st) : seg === 1 ? lerp(path[1], path[2], st) : path[2];
    const r = Math.max(8, W / 50);
    ctx.font = `800 ${Math.round(r)}px 'DM Sans', sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    defs.forEach(([x, y], i) => drawPlayer(ctx, fx(x - (seg ? 0.02 * st : 0)) * W, Y(y), r, def, String(i + 2), false));
    drawPlayer(ctx, fx(0.985) * W, Y(0.5 + (seg === 2 ? (ball[1] - 0.5) * st * 0.6 : 0)), r, def, '1', true);
    if (cre && e.typ !== 'dribble') drawPlayer(ctx, fx(path[0][0]) * W, Y(path[0][1]), r, atk, '', false);
    drawPlayer(ctx, fx(scorerPos[0]) * W, Y(scorerPos[1]), r * 1.1, atk, '', false);
    // rastro da bola
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(fx(path[0][0]) * W, Y(path[0][1]));
    for (let k = 1; k <= seg; k++) ctx.lineTo(fx(path[k][0]) * W, Y(path[k][1]));
    ctx.lineTo(fx(ball[0]) * W, Y(ball[1])); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(fx(ball[0]) * W, Y(ball[1]), r * 0.45, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.stroke();
    // legendas
    ctx.font = `600 ${Math.round(r * 1.05)}px 'DM Sans', sans-serif`;
    /** @param {string} txt @param {number[]} p */
    const label = (txt, p) => { const tw = ctx.measureText(txt).width + 10; const x = Math.min(W - tw / 2, Math.max(tw / 2, fx(p[0]) * W)); ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - tw / 2, Y(p[1]) - r * 2.8, tw, r * 1.6); ctx.fillStyle = '#fff'; ctx.fillText(txt, x, Y(p[1]) - r * 2); };
    if (cre && seg === 0 && e.typ !== 'dribble') label(cre.n.split(' ').slice(-1)[0], path[0]);
    if (sco) label(sco.n.split(' ').slice(-1)[0], scorerPos);
    if (t >= 1) {
      ctx.font = `800 ${Math.round(H * 0.18)}px 'DM Sans', sans-serif`;
      ctx.fillStyle = '#FFCB05'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.strokeText('GOL!', W / 2, H / 2); ctx.fillText('GOL!', W / 2, H / 2);
      return;
    }
    f++;
    requestAnimationFrame(frame);
  }
  frame();
}
