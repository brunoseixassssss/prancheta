// Editor de dados: clubes e jogadores da carreira atual.
import { G, P, squad } from '../core/state.js';
import { POS, PN, ATTRS, AN, COMP } from '../core/constants.js';
import { $, $$, esc, clamp, money, toast } from '../core/util.js';
import { calcOvr, genPlayer, value } from '../core/players.js';
import { save, download } from '../core/save.js';
import { exportDataset } from '../core/datasets.js';
import { U, badge, ovrB, posB, modal, closeModal, render } from './common.js';

/** @param {string} id */
const inp = (id) => /** @type {HTMLInputElement} */ ($(id));

export function vEditor() {
  if (U.edTeam == null || !G.teams[U.edTeam]) U.edTeam = G.my;
  const ti = /** @type {number} */ (U.edTeam);
  const t = G.teams[ti];
  const groups = [['A', COMP.A], ['B', COMP.B], ['F', 'Exterior']];
  const sq = squad(ti).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
  $('#view').innerHTML = `<h2>Editor</h2>
  <p class="mut" style="margin-top:-6px">Corrija nomes, notas e elencos da carreira atual. As mudanças valem na hora. Em Clube → Exportar base de dados, você salva tudo num arquivo para começar carreiras novas com estes dados.</p>
  <div class="card"><div class="row"><label for="et">Clube</label><select id="et" style="flex:1 1 260px">${groups.map(([d, l]) => `<optgroup label="${l}">${G.teams.map((x, i) => (x.div === d ? `<option value="${i}" ${i === ti ? 'selected' : ''}>${esc(x.n)}</option>` : '')).join('')}</optgroup>`).join('')}</select></div>
   <div class="row" style="margin-top:12px">${badge(ti, 44)}
    <label>Nome<input id="tn" value="${esc(t.n)}" maxlength="40"></label>
    <label>Sigla<input id="ts" value="${esc(t.s)}" maxlength="4" style="width:80px"></label>
    <label>Cidade/país<input id="tc" value="${esc(t.c)}" maxlength="40"></label>
    <label>Cor 1<input id="t1" type="color" value="${esc(t.c1)}" style="width:60px;padding:2px"></label>
    <label>Cor 2<input id="t2" type="color" value="${esc(t.c2)}" style="width:60px;padding:2px"></label>
    <label>Reputação<input id="tr" type="number" min="1" max="100" value="${t.rep}" style="width:90px"></label>
    <button class="pri" id="tsave">Salvar clube</button></div></div>
  <div class="card scroll" style="margin-top:14px;padding:6px"><div class="row" style="justify-content:space-between;padding:6px"><b>${sq.length} jogadores</b><span class="row"><button id="padd">Adicionar jogador</button><button id="dexp">Exportar base</button></span></div>
   <table class="tbl"><thead><tr><th>Pos</th><th>Nome</th><th>Idade</th><th>GER</th><th>POT</th><th>Valor</th></tr></thead><tbody>
   ${sq.map((p) => `<tr data-ed="${p.id}" style="cursor:pointer"><td>${posB(p.pos)}</td><td><b>${esc(p.n)}</b></td><td>${p.age}</td><td>${ovrB(p.ovr)}</td><td>${p.pot}</td><td>${money(value(p))}</td></tr>`).join('')}</tbody></table></div>`;
  inp('#et').onchange = () => { U.edTeam = +inp('#et').value; vEditor(); };
  /** @type {HTMLElement} */ ($('#tsave')).onclick = () => {
    const n = inp('#tn').value.trim(), s = inp('#ts').value.trim().toUpperCase();
    if (!n || !s) { toast('Nome e sigla são obrigatórios'); return; }
    Object.assign(t, { n, s, c: inp('#tc').value.trim(), c1: inp('#t1').value, c2: inp('#t2').value, rep: clamp(+inp('#tr').value || t.rep, 1, 100) });
    save(); toast('Clube salvo'); render();
  };
  /** @type {HTMLElement} */ ($('#padd')).onclick = () => { const p = genPlayer('MEI', 46 + t.rep * 0.3, ti); save(); editPlayer(p.id); };
  /** @type {HTMLElement} */ ($('#dexp')).onclick = () => { download(exportDataset(), `prancheta-base-${G.season}.json`); toast('Base de dados exportada'); };
  $$('[data-ed]').forEach((r) => (/** @type {HTMLElement} */ (r).onclick = () => editPlayer(+(/** @type {string} */ (/** @type {HTMLElement} */ (r).dataset.ed)))));
}

