// Escudos e uniformes gerados a partir do nome e das cores do clube.
// Cada clube ganha um formato, um desenho e estrelas pelos títulos conquistados durante a carreira.
import { G } from '../core/state.js';
import { esc } from '../core/util.js';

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
const PATTERNS = ['plain', 'vstripes', 'sash', 'halves', 'band', 'chevron', 'hoops'];

/** Desenho do escudo e do uniforme de um clube. @param {any} t */
export function look(t) {
  const h = hash(t.n || '');
  const pat = PATTERNS[(h >>> 4) % PATTERNS.length];
  // a camisa segue o desenho do escudo
  const kit = /** @type {Record<string,string>} */ ({ vstripes: 'vstripes', sash: 'sash', halves: 'halves', hoops: 'hoops', band: 'hoops' })[pat] || 'plain';
  return { shape: h % SHAPES.length, pat, kit };
}

/** Títulos (Série A e Libertadores) conquistados durante a carreira. @param {any} t */
export function starsOf(t) {
  if (!G || !G.hist) return 0;
  const i = G.teams.indexOf(t);
  if (i < 0) return 0;
  return G.hist.reduce((s, h) => s + (h.champs && h.champs.A === i ? 1 : 0) + (h.champs && h.champs.lib === i ? 1 : 0), 0);
}

let uid = 0;
/** Escudo em SVG. @param {any} t @param {number} [sz] */
export function crest(t, sz = 36) {
  if (!t) return '';
  const { shape, pat } = look(t);
  const id = 'cr' + uid++;
  const c1 = esc(t.c1), c2 = esc(t.c2);
  const d = SHAPES[shape];
  const fill = {
    plain: '',
    vstripes: [8, 18, 28].map((x) => `<rect x="${x}" y="0" width="5" height="46" fill="${c2}"/>`).join(''),
    sash: `<path d="M-4 8 L10 -2 L46 38 L32 48 Z" fill="${c2}"/>`,
    halves: `<rect x="20" y="0" width="20" height="46" fill="${c2}"/>`,
    band: `<rect x="0" y="24" width="40" height="6" fill="${c2}"/>`,
    chevron: `<path d="M0 16 L20 30 L40 16 V23 L20 37 L0 23 Z" fill="${c2}"/>`,
    hoops: [12, 24, 36].map((y) => `<rect x="0" y="${y}" width="40" height="5" fill="${c2}"/>`).join(''),
  }[pat] || '';
  const stars = Math.min(starsOf(t), 5);
  const sh = stars ? 9 : 0;
  const starRow = stars ? Array.from({ length: stars }, (_, i) => {
    const cx = 20 + (i - (stars - 1) / 2) * 7.5;
    return `<path transform="translate(${cx - 3} 0) scale(.3)" d="M10 0 L12.9 6.9 L20 7.6 L14.6 12.3 L16.2 19.5 L10 15.7 L3.8 19.5 L5.4 12.3 L0 7.6 L7.1 6.9 Z" fill="#f2c230"/>`;
  }).join('') : '';
  // monograma: iniciais no centro, sobre um medalhão para garantir leitura em qualquer desenho
  const ini = esc((t.s || '').slice(0, 3));
  return `<svg class="bdg" width="${sz}" height="${Math.round(sz * (1.15 + sh / 46))}" viewBox="0 ${-sh} 40 ${46 + sh}" aria-hidden="true">${starRow}
<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>
<g clip-path="url(#${id})"><rect x="0" y="0" width="40" height="46" fill="${c1}"/>${fill}</g>
<path d="${d}" fill="none" stroke="${c2}" stroke-width="2.4"/>
<ellipse cx="20" cy="19" rx="11.5" ry="7.5" fill="${c1}" stroke="${c2}" stroke-width="1.4"/>
<text x="20" y="22.4" text-anchor="middle" font-family="DM Sans,sans-serif" font-weight="800" font-size="10" fill="${c2}">${ini}</text></svg>`;
}

/* ---------- uniformes ---------- */
/** @param {string} hex */
function rgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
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
  const h = { c1: home.c1, c2: home.c2, pat: lh.kit, alt: false };
  let a = { c1: away.c1, c2: away.c2, pat: la.kit, alt: false };
  if (colorDist(home.c1, away.c1) < 110) {
    // uniforme reserva: cores invertidas; se ainda parecer, branco ou preto
    a = { c1: away.c2, c2: away.c1, pat: 'plain', alt: true };
    if (colorDist(home.c1, a.c1) < 110) {
      const white = colorDist(home.c1, '#ffffff') > 180;
      a = { c1: white ? '#ffffff' : '#151515', c2: away.c1, pat: 'plain', alt: true };
    }
  }
  return [h, a];
}

/** Camisa em SVG (para o túnel e a ficha). @param {any} k @param {number} [sz] @param {string} [num] */
export function shirt(k, sz = 40, num = '') {
  const id = 'sh' + uid++;
  const pat = {
    plain: '',
    vstripes: [10, 18, 26, 34].map((x) => `<rect x="${x}" y="0" width="4" height="48" fill="${esc(k.c2)}"/>`).join(''),
    hoops: [14, 24, 34].map((y) => `<rect x="0" y="${y}" width="48" height="5" fill="${esc(k.c2)}"/>`).join(''),
    sash: `<path d="M4 4 L14 0 L44 40 L34 48 Z" fill="${esc(k.c2)}"/>`,
    halves: `<rect x="24" y="0" width="24" height="48" fill="${esc(k.c2)}"/>`,
  }[/** @type {'plain'} */ (k.pat)] || '';
  const d = 'M14 4 L20 2 Q24 7 28 2 L34 4 L46 12 L40 21 L35 18 V45 H13 V18 L8 21 L2 12 Z';
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="48" height="48" fill="${esc(k.c1)}"/>${pat}</g><path d="${d}" fill="none" stroke="#0006" stroke-width="1.2"/>${num ? `<text x="24" y="33" text-anchor="middle" font-family="DM Sans,sans-serif" font-weight="800" font-size="15" fill="#fff" stroke="#000a" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">${esc(num)}</text>` : ''}</svg>`;
}
