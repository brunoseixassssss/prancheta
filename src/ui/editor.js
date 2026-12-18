// Editor de dados: clubes e jogadores da carreira atual.
import { G, P, squad } from '../core/state.js';
import { POS, PN, ATTRS, AN, COMP } from '../core/constants.js';
import { $, $$, esc, clamp, money, toast } from '../core/util.js';
import { calcOvr, genPlayer, value } from '../core/players.js';
import { save, download } from '../core/save.js';
import { exportDataset } from '../core/datasets.js';
import { U, badge, ovrB, posB, modal, closeModal, render } from './common.js';
import { KIT_PATTERNS, KIT_NAMES, kitOf } from '../core/kits.js';
import { crest, crestPack, setCrestImage, imageToCrest, mergePack, clearPack, packData } from './crest.js';

/** @param {string} id */
const inp = (id) => /** @type {HTMLInputElement} */ ($(id));

export function vEditor() {
  if (U.edTeam == null || !G.teams[U.edTeam]) U.edTeam = G.my;
  const ti = /** @type {number} */ (U.edTeam);
  const t = G.teams[ti];
  const groups = [['A', COMP.A], ['B', COMP.B], ['F', 'Exterior']];
  const kit = kitOf(t) || { k: 'plain', c1: t.c1, c2: t.c2 };
  const custom = !!crestPack()[t.n];
  const packCount = Object.keys(crestPack()).length;
  const sq = squad(ti).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
  $('#view').innerHTML = `<h2>Editor</h2>
  <p class="mut" style="margin-top:-6px">Corrija nomes, notas e elencos da carreira atual. As mudanças valem na hora. Em Clube → Exportar base de dados, você salva tudo num arquivo para começar carreiras novas com estes dados.</p>
  <div class="card"><div class="row"><label for="et">Clube</label><select id="et" style="flex:1 1 260px">${groups.map(([d, l]) => `<optgroup label="${l}">${G.teams.map((x, i) => (x.div === d ? `<option value="${i}" ${i === ti ? 'selected' : ''}>${esc(x.n)}</option>` : '')).join('')}</optgroup>`).join('')}</select></div>
   <div class="row" style="margin-top:12px">${badge(ti, 44)}
    <label>Nome<input id="tn" value="${esc(t.n)}" maxlength="40"></label>
    <label>Sigla<input id="ts" value="${esc(t.s)}" maxlength="4" style="width:80px"></label>
    <label>Cidade/país<input id="tc" value="${esc(t.c)}" maxlength="40"></label>
    <label>Uniforme<select id="tk">${KIT_PATTERNS.map((k) => `<option value="${k}" ${kit.k === k ? 'selected' : ''}>${KIT_NAMES[/** @type {keyof typeof KIT_NAMES} */ (k)]}</option>`).join('')}</select></label>
    <label>Cor 1<input id="t1" type="color" value="${esc(kit.c1)}" style="width:60px;padding:2px"></label>
    <label>Cor 2<input id="t2" type="color" value="${esc(kit.c2)}" style="width:60px;padding:2px"></label>
    <label>Cor 3<input id="t3" type="color" value="${esc(kit.c3 || kit.c2)}" style="width:60px;padding:2px"></label>
    <label>Reputação<input id="tr" type="number" min="1" max="100" value="${t.rep}" style="width:90px"></label>
    <button class="pri" id="tsave">Salvar clube</button></div>
   <p class="mut" style="font-size:13px;margin:8px 0 0">Cor 1 é o fundo da camisa, cor 2 o desenho e cor 3 a segunda cor do desenho (só aparece em tricolores). Escudo e camisas usam essas cores.</p>
   <div class="crest-ed" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)">
    <div class="prev"><div>${badge(ti, 52)}<small>Atual</small></div></div>
    <div style="flex:1 1 280px"><b>Escudo</b><p class="mut" style="margin:2px 0 8px;font-size:13.5px">${custom ? 'Este clube usa uma imagem sua.' : 'Escudo gerado pelo jogo a partir do uniforme.'} Você pode usar uma imagem própria (PNG, JPG, WEBP ou SVG). Ela fica só neste navegador: não vai para o save exportado nem para a base de dados.</p>
     <div class="row"><input type="file" id="cimg" accept="image/*" aria-label="Imagem do escudo">${custom ? '<button id="cdel">Voltar ao escudo gerado</button>' : ''}</div></div>
   </div></div>
  <details class="card" style="margin-top:14px"><summary><b>Pacote de escudos</b> <span class="mut">${packCount} ${packCount === 1 ? 'clube com imagem própria' : 'clubes com imagem própria'}</span></summary>
   <p class="mut" style="font-size:13.5px">Leve seus escudos para outro aparelho ou navegador: exporte o pacote aqui e importe lá. O pacote é um arquivo seu; não publique imagens de terceiros sem autorização.</p>
   <div class="row"><button id="pkexp" ${packCount ? '' : 'disabled'}>Exportar pacote</button><label class="row" style="flex-direction:row;gap:8px;color:var(--ink)">Importar pacote<input type="file" id="pkimp" accept=".json,application/json"></label><button id="pkclr" ${packCount ? '' : 'disabled'}>Remover todos</button></div>
   ${packCount ? `<div class="pack-grid">${G.teams.filter((x) => crestPack()[x.n]).map((x) => `<div>${crest(x, 36)}<span>${esc(x.s)}</span></div>`).join('')}</div>` : ''}
  </details>
  <div class="card scroll" style="margin-top:14px;padding:6px"><div class="row" style="justify-content:space-between;padding:6px"><b>${sq.length} jogadores</b><span class="row"><button id="padd">Adicionar jogador</button><button id="dexp">Exportar base</button></span></div>
   <table class="tbl"><thead><tr><th>Pos</th><th>Nome</th><th>Idade</th><th>GER</th><th>POT</th><th>Valor</th></tr></thead><tbody>
   ${sq.map((p) => `<tr data-ed="${p.id}" style="cursor:pointer"><td>${posB(p.pos)}</td><td><b>${esc(p.n)}</b></td><td>${p.age}</td><td>${ovrB(p.ovr)}</td><td>${p.pot}</td><td>${money(value(p))}</td></tr>`).join('')}</tbody></table></div>`;
  inp('#et').onchange = () => { U.edTeam = +inp('#et').value; vEditor(); };
  /** @type {HTMLElement} */ ($('#tsave')).onclick = () => {
    const n = inp('#tn').value.trim(), s = inp('#ts').value.trim().toUpperCase();
    if (!n || !s) { toast('Nome e sigla são obrigatórios'); return; }
    const k = inp('#tk').value, c3 = inp('#t3').value;
    // nome trocado: o escudo importado acompanha o clube
    if (n !== t.n && crestPack()[t.n]) { setCrestImage(n, crestPack()[t.n]); setCrestImage(t.n, null); }
    Object.assign(t, { n, s, c: inp('#tc').value.trim(), c1: inp('#t1').value, c2: inp('#t2').value, k, c3: c3 !== inp('#t2').value ? c3 : undefined, rep: clamp(+inp('#tr').value || t.rep, 1, 100) });
    save(); toast('Clube salvo'); render();
  };
  inp('#cimg').onchange = async () => {
    const f = inp('#cimg').files?.[0];
    if (!f) return;
    try {
      const url = await imageToCrest(f);
      if (!setCrestImage(t.n, url)) { toast('Sem espaço no navegador para mais escudos'); return; }
      toast('Escudo atualizado'); render();
    } catch (e) { toast(/** @type {Error} */ (e).message); }
  };
  if ($('#cdel')) /** @type {HTMLElement} */ ($('#cdel')).onclick = () => { setCrestImage(t.n, null); toast('Escudo gerado de volta'); render(); };
  /** @type {HTMLElement} */ ($('#pkexp')).onclick = () => { download(packData(), 'prancheta-escudos.json'); toast('Pacote de escudos exportado'); };
  inp('#pkimp').onchange = async () => {
    const f = inp('#pkimp').files?.[0];
    if (!f) return;
    try {
      const n = mergePack(JSON.parse(await f.text()));
      toast(n < 0 ? 'Sem espaço no navegador para esse pacote' : n ? `${n} ${n === 1 ? 'escudo importado' : 'escudos importados'}` : 'Nenhum escudo válido no arquivo');
      render();
    } catch { toast('Arquivo de pacote inválido'); }
  };
  /** @type {HTMLElement} */ ($('#pkclr')).onclick = () => {
    modal('<h2>Remover todos os escudos?</h2><p>As imagens importadas saem deste navegador e os clubes voltam aos escudos gerados. Se quiser guardar, exporte o pacote antes.</p><div class="row"><button class="pri" id="okc">Remover todos</button><button id="nc">Cancelar</button></div>');
    /** @type {HTMLElement} */ ($('#okc')).onclick = () => { clearPack(); closeModal(); toast('Escudos removidos'); render(); };
    /** @type {HTMLElement} */ ($('#nc')).onclick = closeModal;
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
