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

/** @type {{ds:string, div:number, pick:number|null, real:any, realErr:string|null, custom:any, fict:any, name:string}} */
const S = { ds: 'real', div: 0, pick: null, real: null, realErr: null, custom: null, fict: null, name: '' };

/** Estrelas (0–5) pela reputação do clube. @param {number} rep */
const stars = (rep) => Math.max(0, Math.min(5, Math.round((rep - 45) / 9)));

/** Cartão de abertura: um jogo de exemplo entre os dois maiores clubes da base, com uma prancheta tática. @param {any} ds */
function introCard(ds) {
  const all = ds ? ds.divisions.flatMap((/** @type {any} */ d) => d.clubs) : [];
  const [a, b] = all.slice().sort((/** @type {any} */ x, /** @type {any} */ y) => y.rep - x.rep);
  const dots = [[50, 92], [18, 74], [39, 78], [61, 78], [82, 74], [50, 58], [30, 52], [70, 52], [20, 28], [50, 22], [80, 28]];
  const board = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" class="ic-board" aria-hidden="true">
   <g fill="none" stroke="#EEF1FF" stroke-opacity=".28" stroke-width=".6"><rect x="3" y="3" width="94" height="94" rx="2"/><line x1="3" y1="50" x2="97" y2="50"/><circle cx="50" cy="50" r="11"/><rect x="28" y="3" width="44" height="14"/><rect x="28" y="83" width="44" height="14"/></g>
   <path d="M30 52 Q40 38 50 22" fill="none" stroke="#F2B84B" stroke-width="1.1" stroke-dasharray="2.2 2" stroke-linecap="round"/>
   <path d="M70 52 L80 30" fill="none" stroke="#F2B84B" stroke-width="1.1" stroke-linecap="round"/>
   ${dots.map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k === 9 ? 3.4 : 2.8}" fill="${k === 9 ? '#F2B84B' : '#EEF1FF'}"/>`).join('')}</svg>`;
  if (!a || !b) return `<div class="intro-card">${board}</div>`;
  return `<div class="intro-card"><div class="ic-top"><span>${esc(ds.name || 'Brasileirão')} ${esc(String(ds.season || ''))}</span><span>Rodada 1</span></div>
   <div class="ic-vs"><div>${badgeT(a, 58)}<b>${esc(a.n)}</b></div><span class="ic-x">×</span><div>${badgeT(b, 58)}<b>${esc(b.n)}</b></div></div>
   ${board}<p class="ic-cap">4-3-3, saída pelo meio e infiltração do camisa 10.</p></div>`;
}

function dataset() {
  if (S.ds === 'real') return S.real;
  if (S.ds === 'custom') return S.custom;
  return (S.fict ??= fictionalDataset());
}

