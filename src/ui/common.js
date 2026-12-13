// Estado da interface, componentes pequenos, modal e navegação.
import { G } from '../core/state.js';
import { ROUNDS, COMP } from '../core/constants.js';
import { $, $$, esc, money } from '../core/util.js';
import { ovrTxt, ovrMid } from '../core/scouting.js';
import { renderStart } from './start.js';
import { vHome, vSquad, vTactics, vTable, vFixtures, vMarket, vInbox, vClub } from './views.js';
import { vCups } from './cups.js';
import { vEditor } from './editor.js';
import { vMatch } from './match.js';

/** Estado só da tela (não vai para o save). */
export const U = {
  view: 'home',
  tSel: /** @type {any} */ (null),  // seleção na tela de tática
  fxDate: /** @type {number|null} */ (null),
  tabDiv: /** @type {string|null} */ (null),
  cup: 'cdb',
  mkt: { pos: '', min: '', max: '', q: '', free: false },
  LM: /** @type {any} */ (null),     // partida ao vivo
  timer: /** @type {any} */ (null),
  spd: 1,
  mSel: /** @type {number|null} */ (null),
  edTeam: /** @type {number|null} */ (null),
  show2d: true,
};

/* ---------- componentes ---------- */
/** @param {any} t @param {number} [sz] */
export function badgeT(t, sz = 36) {
  if (!t) return '';
  return `<svg class="bdg" width="${sz}" height="${Math.round(sz * 1.15)}" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 1 L38 7 V22 C38 34 29 41 20 45 C11 41 2 34 2 22 V7 Z" fill="${esc(t.c1)}" stroke="${esc(t.c2)}" stroke-width="2.5"/><path d="M3 25 H37 V29 H3Z" fill="${esc(t.c2)}" opacity=".85"/><text x="20" y="19" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="11" fill="${esc(t.c2)}">${esc(t.s)}</text></svg>`;
}
/** @param {number} tid @param {number} [sz] */
export const badge = (tid, sz) => badgeT(G.teams[tid], sz);
/** @param {number} tid */
export const tname = (tid) => esc(G.teams[tid].n);

/** @param {string[]} f */
export const formH = (f) => `<span class="form">${f.slice(-5).map((x) => `<i class="f${x}">${x === 'W' ? 'V' : x === 'E' ? 'E' : 'D'}</i>`).join('')}</span>`;
/** @param {number} o */
export const ovrCol = (o) => (o >= 80 ? '#0b7a3e' : o >= 72 ? '#2f9e44' : o >= 65 ? '#8a9a12' : o >= 58 ? '#c27c0e' : '#b3412c');
/** @param {number} o */
export const ovrB = (o) => `<span class="ovr" style="background:${ovrCol(o)}">${o}</span>`;
/** Geral como o usuário enxerga (faixa para jogadores pouco observados). @param {any} p */
export const ovrF = (p) => `<span class="ovr" style="background:${ovrCol(ovrMid(p))}">${ovrTxt(p)}</span>`;
/** @param {string} p */
export const posB = (p) => `<span class="pos p-${esc(p)}">${esc(p)}</span>`;
/** @param {number} f */
export const fitB = (f) => `<div class="bar" title="Condição ${Math.round(f)}%"><i style="width:${Math.round(f)}%;background:${f > 75 ? 'var(--win)' : f > 55 ? 'var(--yel)' : 'var(--loss)'}"></i></div>`;
/** @param {number} m */
export const moodTxt = (m) => (m >= 75 ? 'Ótima' : m >= 60 ? 'Boa' : m >= 45 ? 'Normal' : m >= 30 ? 'Baixa' : 'Péssima');
/** @param {any} p */
export function stat(p) {
  if (p.inj) return `<span class="tag">Lesão ${p.inj}r</span>`;
  if (p.sus) return '<span class="tag" style="background:#b8860b">Suspenso</span>';
  if (p.loan && p.loan.from !== G.my) return '<span class="tag" style="background:#6d4c41">Emprestado</span>';
  if (p.lst) return '<span class="tag" style="background:#1f6fb2">À venda</span>';
  return '';
}
/** @param {string} comp */
export const compTag = (comp) => `<span class="ctag c-${esc(comp)}">${esc(COMP[/** @type {keyof typeof COMP} */ (comp)] || comp)}</span>`;

/* ---------- modal ---------- */
let locked = false; // modais que exigem uma escolha (demissão, fim de temporada)
/** @param {string} h @param {{locked?: boolean}} [opts] */
export function modal(h, opts = {}) {
  locked = !!opts.locked;
  $('#mbox').innerHTML = h;
  $('#modal').hidden = false;
  const f = /** @type {HTMLElement|null} */ ($('#mbox button,#mbox input'));
  if (f) f.focus();
}
export function closeModal() {
  locked = false;
  $('#modal').hidden = true;
  $('#mbox').innerHTML = '';
}
$('#modal').addEventListener('click', (e) => { if (/** @type {HTMLElement} */ (e.target).id === 'modal' && !locked) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden && !locked) closeModal(); });

/* ---------- casca e navegação ---------- */
const NAV = [['home', 'Início'], ['squad', 'Elenco'], ['tactics', 'Tática'], ['table', 'Tabelas'], ['cups', 'Copas'], ['fixtures', 'Jogos'], ['market', 'Mercado'], ['inbox', 'Mensagens'], ['club', 'Clube'], ['editor', 'Editor']];

export function shell() {
  const t = G.teams[G.my];
  const live = !!U.LM;
  $('#club').innerHTML = `${badge(G.my, 30)}<span>${esc(t.n)}</span>`;
  $('#hinfo').innerHTML = `<span>Temporada<b>${G.season}</b></span><span>Rodada<b>${Math.min(G.lp + 1, ROUNDS)}/${ROUNDS}</b></span><span>Caixa<b>${money(G.cash)}</b></span>`;
  const unread = G.inbox.filter((m) => !m.rd).length;
  $('#nav').hidden = false;
  $('#nav').innerHTML = NAV.map(([k, l]) => `<button data-v="${k}" class="${U.view === k ? 'on' : ''}" ${live ? 'disabled' : ''}>${l}${k === 'inbox' && unread ? `<span class="dot">${unread}</span>` : ''}</button>`).join('');
  $$('[data-v]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => go(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.v))));
}

/** @param {string} v */
export function go(v) {
  U.view = v;
  U.tSel = null;
  render();
  window.scrollTo(0, 0);
}

const VIEWS = { home: vHome, squad: vSquad, tactics: vTactics, table: vTable, cups: vCups, fixtures: vFixtures, market: vMarket, inbox: vInbox, club: vClub, editor: vEditor, match: vMatch };

export function render() {
  if (!G) { renderStart(); return; }
  shell();
  (VIEWS[/** @type {keyof typeof VIEWS} */ (U.view)] || vHome)();
}
