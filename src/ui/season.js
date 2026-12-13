// Fim de temporada e demissão.
import { G, setG, table, posOf } from '../core/state.js';
import { $, $$, esc, money } from '../core/util.js';
import { closeSeason, newSeason, jobOffers, takeJob } from '../core/career.js';
import { save, clearSave } from '../core/save.js';
import { U, badge, modal, closeModal, render } from './common.js';

export function showSeasonEnd() {
  const s = closeSeason();
  modal(`<h2>Temporada ${G.season} encerrada</h2><div class="row" style="margin:10px 0">${badge(s.champ, 48)}<div><b class="num" style="font-size:26px">${esc(G.teams[s.champ].n)}</b><div class="mut">Campeão</div></div></div>
  <div class="kv"><div>Sua posição<b>${s.pos}º</b></div><div>Premiação<b>${money(s.prize)}</b></div><div>Artilheiro<b style="font-size:17px">${esc(s.top)}</b></div></div><p>${esc(s.verdict)}</p>
  <div class="row"><button class="pri" id="nxs">${s.fired ? 'Ver propostas de outros clubes' : 'Começar a próxima temporada'}</button></div>`, { locked: true });
  $('#nxs').onclick = () => {
    closeModal();
    const fired = s.fired;
    newSeason();
    if (fired) { G.fired = 1; save(); showFired(); }
    else { U.view = 'home'; render(); }
  };
}

export function showFired() {
  const opts = jobOffers();
  const tb = table();
  const reason = G.fireReason || `Sua passagem pelo ${G.teams[G.my].n} terminou.`;
  modal(`<h2>Demitido</h2><p>${esc(reason)} Mas o mercado de treinadores não para: estes clubes querem conversar.</p>
   <div class="clubs">${opts.map((i) => `<button data-job="${i}">${badge(i, 34)}<span>${esc(G.teams[i].n)}<small>${esc(G.teams[i].c)} · ${posOf(tb, i)}º na tabela</small></span></button>`).join('')}</div>
   <div class="row" style="margin-top:14px"><button id="newc">Começar uma carreira nova</button></div>`, { locked: true });
  $$('[data-job]').forEach((b) => (b.onclick = () => { takeJob(+b.dataset.job); closeModal(); U.view = 'home'; render(); }));
  $('#newc').onclick = () => { clearSave(); setG(null); closeModal(); render(); };
}
