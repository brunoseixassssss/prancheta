// Copas: chaves da Copa do Brasil e grupos/mata-mata da Libertadores e da Sul-Americana.
import { G } from '../core/state.js';
import { CDB_STAGES, CONT_STAGES, COMP } from '../core/constants.js';
import { $, esc } from '../core/util.js';
import { groupTable, groupName } from '../core/competitions.js';
import { U, badge, tname, render } from './common.js';

/** Resultado de um jogo já disputado entre dois clubes numa data da copa. @param {string} comp @param {number} st @param {number} leg @param {number} h @param {number} a */
function score(comp, st, leg, h, a) {
  const dc = comp === 'cdb' ? 'cdb' : 'cont';
  const d = /** @type {any} */ (G.cal.find((/** @type {any} */ c) => c.comp === dc && c.st === st && c.leg === leg));
  const f = d && d.fx.find((/** @type {any} */ x) => x.comp === comp && x.h === h && x.a === a);
  return f && f.done ? `${f.hg}–${f.ag}` : '–';
}

/** @param {string} comp @param {number} st @param {any} t */
function tieRow(comp, st, t) {
  const single = comp !== 'cdb' && st === 3;
  const me = t.a === G.my || t.b === G.my;
  /** @param {number} x */
  const nm = (x) => `${badge(x, 18)} <span style="${t.w === x ? 'font-weight:700' : t.w != null ? 'opacity:.6' : ''}">${tname(x)}</span>`;
  const legs = single ? score(comp, 3, 0, t.b, t.a) : `${score(comp, st, 1, t.a, t.b)} · ${score(comp, st, 2, t.b, t.a)}`;
  const agg = t.agg ? ` <span class="mut">(${t.agg[0]}–${t.agg[1]}${t.pen ? `, pên. ${t.pen[0]}–${t.pen[1]}` : ''})</span>` : '';
  return `<tr class="${me ? 'me' : ''}"><td style="white-space:normal">${nm(t.a)}</td><td class="num" style="text-align:center">${legs}${agg}</td><td style="white-space:normal">${nm(t.b)}</td></tr>`;
}

export function vCups() {
  const k = U.cup;
  const cup = G.cups[k];
  const stNames = k === 'cdb' ? CDB_STAGES : CONT_STAGES;
  const champ = cup.champ >= 0 ? `<div class="card" style="margin-bottom:14px"><div class="row">${badge(cup.champ, 44)}<div><b class="num" style="font-size:24px">${tname(cup.champ)}</b><div class="mut">Campeão da ${esc(cup.name)} ${G.season}</div></div></div></div>` : '';
  const stages = cup.stages.map((s, i) => `<div class="card"><h3>${stNames[i]}</h3><table class="tbl">${s.ties.map((/** @type {any} */ t) => tieRow(k, i, t)).join('')}</table><p class="mut" style="font-size:13px;margin:6px 0 0">${k !== 'cdb' && i === 3 ? 'Jogo único em campo neutro.' : 'Ida · volta (placar agregado). O segundo clube decide em casa.'}</p></div>`).reverse().join('');
  const groups = k === 'cdb' ? '' : `<h3 style="margin-top:18px">Fase de grupos</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))">${cup.groups.map((_g, g) => {
    const tb = groupTable(k, g);
    return `<div class="card" style="padding:10px"><b>${groupName(g)}</b><table class="tbl">${tb.map((r, i) => `<tr class="${r.i === G.my ? 'me' : ''}"><td style="color:${i < 2 ? 'var(--win)' : 'inherit'};font-weight:700">${i + 1}</td><td style="white-space:normal">${badge(r.i, 18)} ${tname(r.i)}</td><td>${r.J}</td><td><b>${r.P}</b></td><td>${r.SG > 0 ? '+' : ''}${r.SG}</td></tr>`).join('')}</table></div>`;
  }).join('')}</div>`;
  const inCup = cup.teams.includes(G.my);
  $('#view').innerHTML = `<h2>Copas ${G.season}</h2>
  <div class="seg" style="margin-bottom:12px">${['cdb', 'lib', 'sul'].map((c) => `<button data-cp="${c}" class="${k === c ? 'on' : ''}">${COMP[/** @type {'cdb'|'lib'|'sul'} */ (c)]}</button>`).join('')}</div>
  <p class="mut" style="margin-top:0">${k === 'cdb' ? 'Série A inteira e os 12 maiores clubes da Série B, em mata-mata de ida e volta. Empate no agregado vai para os pênaltis.' : 'Oito grupos de quatro; os dois primeiros avançam ao mata-mata de ida e volta. Final em jogo único.'} ${inCup ? `O ${tname(G.my)} está nesta competição.` : `O ${tname(G.my)} não disputa esta competição nesta temporada.`}</p>
  ${champ}<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">${stages || '<p class="mut">O mata-mata ainda não começou.</p>'}</div>${groups}`;
  document.querySelectorAll('[data-cp]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { U.cup = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.cp); render(); }));
}