export function renderStart() {
  document.body.classList.add('pre');
  if (!S.real && !S.realErr) {
    loadBundled().then((d) => { S.real = d; }).catch((e) => { S.realErr = e.message; if (S.ds === 'real') S.ds = 'fict'; }).finally(() => { if (!G) renderStart(); });
  }
  const loc = loadLocal();
  const sv = valid(loc) ? loc : null;
  const ds = dataset();
  const old = !sv && hasOldSave() ? '<p class="intro-note">Há uma carreira de uma versão antiga do jogo neste navegador. Ela não é compatível com esta versão.</p>' : '';

  let clubs;
  if (!ds) clubs = `<p class="mut">${S.ds === 'real' ? 'Carregando a base de dados…' : 'Escolha um arquivo .json para ver os clubes.'}</p>`;
  else {
    const off = S.div === 0 ? 0 : ds.divisions[0].clubs.length;
    const list = ds.divisions[S.div].clubs;
    if (S.pick == null) S.pick = Math.min(6, list.length - 1);
    const order = list.map((/** @type {any} */ _, /** @type {number} */ i) => i).sort((/** @type {number} */ a, /** @type {number} */ b) => list[b].rep - list[a].rep);
    clubs = `<div class="seg">${ds.divisions.map((/** @type {any} */ dv, /** @type {number} */ k) => `<button data-dv="${k}" class="${S.div === k ? 'on' : ''}">${esc(dv.name)}</button>`).join('')}</div>
    <div class="clubs">${order.map((/** @type {number} */ i) => {
      const c = list[i];
      return `<button data-c="${off + i}" class="${off + i === S.pick ? 'on' : ''}">${badgeT(c, 34)}<span>${esc(c.n)}<small>${esc(c.c)}</small></span><span class="stars" aria-label="${stars(c.rep)} de 5 estrelas">${'★'.repeat(stars(c.rep))}<i>${'★'.repeat(5 - stars(c.rep))}</i></span></button>`;
    }).join('')}</div>`;
  }
  const opt = (/** @type {string} */ k, /** @type {string} */ l, /** @type {string} */ d) => `<button data-ds="${k}" class="src ${S.ds === k ? 'on' : ''}"><b>${l}</b><small>${d}</small></button>`;

  $('#view').innerHTML = `<section class="intro"><div class="intro-tx">
    <h1>Prancheta<b>.</b></h1>
    <p class="lede">Você é o técnico. Do estadual em janeiro à final da Libertadores: escale, negocie, aguente a torcida e segure o emprego temporada após temporada.</p>
    <div class="row">${sv ? `<button class="pri big-btn" id="cont">Continuar com o ${esc(sv.teams[sv.my].n)}</button><button class="ghost" id="tonew">Nova carreira</button>` : '<button class="pri big-btn" id="tonew">Começar uma carreira</button>'}</div>
    ${sv ? `<p class="intro-note">${esc(sv.mgr)}, temporada ${sv.season}, ${sv.lp ? `rodada ${sv.lp + 1}` : 'pré-temporada'}. Salvo neste navegador.</p>` : old}
   </div>${introCard(S.real || ds)}</section>

  <section class="setup" id="nova"><div class="page-h"><h2>Nova carreira</h2><span class="mut">Três passos até assinar o contrato.</span></div>
   <ol class="steps">
    <li><span class="n">1</span><div><h3>Seu nome de treinador</h3><input id="mgr" maxlength="30" placeholder="Como a imprensa vai te chamar" value="${esc(S.name)}" aria-label="Seu nome de treinador"></div></li>
    <li><span class="n">2</span><div><h3>Base de dados</h3>
     <div class="srcs">${S.realErr ? '' : opt('real', 'Brasileirão 2027', 'Elencos reais das Séries A e B')}${opt('fict', 'Liga fictícia', 'Clubes e jogadores inventados')}${opt('custom', 'Importar arquivo', 'Uma base .json sua')}</div>
     ${S.realErr ? `<p class="mut" style="margin:10px 0 0;font-size:14px">A base do Brasileirão não carregou (${esc(S.realErr)}). Use a liga fictícia ou importe um arquivo.</p>` : ''}
     ${S.ds === 'custom' ? '<div class="row" style="margin-top:10px"><input type="file" id="dsf" accept=".json,application/json" aria-label="Arquivo da base de dados"></div>' : ''}
     <p class="mut" style="margin:10px 0 0;font-size:13.5px" id="dsinfo">${ds && ds.source ? esc(ds.source) : ''} Escudos ilustrativos.</p></div></li>
    <li><span class="n">3</span><div><h3>Escolha o clube</h3><p class="mut" style="margin:-6px 0 10px;font-size:14px">Mais estrelas, elenco mais forte e diretoria mais exigente.</p>${clubs}</div></li>
   </ol>
   <div class="signbar" id="signbar"></div>
  </section>
  ${chalHTML(ds)}
  <details class="card import"><summary><b>Trazer um save</b> <span class="mut">de outro aparelho (arquivo exportado pela aba Clube)</span></summary>
   <div class="row" style="margin-top:10px"><input type="file" id="svf" accept=".json,application/json" aria-label="Arquivo de save"></div><div id="svx"></div></details>`;

  const sign = () => {
    const d = dataset();
    const all = d ? d.divisions.flatMap((/** @type {any} */ x) => x.clubs) : [];
    const c = S.pick != null ? all[S.pick] : null;
    $('#signbar').innerHTML = c ? `${badgeT(c, 40)}<div class="sb-tx"><b>${esc(c.n)}</b><span class="mut">${esc(c.c)} · ${'★'.repeat(stars(c.rep))}</span></div>${sv ? '<span class="mut sb-warn">Substitui a carreira salva.</span>' : ''}<button class="pri big-btn" id="go">Assinar contrato</button>`
      : `<span class="mut">Escolha uma base de dados para ver os clubes.</span><button class="pri" id="go" disabled>Assinar contrato</button>`;
    bindGo();
  };
  /** @type {HTMLInputElement} */ ($('#mgr')).oninput = (e) => { S.name = /** @type {HTMLInputElement} */ (e.target).value; };
  /** @type {HTMLElement} */ ($('#tonew')).onclick = () => { $('#nova').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => /** @type {HTMLInputElement} */ ($('#mgr')).focus({ preventScroll: true }), 350); };
  $$('[data-ds]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { S.ds = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.ds); S.pick = null; S.div = 0; renderStart(); }));
  $$('[data-dv]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { S.div = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.dv)); S.pick = S.div === 0 ? 6 : 20; renderStart(); }));
  $$('[data-c]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { S.pick = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.c)); $$('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); sign(); }));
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
  function bindGo() { /** @type {HTMLElement} */ ($('#go')).onclick = () => {
    const d = dataset();
    if (!d || S.pick == null) return;
    const name = S.name.trim() || 'Professor';
    $('#view').innerHTML = '<p class="mut">Montando o calendário e sorteando as copas…</p>';
    setTimeout(() => { newGame(name, /** @type {number} */ (S.pick), structuredClone(d)); U.view = 'home'; render(); }, 20);
  }; }
  sign();
  $$('[data-chal]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    const d = dataset();
    const ch = CHALLENGES.find((c) => c.id === /** @type {HTMLElement} */ (b).dataset.chal);
    const idx = d && ch ? clubIndex(d, ch.club) : -1;
    if (!d || !ch || idx < 0) return;
    const name = S.name.trim() || 'Professor';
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
  return `<section class="setup"><div class="page-h"><h2>Desafios</h2><span class="mut">Cenários prontos, com objetivo e prazo. Usam o nome de treinador do passo 1.</span></div>
  <div class="chals">${list.map((c) => `<div class="chal-card ${done.includes(c.id) ? 'done' : ''}">${badgeT(all.find((/** @type {any} */ x) => x.n === c.club), 40)}<div><b>${esc(c.t)}</b>${done.includes(c.id) ? ' <span class="tag" style="background:var(--win)">Cumprido</span>' : ''}<p>${esc(c.d)}</p><button data-chal="${c.id}">Aceitar desafio</button></div></div>`).join('')}</div></section>`;
}
