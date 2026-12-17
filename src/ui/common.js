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
import { vPaper, vCareer } from './extra.js';
import { crest } from './crest.js';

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
  paper: /** @type {number|null} */ (null),
  regTab: /** @type {string|null} */ (null),
};

/* ---------- componentes ---------- */
/** @param {any} t @param {number} [sz] */
export const badgeT = (t, sz = 36) => crest(t, sz);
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
  if (p.nt) return '<span class="tag" style="background:#0b7a3e">Seleção</span>';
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
const NAV = [['home', 'Início'], ['squad', 'Elenco'], ['tactics', 'Tática'], ['table', 'Tabelas'], ['cups', 'Copas'], ['fixtures', 'Jogos'], ['market', 'Mercado'], ['inbox', 'Mensagens'], ['paper', 'Jornal'], ['career', 'Carreira'], ['club', 'Clube'], ['editor', 'Editor']];

export function shell() {
  const t = G.teams[G.my];
  const live = !!U.LM;
  $('#club').innerHTML = `${badge(G.my, 30)}<span>${esc(t.n)}</span>`;
  const cd = /** @type {any} */ (G.cal[G.d]);
  const rd = cd && cd.t === 'R' ? '<span>Pré-temporada<b>Estaduais</b></span>' : `<span>Rodada<b>${Math.min(G.lp + 1, ROUNDS)}/${ROUNDS}</b></span>`;
  $('#hinfo').innerHTML = `<span>Temporada<b>${G.season}</b></span>${rd}<span>Torcida<b>${Math.round(G.fans)}%</b></span><span>Caixa<b>${money(G.cash)}</b></span>`;
  const unread = G.inbox.filter((m) => !m.rd).length;
  const unreadP = G.papers.filter((x) => !x.rd).length;
  $('#nav').hidden = false;
  $('#nav').innerHTML = NAV.map(([k, l]) => `<button data-v="${k}" class="${U.view === k ? 'on' : ''}" ${live ? 'disabled' : ''}>${l}${k === 'inbox' && unread ? `<span class="dot">${unread}</span>` : ''}${k === 'paper' && unreadP ? `<span class="dot">${unreadP}</span>` : ''}</button>`).join('');
  $$('[data-v]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => go(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.v))));
}

/** @param {string} v */
export function go(v) {
  U.view = v;
  U.tSel = null;
  render();
  window.scrollTo(0, 0);
}

const VIEWS = { home: vHome, squad: vSquad, tactics: vTactics, table: vTable, cups: vCups, fixtures: vFixtures, market: vMarket, inbox: vInbox, paper: vPaper, career: vCareer, club: vClub, editor: vEditor, match: vMatch };

export function render() {
  if (!G) { renderStart(); return; }
  shell();
  (VIEWS[/** @type {keyof typeof VIEWS} */ (U.view)] || vHome)();
}
