// Estado da interface, componentes pequenos, modal e navegação.
import { G } from '../core/state.js';
import { ROUNDS } from '../core/constants.js';
import { $, $$, esc, money } from '../core/util.js';
import { renderStart } from './start.js';
import { vHome, vSquad, vTactics, vTable, vFixtures, vMarket, vInbox, vClub } from './views.js';
import { vMatch } from './match.js';

/** Estado só da tela (não vai para o save). */
export const U = {
  view: 'home',
  tSel: null,          // seleção na tela de tática
  fxRound: null,       // rodada aberta em Jogos
  mkt: { pos: '', min: '', max: '', q: '', free: false },
  LM: null,            // partida ao vivo
  timer: null,
  spd: 1,
  mSel: null,          // titular selecionado para substituição
};

/* ---------- componentes ---------- */
export function badgeT(t, sz = 36) {
  if (!t) return '';
  return `<svg class="bdg" width="${sz}" height="${Math.round(sz * 1.15)}" viewBox="0 0 40 46" aria-hidden="true"><path d="M20 1 L38 7 V22 C38 34 29 41 20 45 C11 41 2 34 2 22 V7 Z" fill="${esc(t.c1)}" stroke="${esc(t.c2)}" stroke-width="2.5"/><path d="M3 25 H37 V29 H3Z" fill="${esc(t.c2)}" opacity=".85"/><text x="20" y="19" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="11" fill="${esc(t.c2)}">${esc(t.s)}</text></svg>`;
}
export const badge = (tid, sz) => badgeT(G.teams[tid], sz);

export const formH = (f) => `<span class="form">${f.slice(-5).map((x) => `<i class="f${x}">${x === 'W' ? 'V' : x === 'E' ? 'E' : 'D'}</i>`).join('')}</span>`;
const ovrCol = (o) => (o >= 80 ? '#0b7a3e' : o >= 72 ? '#2f9e44' : o >= 65 ? '#8a9a12' : o >= 58 ? '#c27c0e' : '#b3412c');
export const ovrB = (o) => `<span class="ovr" style="background:${ovrCol(o)}">${o}</span>`;
export const posB = (p) => `<span class="pos p-${esc(p)}">${esc(p)}</span>`;
export const fitB = (f) => `<div class="bar" title="Condição ${Math.round(f)}%"><i style="width:${Math.round(f)}%;background:${f > 75 ? 'var(--win)' : f > 55 ? 'var(--yel)' : 'var(--loss)'}"></i></div>`;
export const moodTxt = (m) => (m >= 75 ? 'Ótima' : m >= 60 ? 'Boa' : m >= 45 ? 'Normal' : m >= 30 ? 'Baixa' : 'Péssima');
export function stat(p) {
  if (p.inj) return `<span class="tag">Lesão ${p.inj}r</span>`;
  if (p.sus) return '<span class="tag" style="background:#b8860b">Suspenso</span>';
  if (p.lst) return '<span class="tag" style="background:#1f6fb2">À venda</span>';
  return '';
}

/* ---------- modal ---------- */
let locked = false; // modais que exigem uma escolha (demissão, fim de temporada)
export function modal(h, opts = {}) {
  locked = !!opts.locked;
  $('#mbox').innerHTML = h;
  $('#modal').hidden = false;
  const f = $('#mbox button,#mbox input');
  if (f) f.focus();
}
export function closeModal() {
  locked = false;
  $('#modal').hidden = true;
  $('#mbox').innerHTML = '';
}
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !locked) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden && !locked) closeModal(); });

/* ---------- casca e navegação ---------- */
const NAV = [['home', 'Início'], ['squad', 'Elenco'], ['tactics', 'Tática'], ['table', 'Tabela'], ['fixtures', 'Jogos'], ['market', 'Mercado'], ['inbox', 'Mensagens'], ['club', 'Clube']];

export function shell() {
  const t = G.teams[G.my];
  const live = !!U.LM;
  $('#club').innerHTML = `${badge(G.my, 30)}<span>${esc(t.n)}</span>`;
  $('#hinfo').innerHTML = `<span>Temporada<b>${G.season}</b></span><span>Rodada<b>${Math.min(G.r + 1, ROUNDS)}/${ROUNDS}</b></span><span>Caixa<b>${money(G.cash)}</b></span>`;
  const unread = G.inbox.filter((m) => !m.rd).length;
  $('#nav').hidden = false;
  $('#nav').innerHTML = NAV.map(([k, l]) => `<button data-v="${k}" class="${U.view === k ? 'on' : ''}" ${live ? 'disabled' : ''}>${l}${k === 'inbox' && unread ? `<span class="dot">${unread}</span>` : ''}</button>`).join('');
  $$('[data-v]').forEach((b) => (b.onclick = () => go(b.dataset.v)));
}

export function go(v) {
  U.view = v;
  U.tSel = null;
  render();
  window.scrollTo(0, 0);
}

const VIEWS = { home: vHome, squad: vSquad, tactics: vTactics, table: vTable, fixtures: vFixtures, market: vMarket, inbox: vInbox, club: vClub, match: vMatch };

export function render() {
  if (!G) { renderStart(); return; }
  shell();
  (VIEWS[U.view] || vHome)();
}
