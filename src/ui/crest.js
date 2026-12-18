// Escudos e uniformes.
// Por padrão o escudo é gerado: formato sorteado pelo nome, desenho e cores do uniforme tradicional (core/kits.js),
// estrelas pelos títulos conquistados na carreira. O usuário pode trocar qualquer escudo por uma imagem própria
// (Editor → Escudo); essas imagens ficam só neste navegador e nunca entram no save exportado nem na base de dados.
import { G } from '../core/state.js';
import { esc } from '../core/util.js';
import { kitOf } from '../core/kits.js';

/** Hash simples e estável. @param {string} s */
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const SHAPES = [
  'M20 1 L38 7 V22 C38 34 29 41 20 45 C11 41 2 34 2 22 V7 Z',          // clássico
  'M3 3 H37 V24 C37 35 29 41 20 45 C11 41 3 35 3 24 Z',               // suíço
  'M20 1 C31 1 38 9 38 21 C38 34 30 42 20 45 C10 42 2 34 2 21 C2 9 9 1 20 1 Z', // ovalado
  'M2 4 Q11 1 20 4 Q29 1 38 4 V25 C38 35 29 41 20 45 C11 41 2 35 2 25 Z', // ondulado
  'M20 1 L39 12 L34 34 L20 45 L6 34 L1 12 Z',                          // diamante
];
const GEN = ['plain', 'vstripes', 'sash', 'halves', 'band', 'hoops'];

/* ---------- escudos importados pelo usuário ---------- */
const PACK_KEY = 'prancheta-escudos';
/** @type {Record<string, string>|null} */
let pack = null;
/** Imagens de escudo por nome de clube. */
export function crestPack() {
  if (!pack) { try { pack = JSON.parse(localStorage.getItem(PACK_KEY) || '{}'); } catch { pack = {}; } }
  return /** @type {Record<string, string>} */ (pack);
}
/** @param {Record<string, string>} p */
function storePack(p) {
  pack = p;
  try { localStorage.setItem(PACK_KEY, JSON.stringify(p)); return true; } catch { return false; }
}
/** Grava (ou remove, com null) a imagem de um clube. @param {string} name @param {string|null} url */
export function setCrestImage(name, url) {
  const p = { ...crestPack() };
  if (url) p[name] = url; else delete p[name];
  return storePack(p);
}
/** Junta um pacote importado ao atual. Devolve quantos escudos entraram. @param {any} obj */
export function mergePack(obj) {
  const src = obj && obj.escudos && typeof obj.escudos === 'object' ? obj.escudos : obj;
  const p = { ...crestPack() };
  let n = 0;
  for (const [k, v] of Object.entries(src || {})) if (typeof v === 'string' && /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(v)) { p[k] = v; n++; }
  return storePack(p) ? n : -1;
}
export function clearPack() { storePack({}); }
export const packData = () => ({ tipo: 'prancheta-escudos', versao: 1, escudos: crestPack() });

/**
 * Converte um arquivo de imagem num quadrado de 96 px (PNG), mantendo a proporção.
 * @param {File} file @returns {Promise<string>}
 */
export function imageToCrest(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('O arquivo precisa ser uma imagem (PNG, JPG, WEBP ou SVG).')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const S = 96, cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      const w = img.naturalWidth || S, h = img.naturalHeight || S, k = Math.min(S / w, S / h);
      ctx.drawImage(img, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler essa imagem.')); };
    img.src = url;
  });
}

/* ---------- escudo gerado ---------- */
/** Formato, desenho e cores do escudo e do uniforme de um clube. @param {any} t */
export function look(t) {
  const h = hash(t.n || '');
  const kit = kitOf(t);
  if (kit) return { shape: h % SHAPES.length, pat: kit.k, kit: kit.k, c1: kit.c1, c2: kit.c2, c3: kit.c3 };
  const pat = GEN[(h >>> 4) % GEN.length];
  return { shape: h % SHAPES.length, pat, kit: pat === 'band' ? 'hoops' : pat, c1: t.c1, c2: t.c2, c3: undefined };
}

/** Títulos (Série A e Libertadores) conquistados durante a carreira. @param {any} t */
export function starsOf(t) {
  if (!G || !G.hist) return 0;
  const i = G.teams.indexOf(t);
  if (i < 0) return 0;
  return G.hist.reduce((s, h) => s + (h.champs && h.champs.A === i ? 1 : 0) + (h.champs && h.champs.lib === i ? 1 : 0), 0);
}

/**
 * Desenho do padrão dentro de uma área w×h (escudo 40×46, camisa 48×48).
 * @param {string} pat @param {string} c2 @param {string|undefined} c3 @param {number} w @param {number} h
 */
