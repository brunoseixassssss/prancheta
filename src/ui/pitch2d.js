// Visualização 2D da partida: um campo em canvas com os 22 jogadores e a bola,
// animados a partir dos eventos do motor (posse, finalizações e gols).
import { G, P } from '../core/state.js';
import { F } from '../core/constants.js';

const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  resize() {
    const w = this.cv.clientWidth || 600;
    const h = Math.round(w * 0.62);
    const dpr = window.devicePixelRatio || 1;
    this.cv.width = w * dpr; this.cv.height = h * dpr;
    this.cv.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = w; this.H = h;
  }

  /** Chamado a cada minuto simulado. @param {any[]} out eventos do minuto */
  minute(out) {
    const m = this.m;
    const shot = out.find((e) => e.k === 'goal' || e.k === 'save' || e.k === 'miss');
    if (shot) {
      const right = shot.s === 0;  // mandante ataca para a direita
      this.ball.tx = right ? 0.965 : 0.035;
      this.ball.ty = shot.k === 'miss' ? (Math.random() < 0.5 ? 0.38 : 0.62) : 0.47 + Math.random() * 0.06;
      if (shot.k === 'goal') { this.flash = 'GOL!'; this.flashT = 90; this.reset = 50; }
      return;
    }
    const home = Math.random() < (m.ball ?? 0.5);
    this.ball.tx = home ? 0.45 + Math.random() * 0.4 : 0.15 + Math.random() * 0.4;
    this.ball.ty = 0.12 + Math.random() * 0.76;
  }

  /** Posição-alvo de cada jogador: formação + deslocamento do bloco em direção à bola. */
  targets() {
    /** @type {Record<string, {x:number,y:number,c1:string,c2:string,n:number,side:number}>} */
    const t = {};
    const shift = (this.ball.x - 0.5) * 0.38;
    this.m.sides.forEach((/** @type {any} */ sd, /** @type {number} */ s) => {
      const slots = F[sd.form];
      const team = G.teams[sd.tid];
      sd.xi.forEach((/** @type {number|null} */ id, /** @type {number} */ k) => {
        if (id == null) return;
        const [, sx, sy] = slots[k];
        let x = 0.04 + ((100 - sy) / 100) * 0.46;
        let y = 0.08 + (sx / 100) * 0.84;
        if (s === 1) { x = 1 - x; y = 1 - y; }
        if (k > 0) { x += shift; y += (this.ball.y - y) * 0.15; }
        else x += shift * 0.12;
        t[id] = { x: Math.max(0.02, Math.min(0.98, x)), y, c1: team.c1, c2: team.c2, n: k + 1, side: s };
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
    const { ctx, W, H } = /** @type {any} */ (this);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#1a7341' : '#1d7a45'; ctx.fillRect((i * W) / 10, 0, W / 10 + 1, H); }
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(W * 0.02, H * 0.04, W * 0.96, H * 0.92);
    ctx.beginPath(); ctx.moveTo(W / 2, H * 0.04); ctx.lineTo(W / 2, H * 0.96); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, H * 0.14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(W * 0.02, H * 0.27, W * 0.13, H * 0.46); ctx.strokeRect(W * 0.85, H * 0.27, W * 0.13, H * 0.46);
    ctx.strokeRect(W * 0.005, H * 0.42, W * 0.015, H * 0.16); ctx.strokeRect(W * 0.98, H * 0.42, W * 0.015, H * 0.16);
    const r = Math.max(7, W / 62);
    ctx.font = `700 ${Math.round(r * 1.05)}px Barlow Condensed, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // jogador mais perto da bola ganha o nome
    let near = null, nd = 1e9;
    for (const id in tg) {
      const p = this.pos[id];
      const d = (p.x - this.ball.x) ** 2 + (p.y - this.ball.y) ** 2;
      if (d < nd) { nd = d; near = id; }
      ctx.beginPath(); ctx.arc(p.x * W, p.y * H, r, 0, Math.PI * 2);
      ctx.fillStyle = tg[id].c1; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = tg[id].c2; ctx.stroke();
      ctx.fillStyle = tg[id].c2; ctx.fillText(String(tg[id].n), p.x * W, p.y * H + 1);
    }
    ctx.beginPath(); ctx.arc(this.ball.x * W, this.ball.y * H, r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#111'; ctx.stroke();
    if (near) {
      const p = this.pos[near];
      const pl = P(near);
      if (pl) {
        ctx.font = `600 ${Math.round(r * 1.1)}px Barlow, sans-serif`;
        const txt = pl.n.split(' ').slice(-1)[0];
        const tw = ctx.measureText(txt).width + 10;
        const x = Math.min(W - tw / 2 - 2, Math.max(tw / 2 + 2, p.x * W));
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(x - tw / 2, p.y * H - r * 2.9, tw, r * 1.7);
        ctx.fillStyle = '#fff'; ctx.fillText(txt, x, p.y * H - r * 2.05);
      }
    }
    if (this.flashT > 0) {
      ctx.globalAlpha = Math.min(1, this.flashT / 30);
      ctx.font = `700 ${Math.round(H * 0.22)}px Barlow Condensed, sans-serif`;
      ctx.fillStyle = '#ff5a36'; ctx.fillText(this.flash, W / 2, H / 2);
      ctx.globalAlpha = 1;
    }
  }

  stop() { this.alive = false; cancelAnimationFrame(this.raf); }
}
