// Tela inicial: continuar carreira ou começar uma nova escolhendo a base de dados e o clube.
import { G, setG } from '../core/state.js';
import { $, $$, esc } from '../core/util.js';
import { loadLocal, valid, parseSave, save } from '../core/save.js';
import { fictionalDataset, loadBundled, validateDataset } from '../core/datasets.js';
import { newGame } from '../core/career.js';
import { U, badgeT, render } from './common.js';
import { showFired } from './season.js';

const S = { ds: 'real', pick: null, real: null, realErr: null, custom: null, fict: null };

function heroSVG() {
  const players = [[95, 220, '8'], [175, 140, '10'], [262, 92, '11'], [140, 90, '5'], [230, 210, '7'], [120, 150, '6']];
  const marks = [[300, 60], [310, 200], [250, 160]];
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><pattern id="st" width="400" height="50" patternUnits="userSpaceOnUse"><rect width="400" height="25" fill="#17703f"/><rect y="25" width="400" height="25" fill="#14683a"/></pattern></defs>
<rect width="400" height="300" fill="url(#st)"/><g fill="none" stroke="#e8f5ec" stroke-opacity=".7" stroke-width="2"><rect x="20" y="15" width="360" height="270"/><line x1="200" y1="15" x2="200" y2="285"/><circle cx="200" cy="150" r="38"/><rect x="20" y="85" width="55" height="130"/><rect x="325" y="85" width="55" height="130"/></g>
<g stroke="#ff5a36" stroke-width="3" fill="none" stroke-linecap="round"><path d="M95 220 Q150 200 175 140" stroke-dasharray="7 6"/><path d="M175 140 L262 92"/><path d="M262 92 Q300 120 335 150"/></g>
<path d="M330 142 l12 8 -12 8z" fill="#ff5a36"/>
<g font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" fill="#fff" text-anchor="middle">${players.map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="13" fill="#0d4a2d" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y + 5}">${n}</text>`).join('')}</g>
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
  const sv = valid(loadLocal()) ? loadLocal() : null;
  const ds = dataset();
  const prev = sv ? `<div class="card" style="margin-top:16px"><h3>Continuar carreira</h3><p class="mut">${esc(sv.mgr)} · ${esc(sv.teams[sv.my].n)} · temporada ${sv.season}, rodada ${sv.r + 1}</p><button class="pri" id="cont">Continuar</button></div>` : '';

  let clubs;
  if (!ds) clubs = `<p class="mut">${S.ds === 'real' ? 'Carregando a base de dados…' : 'Escolha um arquivo .json para ver os clubes.'}</p>`;
  else {
    if (S.pick == null || !ds.clubs[S.pick]) S.pick = Math.min(6, ds.clubs.length - 1);
    const order = ds.clubs.map((_, i) => i).sort((a, b) => ds.clubs[b].rep - ds.clubs[a].rep);
    clubs = `<div class="clubs">${order.map((i) => {
      const c = ds.clubs[i];
      const st = Math.max(0, Math.min(5, Math.round((c.rep - 45) / 9)));
      return `<button data-c="${i}" class="${i === S.pick ? 'on' : ''}">${badgeT(c, 34)}<span>${esc(c.n)}<small>${esc(c.c)} · <span class="stars">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</span></small></span></button>`;
    }).join('')}</div>`;
  }
  const opt = (k, l) => `<button data-ds="${k}" class="${S.ds === k ? 'on' : ''}">${l}</button>`;

  $('#view').innerHTML = `<section class="hero"><div class="tx"><h1>Prancheta</h1><p style="font-size:19px;margin:0">Modo carreira de treinador. Escolha um clube, monte o time, negocie no mercado e segure o emprego temporada após temporada.</p></div>${heroSVG()}</section>
  ${prev}
  <div class="card" style="margin-top:16px"><h3>Nova carreira</h3>
   <div class="row"><label for="mgr" class="mut">Seu nome de treinador</label><input id="mgr" maxlength="30" placeholder="Seu nome" style="flex:1 1 220px"></div>
   <p class="mut" style="margin:14px 0 6px">Base de dados</p>
   <div class="seg">${S.realErr ? '' : opt('real', 'Série A 2027')}${opt('fict', 'Liga fictícia')}${opt('custom', 'Importar arquivo')}</div>
   ${S.ds === 'custom' ? '<div class="row" style="margin-top:10px"><input type="file" id="dsf" accept=".json,application/json" aria-label="Arquivo da base de dados"></div>' : ''}
   ${S.realErr ? `<p class="mut" style="margin:10px 0 0;font-size:14px">A base da Série A não carregou (${esc(S.realErr)}). Use a liga fictícia ou importe um arquivo.</p>` : ''}
   <p class="mut" style="margin:10px 0 0;font-size:14px" id="dsinfo">${ds && ds.source ? esc(ds.source) : ''} Mais estrelas = elenco mais forte e cobrança maior da diretoria. Escudos ilustrativos.</p>
   ${clubs}
   <div class="row" style="margin-top:16px"><button class="pri" id="go" ${ds ? '' : 'disabled'}>Assinar contrato</button>${sv ? '<span class="mut">Começar uma nova carreira substitui o save atual.</span>' : ''}</div></div>
  <div class="card" style="margin-top:16px"><h3>Trazer um save</h3><p class="mut" style="margin-top:0">Arquivo exportado pela aba Clube, ou o código copiado da versão antiga.</p>
   <div class="row"><input type="file" id="svf" accept=".json,application/json" aria-label="Arquivo de save"><button id="svp">Colar código</button></div><div id="svx"></div></div>`;

  $$('[data-ds]').forEach((b) => (b.onclick = () => { S.ds = b.dataset.ds; S.pick = null; renderStart(); }));
  $$('[data-c]').forEach((b) => (b.onclick = () => { S.pick = +b.dataset.c; $$('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); }));
  if ($('#dsf')) $('#dsf').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      const err = validateDataset(d);
      if (err) { $('#dsinfo').textContent = 'Arquivo inválido: ' + err; return; }
      S.custom = d; S.pick = null; renderStart();
    } catch { $('#dsinfo').textContent = 'Não foi possível ler o arquivo como JSON.'; }
  };
  $('#go').onclick = () => {
    const d = dataset();
    if (!d) return;
    newGame($('#mgr').value.trim() || 'Professor', S.pick, d);
    U.view = 'home';
    render();
  };
  const loadSave = (o) => { setG(o); save(); U.view = 'home'; render(); if (G.fired) showFired(); };
  if (sv) $('#cont').onclick = () => loadSave(sv);
  $('#svf').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { loadSave(parseSave(await f.text())); } catch { $('#svx').innerHTML = '<p>Esse arquivo não é um save válido.</p>'; }
  };
  $('#svp').onclick = () => {
    $('#svx').innerHTML = '<textarea id="sva" rows="4" style="width:100%;margin-top:8px;padding:8px" placeholder="Cole aqui o código do save"></textarea><button class="pri" id="svok">Carregar</button>';
    $('#svok').onclick = () => { try { loadSave(parseSave($('#sva').value)); } catch { $('#svx').insertAdjacentHTML('beforeend', '<p>Código inválido.</p>'); } };
  };
}