/** @param {number} id */
function editPlayer(id) {
  const p = P(id);
  if (!p) return;
  modal(`<h2>Editar jogador</h2>
  <div class="row"><label style="flex:1 1 200px">Nome<input id="pn" value="${esc(p.n)}" maxlength="40" style="width:100%"></label>
   <label>Posição<select id="pp">${POS.map((x) => `<option value="${x}" ${p.pos === x ? 'selected' : ''}>${PN[/** @type {keyof typeof PN} */ (x)]}</option>`).join('')}</select></label>
   <label>Idade<input id="pa" type="number" min="15" max="50" value="${p.age}" style="width:80px"></label>
   <label>Potencial<input id="ppt" type="number" min="30" max="99" value="${p.pot}" style="width:90px"></label></div>
  <p class="mut" style="margin:12px 0 6px">Atributos (1 a 99). O geral é calculado a partir deles: <b id="pov" class="num" style="font-size:20px">${p.ovr}</b></p>
  <div class="attrs">${ATTRS.map((k) => `<label class="at"><span>${AN[/** @type {keyof typeof AN} */ (k)]}</span><input data-at="${k}" type="number" min="1" max="99" value="${p.a[k]}" style="width:70px;min-height:36px"></label>`).join('')}</div>
  <div class="row" style="margin-top:10px"><label style="flex:1 1 220px">Clube<select id="pt" style="width:100%"><option value="-1" ${p.t < 0 ? 'selected' : ''}>Sem clube</option>${G.teams.map((x, i) => `<option value="${i}" ${p.t === i ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label></div>
  <div class="row" style="margin-top:14px"><button class="pri" id="psave">Salvar</button><button id="pdel">Excluir</button><button id="cls">Cancelar</button></div>`);
  const preview = () => {
    const tmp = { ...p, pos: inp('#pp').value, a: { ...p.a } };
    $$('[data-at]').forEach((el) => { const e = /** @type {HTMLInputElement} */ (el); tmp.a[/** @type {string} */ (e.dataset.at)] = clamp(+e.value || 1, 1, 99); });
    $('#pov').textContent = String(calcOvr(tmp));
  };
  $$('[data-at]').forEach((el) => (/** @type {HTMLInputElement} */ (el).oninput = preview));
  inp('#pp').onchange = preview;
  /** @type {HTMLElement} */ ($('#cls')).onclick = closeModal;
  /** @type {HTMLElement} */ ($('#pdel')).onclick = () => {
    if (p.t === G.my && squad(G.my).length <= 16) { toast('Seu elenco precisa de pelo menos 16 jogadores'); return; }
    const t = p.t >= 0 ? G.teams[p.t] : null;
    if (t && t.xi) t.xi = t.xi.map((x) => (x === p.id ? null : x));
    delete G.pl[p.id]; save(); closeModal(); render();
  };
  /** @type {HTMLElement} */ ($('#psave')).onclick = () => {
    const n = inp('#pn').value.trim();
    if (!n) { toast('O nome é obrigatório'); return; }
    const oldT = p.t;
    p.n = n; p.pos = inp('#pp').value; p.age = clamp(+inp('#pa').value || p.age, 15, 50);
    $$('[data-at]').forEach((el) => { const e = /** @type {HTMLInputElement} */ (el); p.a[/** @type {string} */ (e.dataset.at)] = clamp(+e.value || 1, 1, 99); });
    p.ovr = calcOvr(p);
    p.pot = clamp(+inp('#ppt').value || p.pot, p.ovr, 99);
    const nt = +inp('#pt').value;
    if (nt !== oldT) {
      const ot = oldT >= 0 ? G.teams[oldT] : null;
      if (ot && ot.xi) ot.xi = ot.xi.map((x) => (x === p.id ? null : x));
      p.t = nt; delete p.loan; p.lst = 0;
      if (nt >= 0 && !p.c) p.c = 2;
    }
    save(); closeModal(); toast('Jogador salvo'); render();
  };
}