function patternSVG(pat, c2, c3, w, h) {
  const r = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ ww, /** @type {number} */ hh, /** @type {string} */ c) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="${esc(c)}"/>`;
  if (pat === 'vstripes') {
    const sw = w / 9;
    return [1, 3, 5, 7].map((i) => (c3 ? r(i * sw - 0.8, 0, sw + 1.6, h, c2) + r(i * sw + 0.6, 0, sw - 1.2, h, c3) : r(i * sw, 0, sw, h, c2))).join('');
  }
  if (pat === 'hoops') {
    const sh = h / 9;
    return [1, 3, 5, 7].map((i, k) => r(0, i * sh, w, sh, c3 && k % 2 ? c3 : c2)).join('');
  }
  if (pat === 'band') return r(0, h * 0.4, w, h * 0.13, c2) + (c3 ? r(0, h * 0.53, w, h * 0.08, c3) : '');
  if (pat === 'sash') return `<path d="M${-w * 0.1} ${h * 0.17} L${w * 0.25} ${-h * 0.04} L${w * 1.15} ${h * 0.83} L${w * 0.8} ${h * 1.04} Z" fill="${esc(c2)}"/>`;
  if (pat === 'halves') return r(w / 2, 0, w / 2, h, c2);
  return '';
}

let uid = 0;
/** Estrelas de títulos acima do escudo. @param {number} n @param {number} sz */
const starRowSVG = (n, sz) => `<svg width="${sz}" height="${Math.round(sz * 0.22)}" viewBox="0 0 40 9" aria-hidden="true" style="display:block;margin:0 auto">${Array.from({ length: n }, (_, i) => {
  const cx = 20 + (i - (n - 1) / 2) * 7.5;
  return `<path transform="translate(${cx - 3} 0) scale(.3)" d="M10 0 L12.9 6.9 L20 7.6 L14.6 12.3 L16.2 19.5 L10 15.7 L3.8 19.5 L5.4 12.3 L0 7.6 L7.1 6.9 Z" fill="#f2c230"/>`;
}).join('')}</svg>`;

/** Escudo: a imagem do usuário, se houver, senão o gerado. @param {any} t @param {number} [sz] */
export function crest(t, sz = 36) {
  if (!t) return '';
  const stars = Math.min(starsOf(t), 5);
  const img = crestPack()[t.n];
  if (img) {
    return `<span class="bdg bdg-img" style="width:${sz}px">${stars ? starRowSVG(stars, sz) : ''}<img src="${esc(img)}" width="${sz}" height="${Math.round(sz * 1.15)}" alt="" loading="lazy" decoding="async"></span>`;
  }
  const L = look(t);
  const id = 'cr' + uid++;
  const c1 = esc(L.c1), c2 = esc(L.c2);
  const d = SHAPES[L.shape];
  const sh = stars ? 9 : 0;
  const starRow = stars ? Array.from({ length: stars }, (_, i) => {
    const cx = 20 + (i - (stars - 1) / 2) * 7.5;
    return `<path transform="translate(${cx - 3} -9) scale(.3)" d="M10 0 L12.9 6.9 L20 7.6 L14.6 12.3 L16.2 19.5 L10 15.7 L3.8 19.5 L5.4 12.3 L0 7.6 L7.1 6.9 Z" fill="#f2c230"/>`;
  }).join('') : '';
  // contorno e monograma na cor que mais contrasta com o fundo
  const edge = colorDist(L.c1, L.c2) > 120 ? c2 : '#111111';
  const ini = esc((t.s || '').slice(0, 3));
  return `<svg class="bdg" width="${sz}" height="${Math.round(sz * (1.15 + sh / 46))}" viewBox="0 ${-sh} 40 ${46 + sh}" aria-hidden="true">${starRow}
<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>
<g clip-path="url(#${id})"><rect x="0" y="0" width="40" height="46" fill="${c1}"/>${patternSVG(L.pat, L.c2, L.c3, 40, 46)}</g>
<path d="${d}" fill="none" stroke="${edge}" stroke-width="2.4"/>
<ellipse cx="20" cy="19" rx="11.5" ry="7.5" fill="${c1}" stroke="${edge}" stroke-width="1.4"/>
<text x="20" y="22.4" text-anchor="middle" font-family="DM Sans,sans-serif" font-weight="800" font-size="10" fill="${edge}">${ini}</text></svg>`;
}

/* ---------- uniformes ---------- */
/** @param {string} hex */
function rgb(hex) {
  const h = (hex || '#000000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Distância entre cores (0–441). @param {string} a @param {string} b */
export function colorDist(a, b) {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

/**
 * Uniformes dos dois times. O visitante usa o reserva quando as cores se confundem.
 * @param {any} home @param {any} away
 */
export function kits(home, away) {
  const lh = look(home), la = look(away);
  const h = { c1: lh.c1, c2: lh.c2, c3: lh.c3, pat: lh.kit, alt: false };
  /** @type {{c1:string, c2:string, c3?:string, pat:string, alt:boolean}} */
  let a = { c1: la.c1, c2: la.c2, c3: la.c3, pat: la.kit, alt: false };
  if (colorDist(h.c1, a.c1) < 110) {
    // uniforme reserva: cores invertidas; se ainda parecer, branco ou preto
    a = { c1: la.c2, c2: la.c1, pat: 'plain', alt: true };
    if (colorDist(h.c1, a.c1) < 110) {
      const white = colorDist(h.c1, '#ffffff') > 180;
      a = { c1: white ? '#ffffff' : '#151515', c2: la.c1, pat: 'plain', alt: true };
    }
  }
  return [h, a];
}

/** Camisa em SVG (para o túnel e a ficha). @param {any} k @param {number} [sz] @param {string} [num] */
export function shirt(k, sz = 40, num = '') {
  const id = 'sh' + uid++;
  const d = 'M14 4 L20 2 Q24 7 28 2 L34 4 L46 12 L40 21 L35 18 V45 H13 V18 L8 21 L2 12 Z';
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="48" height="48" fill="${esc(k.c1)}"/>${patternSVG(k.pat, k.c2, k.c3, 48, 48)}</g><path d="${d}" fill="none" stroke="#0006" stroke-width="1.2"/>${num ? `<text x="24" y="33" text-anchor="middle" font-family="DM Sans,sans-serif" font-weight="800" font-size="15" fill="#fff" stroke="#000a" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${esc(num)}</text>` : ''}</svg>`;
}
