// Tela inicial: continuar carreira ou começar uma nova escolhendo a base de dados e o clube.
import { G, setG } from '../core/state.js';
import { $, $$, esc } from '../core/util.js';
import { loadLocal, valid, parseSave, save, hasOldSave } from '../core/save.js';
import { fictionalDataset, loadBundled, prepareDataset } from '../core/datasets.js';
import { newGame } from '../core/career.js';
import { CHALLENGES } from '../core/constants.js';
import { doneChallenges } from '../core/awards.js';
import { U, badgeT, render } from './common.js';
import { showFired } from './season.js';

/** @type {{ds:string, div:number, pick:number|null, real:any, realErr:string|null, custom:any, fict:any}} */
const S = { ds: 'real', div: 0, pick: null, real: null, realErr: null, custom: null, fict: null };

function heroSVG() {
  const players = [[95, 220, '8'], [175, 140, '10'], [262, 92, '11'], [140, 90, '5'], [230, 210, '7'], [120, 150, '6']];
  const marks = [[300, 60], [310, 200], [250, 160]];
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><pattern id="st" width="400" height="50" patternUnits="userSpaceOnUse"><rect width="400" height="25" fill="#17703f"/><rect y="25" width="400" height="25" fill="#14683a"/></pattern></defs>
<rect width="400" height="300" fill="url(#st)"/><g fill="none" stroke="#e8f5ec" stroke-opacity=".7" stroke-width="2"><rect x="20" y="15" width="360" height="270"/><line x1="200" y1="15" x2="200" y2="285"/><circle cx="200" cy="150" r="38"/><rect x="20" y="85" width="55" height="130"/><rect x="325" y="85" width="55" height="130"/></g>
<g stroke="#ff5a36" stroke-width="3" fill="none" stroke-linecap="round"><path d="M95 220 Q150 200 175 140" stroke-dasharray="7 6"/><path d="M175 140 L262 92"/><path d="M262 92 Q300 120 335 150"/></g>
<path d="M330 142 l12 8 -12 8z" fill="#ff5a36"/>
<g font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" fill="#fff" text-anchor="middle">${players.map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="13" fill="#0d4a2d" stroke="#fff" stroke-width="2"/><text x="${x}" y="${+y + 5}">${n}</text>`).join('')}</g>
<g stroke="#fff" stroke-width="3" stroke-linecap="round">${marks.map(([x, y]) => `<line x1="${x - 8}" y1="${y - 8}" x2="${x + 8}" y2="${y + 8}"/><line x1="${x + 8}" y1="${y - 8}" x2="${x - 8}" y2="${y + 8}"/>`).join('')}</g></svg>`;
}

function dataset() {
  if (S.ds === 'real') return S.real;
  if (S.ds === 'custom') return S.custom;
  return (S.fict ??= fictionalDataset());
}

export function renderStart() {
  $('#nav').hidden = true;
  $('#club').innerHTML = '';
  $('#hinfo').innerHTML = '';
  if (!S.real && !S.realErr) {
    loadBundled().then((d) => { S.real = d; }).catch((e) => { S.realErr = e.message; if (S.ds === 'real') S.ds = 'fict'; }).finally(() => { if (!G) renderStart(); });
  }
  const loc = loadLocal();
  const sv = valid(loc) ? loc : null;
  const ds = dataset();
  const prev = sv
    ? `<div class="card" style="margin-top:16px"><h3>Continuar carreira</h3><p class="mut">${esc(sv.mgr)} · ${esc(sv.teams[sv.my].n)} · temporada ${sv.season}, rodada ${sv.lp + 1}</p><button class="pri" id="cont">Continuar</button></div>`
    : hasOldSave() ? '<div class="card" style="margin-top:16px"><p style="margin:0">A carreira salva é de uma versão anterior do jogo, que não tinha atributos, Série B nem copas, e não é compatível com esta. Comece uma carreira nova abaixo.</p></div>' : '';

  let clubs;
  if (!ds) clubs = `<p class="mut">${S.ds === 'real' ? 'Carregando a base de dados…' : 'Escolha um arquivo .json para ver os clubes.'}</p>`;
  else {
    const off = S.div === 0 ? 0 : ds.divisions[0].clubs.length;
    const list = ds.divisions[S.div].clubs;
    if (S.pick == null) S.pick = Math.min(6, list.length - 1);
    const order = list.map((/** @type {any} */ _, /** @type {number} */ i) => i).sort((/** @type {number} */ a, /** @type {number} */ b) => list[b].rep - list[a].rep);
    clubs = `<div class="seg" style="margin-top:12px">${ds.divisions.map((/** @type {any} */ dv, /** @type {number} */ k) => `<button data-dv="${k}" class="${S.div === k ? 'on' : ''}">${esc(dv.name)}</button>`).join('')}</div>
    <div class="clubs">${order.map((/** @type {number} */ i) => {
      const c = list[i];
      const st = Math.max(0, Math.min(5, Math.round((c.rep - 45) / 9)));
      return `<button data-c="${off + i}" class="${off + i === S.pick ? 'on' : ''}">${badgeT(c, 34)}<span>${esc(c.n)}<small>${esc(c.c)} · <span class="stars">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</span></small></span></button>`;
    }).join('')}</div>`;
  }
  const opt = (/** @type {string} */ k, /** @type {string} */ l) => `<button data-ds="${k}" class="${S.ds === k ? 'on' : ''}">${l}</button>`;

  $('#view').innerHTML = `<section class="hero"><div class="tx"><h1>Prancheta</h1><p style="font-size:19px;margin:0">Modo carreira de treinador. Séries A e B, Copa do Brasil, Libertadores e Sul-Americana. Monte o time, negocie no mercado e segure o emprego temporada após temporada.</p></div>${heroSVG()}</section>
  ${prev}
  <div class="card" style="margin-top:16px"><h3>Nova carreira</h3>
   <div class="row"><label for="mgr" class="mut">Seu nome de treinador</label><input id="mgr" maxlength="30" placeholder="Seu nome" style="flex:1 1 220px"></div>
   <p class="mut" style="margin:14px 0 6px">Base de dados</p>
   <div class="seg">${S.realErr ? '' : opt('real', 'Brasileirão 2027')}${opt('fict', 'Liga fictícia')}${opt('custom', 'Importar arquivo')}</div>
   ${S.realErr ? `<p class="mut" style="margin:10px 0 0;font-size:14px">A base do Brasileirão não carregou (${esc(S.realErr)}). Use a liga fictícia ou importe um arquivo.</p>` : ''}
   ${S.ds === 'custom' ? '<div class="row" style="margin-top:10px"><input type="file" id="dsf" accept=".json,application/json" aria-label="Arquivo da base de dados"></div>' : ''}
   <p class="mut" style="margin:10px 0 0;font-size:14px" id="dsinfo">${ds && ds.source ? esc(ds.source) : ''} Mais estrelas = elenco mais forte e cobrança maior da diretoria. Escudos ilustrativos.</p>
   ${clubs}
   <div class="row" style="margin-top:16px"><button class="pri" id="go" ${ds ? '' : 'disabled'}>Assinar contrato</button>${sv ? '<span class="mut">Começar uma nova carreira substitui o save atual.</span>' : ''}</div></div>
  ${chalHTML(ds)}
  <div class="card" style="margin-top:16px"><h3>Trazer um save</h3><p class="mut" style="margin-top:0">Arquivo exportado pela aba Clube.</p>
   <div class="row"><input type="file" id="svf" accept=".json,application/json" aria-label="Arquivo de save"></div><div id="svx"></div></div>`;

  $$('[data-ds]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { S.ds = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.ds); S.pick = null; S.div = 0; renderStart(); }));
  $$('[data-dv]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { S.div = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.dv)); S.pick = S.div === 0 ? 6 : 20; renderStart(); }));
  $$('[data-c]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { S.pick = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.c)); $$('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); }));
  const dsf = /** @type {HTMLInputElement|null} */ ($('#dsf'));
  if (dsf) dsf.onchange = async () => {
    const f = dsf.files && dsf.files[0];
    if (!f) return;
    try {
      const res = prepareDataset(JSON.parse(await f.text()));
      if (res.err) { $('#dsinfo').textContent = 'Arquivo inválido: ' + res.err; return; }
      S.custom = res.ds; S.pick = null; S.div = 0; renderStart();
    } catch { $('#dsinfo').textContent = 'Não foi possível ler o arquivo como JSON.'; }
  };
  /** @type {HTMLElement} */ ($('#go')).onclick = () => {
    const d = dataset();
    if (!d || S.pick == null) return;
    const name = /** @type {HTMLInputElement} */ ($('#mgr')).value.trim() || 'Professor';
    $('#view').innerHTML = '<p class="mut">Montando o calendário e sorteando as copas…</p>';
    setTimeout(() => { newGame(name, /** @type {number} */ (S.pick), structuredClone(d)); U.view = 'home'; render(); }, 20);
  };
  $$('[data-chal]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    const d = dataset();
    const ch = CHALLENGES.find((c) => c.id === /** @type {HTMLElement} */ (b).dataset.chal);
    const idx = d && ch ? clubIndex(d, ch.club) : -1;
    if (!d || !ch || idx < 0) return;
    const name = /** @type {HTMLInputElement} */ ($('#mgr')).value.trim() || 'Professor';
    $('#view').innerHTML = '<p class="mut">Preparando o desafio…</p>';
    setTimeout(() => { newGame(name, idx, structuredClone(d), ch.id); U.view = 'home'; render(); }, 20);
  }));
  const loadSave = (/** @type {any} */ o) => { setG(o); save(); U.view = 'home'; render(); if (G.fired) showFired(); };
  if (sv) /** @type {HTMLElement} */ ($('#cont')).onclick = () => loadSave(sv);
  const svf = /** @type {HTMLInputElement} */ ($('#svf'));
  svf.onchange = async () => {
    const f = svf.files && svf.files[0];
    if (!f) return;
    try { loadSave(parseSave(await f.text())); } catch (e) { $('#svx').innerHTML = `<p>${/** @type {Error} */ (e).message === 'versão antiga' ? 'Esse save é de uma versão anterior do jogo e não é compatível.' : 'Esse arquivo não é um save válido.'}</p>`; }
  };
}

/** Índice do clube na lista combinada (Série A e depois Série B). @param {any} ds @param {string} name */
function clubIndex(ds, name) {
  let off = 0;
  for (const dv of ds.divisions) {
    const i = dv.clubs.findIndex((/** @type {any} */ c) => c.n === name);
    if (i >= 0) return off + i;
    off += dv.clubs.length;
  }
  return -1;
}

/** Cartões dos desafios (só com a base que tem os clubes). @param {any} ds */
function chalHTML(ds) {
  if (!ds) return '';
  const list = CHALLENGES.filter((c) => clubIndex(ds, c.club) >= 0);
  if (!list.length) return '';
  const done = doneChallenges();
  const all = ds.divisions.flatMap((/** @type {any} */ d) => d.clubs);
  return `<div class="card" style="margin-top:16px"><h3>Desafios</h3><p class="mut" style="margin-top:0">Cenários prontos com objetivo e prazo. Use o nome de treinador acima.</p>
  <div class="chals">${list.map((c) => `<div class="chal-card ${done.includes(c.id) ? 'done' : ''}">${badgeT(all.find((/** @type {any} */ x) => x.n === c.club), 40)}<div><b>${esc(c.t)}</b>${done.includes(c.id) ? ' <span class="tag" style="background:var(--win)">Cumprido</span>' : ''}<p>${esc(c.d)}</p><button data-chal="${c.id}">Aceitar desafio</button></div></div>`).join('')}</div></div>`;
}
