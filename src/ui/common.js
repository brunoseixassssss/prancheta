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
/** Ícones de traço simples (24×24). */
const I = (/** @type {string} */ d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: I('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  paper: I('<rect x="3" y="4" width="15" height="16" rx="1.5"/><path d="M18 8h3v10a2 2 0 0 1-2 2"/><path d="M6.5 8h8M6.5 12h8M6.5 16h5"/>'),
  inbox: I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/>'),
  squad: I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.4.2 4 1.9 4.5 5"/>'),
  tactics: I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v2.5h6V3"/><circle cx="9" cy="11" r="1.3"/><path d="M14 9.5l2.5 2.5M16.5 9.5 14 12"/><path d="M9 15.5c1.5 1.5 4 1.8 6 .5" stroke-dasharray="2 2"/>'),
  table: I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>'),
  cups: I('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11"/><path d="M12 14v3M8.5 20h7l-.8-3h-5.4z"/>'),
  fixtures: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="2"/>'),
  market: I('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
  career: I('<path d="m12 3 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9-4.3-4.1 5.9-.8z"/>'),
  club: I('<path d="M12 3 20 6v6c0 5-3.6 8-8 9-4.4-1-8-4-8-9V6z"/><path d="M8.5 12h7"/>'),
  editor: I('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  more: I('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
};
/** Grupos da navegação. O 4º item de cada entrada marca o que aparece na barra do celular. */
const NAV = /** @type {[string, [string, string, number?][]][]} */ ([
  ['Jogo', [['home', 'Início', 1], ['paper', 'Jornal'], ['inbox', 'Mensagens', 1]]],
  ['Time', [['squad', 'Elenco', 1], ['tactics', 'Tática', 1]]],
  ['Competições', [['table', 'Tabelas'], ['cups', 'Copas'], ['fixtures', 'Jogos']]],
  ['Gestão', [['market', 'Mercado'], ['club', 'Clube'], ['career', 'Carreira'], ['editor', 'Editor']]],
]);

export function shell() {
  document.body.classList.remove('pre');
  const t = G.teams[G.my];
  const live = !!U.LM;
  const cd = /** @type {any} */ (G.cal[G.d]);
  const phase = !cd ? 'Fim de temporada' : cd.t === 'R' ? 'Estaduais' : `Rodada ${Math.min(G.lp + 1, ROUNDS)} de ${ROUNDS}`;
  $('#club').innerHTML = `${badge(G.my, 34)}<span class="cn"><b>${esc(t.n)}</b><small>${esc(G.mgr)}, ${G.season}</small></span>`;
  $('#hinfo').innerHTML = `<span class="hide-m">Calendário<b>${phase.replace(' de ', '/')}</b></span><span class="hide-m">Torcida<b>${Math.round(G.fans)}%</b></span><span>Caixa<b>${money(G.cash)}</b></span><span class="hide-m">Diretoria<b>${G.conf}%</b></span>`;
  const badgeOf = (/** @type {string} */ k) => {
    const n = k === 'inbox' ? G.inbox.filter((m) => !m.rd).length : k === 'paper' ? G.papers.filter((x) => !x.rd).length : 0;
    return n ? `<span class="dot">${n > 99 ? '99+' : n}</span>` : '';
  };
  const nav = $('#nav');
  const open = nav.classList.contains('open');
  nav.innerHTML = NAV.map(([g, items]) => `<div class="grp"><div class="grp-t">${g}</div>${items.map(([k, l, m]) => `<button data-v="${k}" class="${U.view === k ? 'on' : ''} ${m ? 'main' : ''}" ${live ? 'disabled' : ''} ${U.view === k ? 'aria-current="page"' : ''}>${ICON[/** @type {keyof typeof ICON} */ (k)]}<span>${l}</span>${badgeOf(k)}</button>`).join('')}</div>`).join('')
    + `<button class="more" id="navmore" aria-expanded="${open}" ${live ? 'disabled' : ''}>${ICON.more}<span>${open ? 'Fechar' : 'Mais'}</span></button>`;
  $$('[data-v]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { nav.classList.remove('open'); go(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.v)); }));
  /** @type {HTMLElement} */ ($('#navmore')).onclick = () => { nav.classList.toggle('open'); shell(); };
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
