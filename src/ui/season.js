// Fim de temporada e demissão.
import { G, setG, table, posOf } from '../core/state.js';
import { COMP } from '../core/constants.js';
import { $, $$, esc, money } from '../core/util.js';
import { closeSeason, newSeason, jobOffers, takeJob } from '../core/career.js';
import { save, clearSave } from '../core/save.js';
import { U, badge, modal, closeModal, render } from './common.js';

export function showSeasonEnd() {
  const s = closeSeason();
  const ch = s.champs;
  const cups = /** @type {('cdb'|'lib'|'sul')[]} */ (['cdb', 'lib', 'sul']).filter((k) => ch[k] >= 0)
    .map((k) => `<div>${COMP[k]}<b style="font-size:17px">${esc(G.teams[ch[k]].n)}</b></div>`).join('');
  modal(`<h2>Temporada ${G.season} encerrada</h2>
  <div class="row" style="margin:10px 0">${badge(ch.A, 48)}<div><b class="num" style="font-size:26px">${esc(G.teams[ch.A].n)}</b><div class="mut">Campeão da Série A</div></div></div>
  <div class="kv"><div>Série B<b style="font-size:17px">${esc(G.teams[ch.B].n)}</b></div>${cups}</div>
  <div class="kv"><div>Sua posição<b>${s.pos}º (${COMP[/** @type {'A'|'B'} */ (s.div)]})</b></div><div>Premiação<b>${money(s.prize)}</b></div><div>Artilheiro<b style="font-size:17px">${esc(s.top)}</b></div></div>
  ${s.awards ? `<div class="aws">${[['Craque', s.awards.craque], ['Revelação', s.awards.rev], ['Artilheiro', s.awards.art]].filter(([, x]) => x).map(([l, x]) => `<div class="aw"><span class="mut">${l}</span><b>${esc(x.n)}</b><small>${esc(x.t)} · nota ${x.r}</small></div>`).join('')}</div>` : ''}
  <p>${esc(s.verdict)}</p>
  <p class="mut" style="font-size:14px">Sobem para a Série A: ${s.up.map((/** @type {number} */ i) => esc(G.teams[i].n)).join(', ')}. Caem: ${s.down.map((/** @type {number} */ i) => esc(G.teams[i].n)).join(', ')}.</p>
  <div class="row"><button class="pri" id="nxs">${s.fired ? 'Ver propostas de outros clubes' : 'Começar a próxima temporada'}</button></div>`, { locked: true });
  /** @type {HTMLElement} */ ($('#nxs')).onclick = () => {
    closeModal();
    const fired = s.fired;
    $('#view').innerHTML = '<p class="mut">Preparando a nova temporada…</p>';
    setTimeout(() => {
      newSeason();
      if (fired) { G.fired = 1; save(); render(); showFired(); }
      else { U.view = 'home'; render(); }
    }, 20);
  };
}

export function showFired() {
  const opts = jobOffers();
  const reason = G.fireReason || `Sua passagem pelo ${G.teams[G.my].n} terminou.`;
  modal(`<h2>Demitido</h2><p>${esc(reason)} Mas o mercado de treinadores não para: estes clubes querem conversar.</p>
   <div class="clubs">${opts.map((i) => {
     const tb = table(G.teams[i].div);
     return `<button data-job="${i}">${badge(i, 34)}<span>${esc(G.teams[i].n)}<small>${COMP[/** @type {'A'|'B'} */ (G.teams[i].div)]} · ${posOf(tb, i)}º na tabela</small></span></button>`;
   }).join('')}</div>
   <div class="row" style="margin-top:14px"><button id="newc">Começar uma carreira nova</button></div>`, { locked: true });
  $$('[data-job]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { takeJob(+(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.job))); closeModal(); U.view = 'home'; render(); }));
  /** @type {HTMLElement} */ ($('#newc')).onclick = () => { clearSave(); setG(null); closeModal(); render(); };
}
