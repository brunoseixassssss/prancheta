// Telas da carreira: Início, Elenco, Tática, Tabela, Jogos, Mercado, Mensagens e Clube.
import { G, setG, P, squad, avail, wageBill, winOpen, table, posOf, myFx } from '../core/state.js';
import { F, POS, PN, MN, TR, TGT, ROUNDS, fitPos } from '../core/constants.js';
import { $, $$, esc, clamp, money, short, toast } from '../core/util.js';
import { value, potTxt, avgR, assign, bestXI, fixXI } from '../core/players.js';
import { strength } from '../core/engine.js';
import { tryBuy, acceptOffer, rejectOffer, askFee, wantWage, releaseCost, release, renewDemand, renew } from '../core/transfers.js';
import { save, exportSave, clearSave } from '../core/save.js';
import { U, badge, formH, ovrB, posB, fitB, moodTxt, stat, modal, closeModal, render, shell, go } from './common.js';
import { startMatch } from './match.js';
import { showSeasonEnd } from './season.js';

const bindPlayers = () => $$('[data-pid]').forEach((r) => (r.onclick = () => playerModal(+r.dataset.pid)));
function bindOffers() {
  $$('[data-acc]').forEach((b) => (b.onclick = () => { const t = acceptOffer(+b.dataset.acc); if (t) toast(t); render(); }));
  $$('[data-rej]').forEach((b) => (b.onclick = () => { rejectOffer(+b.dataset.rej); toast('Proposta recusada'); render(); }));
}
const confColor = (c) => (c > 60 ? 'var(--win)' : c > 30 ? 'var(--yel)' : 'var(--loss)');

/* ---------- Início ---------- */
export function vHome() {
  const tb = table();
  const pos = posOf(tb, G.my);
  const f = myFx(G.r);
  let next;
  if (f) {
    const opp = f.h === G.my ? f.a : f.h;
    const ot = G.teams[opp];
    const orow = tb.find((r) => r.i === opp);
    const star = squad(opp).filter(avail).sort((a, b) => b.ovr - a.ovr)[0];
    next = `<section class="next"><div class="row" style="justify-content:space-between"><b class="num" style="font-size:22px">Rodada ${G.r + 1} · ${f.h === G.my ? 'em casa' : 'fora de casa'}</b><span>${formH(orow.f)}</span></div>
    <div class="vs"><div>${badge(f.h, 64)}<div class="nm">${esc(G.teams[f.h].n)}</div></div><div class="x">x</div><div>${badge(f.a, 64)}<div class="nm">${esc(G.teams[f.a].n)}</div></div></div>
    <p style="margin:0;opacity:.9">${esc(ot.n)} é o ${posOf(tb, opp)}º colocado e joga no ${esc(ot.form)}. Destaque: ${star ? esc(star.n) + ' (' + star.pos + ', ' + star.ovr + ')' : '—'}.</p>
    <div class="row"><button class="pri" id="play" style="font-size:18px;padding:0 26px">Ir para o jogo</button><button id="sim">Simular rodada</button><button id="tac">Ajustar tática</button></div></section>`;
  } else next = '<section class="next"><b class="num" style="font-size:26px">Temporada encerrada</b><button class="pri" id="endS">Ver balanço da temporada</button></section>';

  const last = [];
  for (let r = G.r - 1; r >= 0 && last.length < 5; r--) { const x = myFx(r); if (x && x.done) last.push(x); }
  const from = Math.max(0, Math.min(pos - 3, tb.length - 5));
  const near = tb.slice(from, from + 5);
  $('#view').innerHTML = `${next}
  <div class="grid" style="margin-top:14px">
   <div class="card"><h3>Situação</h3><div class="kv" style="margin-top:0"><div>Posição<b>${pos}º</b></div><div>Pontos<b>${tb[pos - 1].P}</b></div><div>Caixa<b>${money(G.cash)}</b></div></div>
    <div class="mut" style="font-size:14px">Objetivo: ${TGT[G.tgt]}</div><div class="row" style="margin-top:8px"><span style="font-weight:600">Confiança da diretoria</span><span class="num" style="font-size:20px">${G.conf}%</span></div><div class="bar" style="height:10px"><i style="width:${G.conf}%;background:${confColor(G.conf)}"></i></div></div>
   <div class="card"><h3>Classificação</h3><table class="tbl">${near.map((r) => `<tr class="${r.i === G.my ? 'me' : ''}"><td>${posOf(tb, r.i)}</td><td>${badge(r.i, 20)} ${esc(G.teams[r.i].n)}</td><td class="num" style="text-align:right">${r.P}</td></tr>`).join('')}</table></div>
   <div class="card"><h3>Últimos jogos</h3>${last.length ? last.map((x) => {
     const me = x.h === G.my;
     const gf = me ? x.hg : x.ag, ga = me ? x.ag : x.hg;
     const rs = gf > ga ? 'W' : gf < ga ? 'D' : 'E';
     return `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="form"><i class="f${rs}">${rs === 'W' ? 'V' : rs}</i></span><span style="flex:1">${esc(G.teams[x.h].s)} <b>${x.hg} x ${x.ag}</b> ${esc(G.teams[x.a].s)}</span><span class="mut">${me ? 'casa' : 'fora'}</span></div>`;
   }).join('') : '<p class="mut">Nenhum jogo disputado ainda.</p>'}</div>
   <div class="card"><h3>Mensagens</h3>${G.inbox.slice(0, 4).map((m) => `<div class="msg ${m.rd ? '' : 'new'}"><b>${esc(m.t)}</b><span class="mut" style="font-size:14px">${esc(m.b.slice(0, 110))}${m.b.length > 110 ? '…' : ''}</span></div>`).join('')}<button id="ibx" style="margin-top:8px">Abrir caixa de entrada</button></div>
  </div>`;
  if (f) {
    $('#play').onclick = () => startMatch();
    $('#sim').onclick = () => startMatch(true);
    $('#tac').onclick = () => go('tactics');
  } else $('#endS').onclick = () => showSeasonEnd();
  $('#ibx').onclick = () => go('inbox');
}

/* ---------- Elenco ---------- */
export function vSquad() {
  const sq = squad(G.my).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
  const xi = G.teams[G.my].xi || [];
  $('#view').innerHTML = `<h2>Elenco · ${sq.length} jogadores</h2><p class="mut" style="margin-top:-6px">Folha: ${money(wageBill())}/sem de ${money(G.wcap)} permitidos. Toque num jogador para renovar, vender ou dispensar.</p>
  <div class="card scroll" style="padding:6px"><table class="tbl"><thead><tr><th>Pos</th><th>Nome</th><th>Idade</th><th>GER</th><th>POT</th><th>Cond.</th><th>Moral</th><th>J</th><th>G</th><th>A</th><th>Nota</th><th>Salário</th><th>Contrato</th><th>Valor</th></tr></thead><tbody>
  ${sq.map((p) => `<tr data-pid="${p.id}"><td>${posB(p.pos)}</td><td><b>${esc(p.n)}</b>${xi.includes(p.id) ? ' <span class="mut" style="font-size:12px">titular</span>' : ''} ${stat(p)}</td><td>${p.age}</td><td>${ovrB(p.ovr)}</td><td>${p.pot}</td><td>${fitB(p.fit)}</td><td>${moodTxt(p.mor)}</td><td>${p.ap}</td><td>${p.g}</td><td>${p.as}</td><td>${avgR(p)}</td><td>${money(p.w)}</td><td>${p.c} temp.</td><td>${money(value(p))}</td></tr>`).join('')}
  </tbody></table></div>`;
  bindPlayers();
}

const yearsSelect = (id) => `<select id="${id}">${[1, 2, 3, 4, 5].map((y) => `<option ${y === 3 ? 'selected' : ''}>${y}</option>`).join('')}</select>`;

function playerModal(id) {
  const p = P(id);
  if (!p) return;
  const mine = p.t === G.my;
  const club = p.t >= 0 ? G.teams[p.t].n : 'Sem clube';
  const acts = mine
    ? `<button id="ren">Renovar contrato</button><button id="lst">${p.lst ? 'Tirar da lista de vendas' : 'Colocar à venda'}</button><button id="rel">Dispensar</button>`
    : `<button class="pri" id="bid">${p.t >= 0 ? 'Fazer proposta' : 'Oferecer contrato'}</button>`;
  modal(`<div class="row">${p.t >= 0 ? badge(p.t, 40) : ''}<div style="flex:1"><h2 style="margin:0">${esc(p.n)}</h2><div class="mut">${PN[p.pos]} · ${p.age} anos · ${esc(club)}</div></div>${ovrB(p.ovr)}</div>
  <div class="kv"><div>Potencial<b>${potTxt(p)}</b></div><div>Valor<b>${money(value(p))}</b></div><div>Salário<b>${money(p.w)}/sem</b></div><div>Contrato<b>${p.t >= 0 ? p.c + ' temp.' : 'Livre'}</b></div><div>Condição<b>${Math.round(p.fit)}%</b></div><div>Moral<b>${moodTxt(p.mor)}</b></div><div>Jogos · Gols<b>${p.ap} · ${p.g}</b></div><div>Nota média<b>${avgR(p)}</b></div></div>
  ${p.inj ? `<p>Lesionado: volta em ${p.inj} rodada(s).</p>` : ''}${p.sus ? '<p>Suspenso para o próximo jogo.</p>' : ''}
  <div id="pm-x"></div><div class="row" style="margin-top:10px">${acts}<button id="cls">Fechar</button></div>`);
  $('#cls').onclick = closeModal;
  if (!mine) { $('#bid').onclick = () => bidForm(p); return; }

  $('#lst').onclick = () => {
    p.lst = p.lst ? 0 : 1;
    save();
    toast(p.lst ? `${p.n} está na lista de vendas. Propostas chegam com a janela aberta.` : `${p.n} saiu da lista de vendas.`);
    closeModal(); render();
  };
  $('#rel').onclick = () => {
    $('#pm-x').innerHTML = `<div class="card" style="margin-top:8px"><p style="margin-top:0">Dispensar ${esc(p.n)} custa ${money(releaseCost(p))} de rescisão. Ele vira jogador livre.</p><button class="pri" id="rok">Confirmar dispensa</button></div>`;
    $('#rok').onclick = () => { const r = release(p); toast(r.m); if (r.ok) { closeModal(); render(); } };
  };
  $('#ren').onclick = () => {
    if (p.mor < 30) { $('#pm-x').innerHTML = `<p>${esc(p.n)} está insatisfeito e não quer conversar sobre renovação agora. Dê mais minutos a ele ou espere a moral melhorar.</p>`; return; }
    const want = renewDemand(p);
    $('#pm-x').innerHTML = `<div class="card" style="margin-top:8px"><p style="margin-top:0">${esc(p.n)} pede ${money(want)}/sem (hoje recebe ${money(p.w)}).</p><div class="row"><label for="ry">Duração</label>${yearsSelect('ry')}<span class="mut">temporadas</span><button class="pri" id="rok">Renovar</button></div></div>`;
    $('#rok').onclick = () => { const r = renew(p, want, +$('#ry').value); toast(r.m); if (r.ok) { closeModal(); render(); } };
  };
}

function bidForm(p) {
  const free = p.t < 0;
  const fee = free ? 0 : askFee(p);
  const wage = wantWage(p);
  $('#pm-x').innerHTML = `<div class="card" style="margin-top:8px"><div class="row">
   ${free ? '' : `<label style="flex:1 1 150px">Valor da proposta (R$ mil)<input id="bf" type="number" min="0" step="10" value="${Math.round(fee / 1000)}" style="width:100%"></label>`}
   <label style="flex:1 1 150px">Salário semanal (R$ mil)<input id="bw" type="number" min="1" step="0.1" value="${(wage / 1000).toFixed(1)}" style="width:100%"></label>
   <label style="flex:0 1 100px">Anos${yearsSelect('by')}</label></div>
   <p class="mut" style="font-size:14px">Caixa: ${money(G.cash)} · Folha: ${money(wageBill())} de ${money(G.wcap)}/sem${free ? '' : ' · Janela ' + (winOpen() ? 'aberta' : 'fechada')}</p>
   <button class="pri" id="bgo">Enviar proposta</button><p id="bres" style="font-weight:600"></p></div>`;
  $('#bgo').onclick = () => {
    const f = free ? 0 : Math.round(+$('#bf').value * 1000);
    const w = Math.round(+$('#bw').value * 1000);
    if (!(w > 0) || !(f >= 0)) { $('#bres').textContent = 'Preencha valores válidos.'; return; }
    const r = tryBuy(p, f, w, +$('#by').value);
    if (r.ok) { closeModal(); render(); toast(r.m); return; }
    $('#bres').textContent = r.m;
    if (r.cf) $('#bf').value = Math.round(r.cf / 1000);
    if (r.cw) $('#bw').value = (r.cw / 1000).toFixed(1);
  };
}

/* ---------- Tática ---------- */
const pitchLines = () => '<svg viewBox="0 0 68 88" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".4"><rect x="2" y="2" width="64" height="84"/><line x1="2" y1="44" x2="66" y2="44"/><circle cx="34" cy="44" r="7"/><rect x="16" y="2" width="36" height="13"/><rect x="16" y="73" width="36" height="13"/><rect x="26" y="2" width="16" height="5"/><rect x="26" y="81" width="16" height="5"/></g></svg>';

export function vTactics() {
  const t = G.teams[G.my];
  if (!t.xi || t.xi.length !== 11) fixXI();
  const slots = F[t.form];
  const sel = U.tSel;
  const sq = squad(G.my).sort((a, b) => t.xi.includes(b.id) - t.xi.includes(a.id) || POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
  const s = strength({ form: t.form, xi: t.xi, ment: t.ment }, false);
  $('#view').innerHTML = `<h2>Tática</h2>
  <div class="tac"><div>
   <div class="pitch">${pitchLines()}${slots.map((sl, i) => {
     const p = P(t.xi[i]);
     return `<button class="slot ${sel && sel.slot === i ? 'on' : ''} ${p && (fitPos(p.pos, sl[0]) < 1 || !avail(p)) ? 'warn' : ''}" style="left:${sl[1]}%;top:${sl[2]}%" data-slot="${i}"><b>${sl[0]}</b><span>${p ? esc(short(p.n)) : 'vazio'}</span><i>${p ? p.ovr : ''}</i></button>`;
   }).join('')}</div>
   <p class="mut" style="font-size:14px;text-align:center">Toque numa posição do campo e depois num jogador da lista para trocar. Nome em amarelo: fora de posição ou indisponível.</p>
  </div><div>
   <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Plano de jogo</h3><button id="auto">Escalar melhor time</button></div>
    <p class="mut" style="margin:12px 0 6px">Formação</p><div class="seg">${Object.keys(F).map((k) => `<button data-f="${k}" class="${t.form === k ? 'on' : ''}">${k}</button>`).join('')}</div>
    <p class="mut" style="margin:12px 0 6px">Mentalidade</p><div class="seg">${Object.keys(MN).map((k) => `<button data-m="${k}" class="${t.ment === k ? 'on' : ''}">${MN[k]}</button>`).join('')}</div>
    <p class="mut" style="margin:12px 0 6px">Intensidade dos treinos</p><div class="seg">${Object.keys(TR).map((k) => `<button data-t="${k}" class="${G.train === k ? 'on' : ''}">${TR[k].n}</button>`).join('')}</div>
    <div class="kv"><div>Ataque<b>${s.a.toFixed(0)}</b></div><div>Meio-campo<b>${s.m.toFixed(0)}</b></div><div>Defesa<b>${s.d.toFixed(0)}</b></div></div>
    <p class="mut" style="font-size:14px;margin:0">Ofensiva arrisca mais atrás; pressão alta ganha o meio, mas cansa. Treino intenso acelera a evolução dos jovens, recupera menos a condição física e pode causar lesões.</p></div>
   <div class="plist" style="margin-top:14px">${sq.map((p) => `<button data-p="${p.id}" class="${t.xi.includes(p.id) ? 'in' : ''} ${sel && sel.pid === p.id ? 'on' : ''}">${posB(p.pos)}<span class="nm">${esc(p.n)} ${stat(p)}</span>${ovrB(p.ovr)}${fitB(p.fit)}</button>`).join('')}</div>
  </div></div>`;

  const put = (i, id) => { const j = t.xi.indexOf(id); if (j >= 0) t.xi[j] = t.xi[i]; t.xi[i] = id; U.tSel = null; save(); vTactics(); };
  $$('[data-slot]').forEach((b) => (b.onclick = () => {
    const i = +b.dataset.slot;
    if (sel && sel.pid != null) put(i, sel.pid);
    else { U.tSel = sel && sel.slot === i ? null : { slot: i }; vTactics(); }
  }));
  $$('[data-p]').forEach((b) => (b.onclick = () => {
    const id = +b.dataset.p;
    if (sel && sel.slot != null) put(sel.slot, id);
    else { U.tSel = sel && sel.pid === id ? null : { pid: id }; vTactics(); }
  }));
  $$('[data-f]').forEach((b) => (b.onclick = () => { t.form = b.dataset.f; t.xi = assign(t.xi.filter((x) => x != null), t.form); fixXI(); save(); vTactics(); }));
  $$('[data-m]').forEach((b) => (b.onclick = () => { t.ment = b.dataset.m; save(); vTactics(); }));
  $$('[data-t]').forEach((b) => (b.onclick = () => { G.train = b.dataset.t; save(); vTactics(); }));
  $('#auto').onclick = () => { t.xi = bestXI(G.my, t.form); U.tSel = null; save(); vTactics(); toast('Melhor time escalado'); };
}

/* ---------- Tabela ---------- */
export function vTable() {
  const tb = table();
  const sc = Object.values(G.pl).filter((p) => p.t >= 0 && p.g > 0).sort((a, b) => b.g - a.g || b.as - a.as).slice(0, 12);
  $('#view').innerHTML = `<h2>${esc(G.league || 'Série A')} ${G.season}</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
  <div class="card scroll" style="padding:6px"><table class="tbl"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>Forma</th></tr></thead><tbody>
  ${tb.map((r, k) => `<tr class="${r.i === G.my ? 'me' : ''}"><td><b style="color:${k < 4 ? 'var(--win)' : k > 15 ? 'var(--loss)' : 'inherit'}">${k + 1}</b></td><td>${badge(r.i, 20)} ${esc(G.teams[r.i].n)}</td><td><b>${r.P}</b></td><td>${r.J}</td><td>${r.V}</td><td>${r.E}</td><td>${r.D}</td><td>${r.SG > 0 ? '+' : ''}${r.SG}</td><td>${formH(r.f)}</td></tr>`).join('')}</tbody></table>
  <p class="mut" style="font-size:13px;padding:0 8px">Verde: vagas continentais (top 4). Vermelho: zona de rebaixamento.</p></div>
  <div class="card"><h3>Artilharia</h3>${sc.length ? `<table class="tbl">${sc.map((p, k) => `<tr data-pid="${p.id}"><td>${k + 1}</td><td>${esc(p.n)}<div class="mut" style="font-size:13px">${esc(G.teams[p.t].n)}</div></td><td class="num" style="font-size:20px;text-align:right">${p.g}</td></tr>`).join('')}</table>` : '<p class="mut">Ninguém marcou ainda.</p>'}</div></div>`;
  bindPlayers();
}

/* ---------- Jogos ---------- */
export function vFixtures() {
  if (U.fxRound == null) U.fxRound = G.r > 0 ? G.r - 1 : 0;
  U.fxRound = clamp(U.fxRound, 0, ROUNDS - 1);
  const rd = G.fx[U.fxRound];
  const mine = G.fx.map((r, k) => [k, r.find((f) => f.h === G.my || f.a === G.my)]);
  const isMe = (f) => (f.h === G.my || f.a === G.my ? 'me' : '');
  $('#view').innerHTML = `<h2>Jogos</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))">
  <div class="card"><div class="row" style="justify-content:space-between"><button id="pr" aria-label="Rodada anterior">‹</button><h3 style="margin:0">Rodada ${U.fxRound + 1}</h3><button id="nx" aria-label="Próxima rodada">›</button></div>
  <table class="tbl" style="margin-top:8px">${rd.map((f) => `<tr class="${isMe(f)}"><td style="text-align:right;white-space:normal">${esc(G.teams[f.h].n)} ${badge(f.h, 18)}</td><td class="num" style="text-align:center;font-size:19px;width:70px">${f.done ? f.hg + ' x ' + f.ag : '–'}</td><td style="white-space:normal">${badge(f.a, 18)} ${esc(G.teams[f.a].n)}</td></tr>${f.done && f.e && f.e.length ? `<tr class="${isMe(f)}"><td colspan="3" class="mut" style="font-size:13px;white-space:normal;text-align:center">${[...f.e].sort((a, b) => a[2] - b[2]).map(([, id, mi]) => `${esc(short(P(id)?.n || '?'))} ${mi}'`).join(' · ')}</td></tr>` : ''}`).join('')}</table></div>
  <div class="card"><h3>Calendário do ${esc(G.teams[G.my].s)}</h3><div style="max-height:520px;overflow:auto"><table class="tbl">${mine.map(([k, f]) => {
    const home = f.h === G.my;
    const o = home ? f.a : f.h;
    let r = '';
    if (f.done) {
      const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
      const x = gf > ga ? 'W' : gf < ga ? 'D' : 'E';
      r = `<span class="form"><i class="f${x}">${x === 'W' ? 'V' : x}</i></span> ${gf} x ${ga}`;
    }
    return `<tr class="${k === G.r ? 'me' : ''}"><td>${k + 1}</td><td>${badge(o, 18)} ${esc(G.teams[o].n)}</td><td class="mut">${home ? 'casa' : 'fora'}</td><td>${r}</td></tr>`;
  }).join('')}</table></div></div></div>`;
  $('#pr').onclick = () => { U.fxRound--; vFixtures(); };
  $('#nx').onclick = () => { U.fxRound++; vFixtures(); };
}

/* ---------- Mercado ---------- */
export function vMarket() {
  const k = U.mkt;
  let list = Object.values(G.pl).filter((p) => p.t !== G.my
    && (!k.pos || p.pos === k.pos) && (!k.min || p.ovr >= +k.min) && (!k.max || value(p) <= +k.max * 1e6)
    && (!k.q || p.n.toLowerCase().includes(k.q.toLowerCase())) && (!k.free || p.t < 0));
  list.sort((a, b) => b.ovr - a.ovr);
  const n = list.length;
  list = list.slice(0, 60);
  const offs = G.offers.filter((o) => P(o.pid) && P(o.pid).t === G.my);
  const open = winOpen();
  $('#view').innerHTML = `<h2>Mercado</h2>
  <p style="margin-top:-6px"><span class="tag" style="background:${open ? 'var(--win)' : 'var(--draw)'}">Janela ${open ? 'aberta' : 'fechada'}</span> <span class="mut">${open ? (G.r < 3 ? 'Fecha depois da rodada 3.' : 'Fecha depois da rodada 22.') : 'Abre entre as rodadas 18 e 22. Jogadores livres podem ser contratados a qualquer momento.'} Caixa: ${money(G.cash)}.</span></p>
  ${offs.length ? `<div class="card" style="margin-bottom:14px"><h3>Propostas recebidas</h3>${offs.map((o) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">${badge(o.from, 22)}<span style="flex:1 1 200px">${esc(G.teams[o.from].n)} oferece <b>${money(o.amt)}</b> por ${esc(P(o.pid).n)}</span><button class="pri" data-acc="${o.id}">Aceitar</button><button data-rej="${o.id}">Recusar</button></div>`).join('')}</div>` : ''}
  <div class="card"><div class="row">
   <select id="fp" aria-label="Posição"><option value="">Todas as posições</option>${POS.map((p) => `<option value="${p}" ${k.pos === p ? 'selected' : ''}>${PN[p]}</option>`).join('')}</select>
   <input id="fmin" type="number" placeholder="Geral mín." value="${esc(k.min)}" style="width:120px" aria-label="Geral mínimo">
   <input id="fmax" type="number" placeholder="Valor máx. (mi)" value="${esc(k.max)}" style="width:150px" aria-label="Valor máximo em milhões">
   <input id="fq" placeholder="Buscar nome" value="${esc(k.q)}" style="flex:1 1 160px" aria-label="Buscar nome">
   <label class="row" style="gap:6px"><input type="checkbox" id="ffree" ${k.free ? 'checked' : ''} style="min-height:auto;width:20px;height:20px"> Só livres</label></div>
  <p class="mut" style="font-size:14px">${n} jogadores encontrados${n > 60 ? ', mostrando os 60 melhores' : ''}. O potencial de jogadores de outros clubes é uma estimativa dos olheiros.</p>
  <div class="scroll"><table class="tbl"><thead><tr><th>Pos</th><th>Nome</th><th>Idade</th><th>GER</th><th>POT</th><th>Clube</th><th>Valor</th><th>Salário</th></tr></thead><tbody>
  ${list.map((p) => `<tr data-pid="${p.id}"><td>${posB(p.pos)}</td><td><b>${esc(p.n)}</b></td><td>${p.age}</td><td>${ovrB(p.ovr)}</td><td>${potTxt(p)}</td><td>${p.t >= 0 ? badge(p.t, 18) + ' ' + esc(G.teams[p.t].s) : '<span class="mut">Livre</span>'}</td><td>${p.t >= 0 ? money(value(p)) : '—'}</td><td>${money(p.w)}</td></tr>`).join('')}</tbody></table></div></div>`;

  const upd = () => {
    U.mkt = { pos: $('#fp').value, min: $('#fmin').value, max: $('#fmax').value, q: $('#fq').value, free: $('#ffree').checked };
    const a = document.activeElement?.id;
    vMarket();
    const el = a && document.getElementById(a);
    if (el) { el.focus(); if (el.type === 'text') el.setSelectionRange(el.value.length, el.value.length); }
  };
  ['#fp', '#ffree', '#fmin', '#fmax', '#fq'].forEach((s) => ($(s).onchange = upd));
  $('#fq').oninput = upd;
  bindPlayers();
  bindOffers();
}

/* ---------- Mensagens ---------- */
export function vInbox() {
  $('#view').innerHTML = `<h2>Mensagens</h2><div class="card">${G.inbox.map((m) => {
    const o = m.o && m.o.offer ? G.offers.find((x) => x.id === m.o.offer) : null;
    return `<div class="msg ${m.rd ? '' : 'new'}"><b>${esc(m.t)}</b><div class="mut" style="font-size:13px">Temporada ${m.s} · rodada ${Math.min(m.r + 1, ROUNDS)}</div><p style="margin:4px 0">${esc(m.b)}</p>${o ? `<div class="row"><button class="pri" data-acc="${o.id}">Aceitar proposta</button><button data-rej="${o.id}">Recusar</button></div>` : ''}</div>`;
  }).join('') || '<p class="mut">Nenhuma mensagem.</p>'}</div>`;
  G.inbox.forEach((m) => (m.rd = 1));
  shell();
  save();
  bindOffers();
}

/* ---------- Clube ---------- */
export function vClub() {
  const t = G.teams[G.my];
  const fin = G.fin.filter((f) => !f.tr).slice(-10);
  const mx = Math.max(1, ...fin.map((f) => Math.max(f.i, f.o)));
  $('#view').innerHTML = `<h2>${esc(t.n)}</h2><div class="grid">
  <div class="card"><h3>Finanças</h3><div class="kv" style="margin-top:0"><div>Caixa<b>${money(G.cash)}</b></div><div>Folha semanal<b>${money(wageBill())}</b></div><div>Teto salarial<b>${money(G.wcap)}</b></div><div>Reputação<b>${t.rep}</b></div></div>
   <p class="mut" style="font-size:14px;margin:0 0 6px">Receitas e despesas das últimas rodadas</p>
   ${fin.length ? fin.map((f) => `<div class="row" style="gap:6px;margin:4px 0;flex-wrap:nowrap"><span class="mut" style="width:32px;font-size:13px">R${f.r + 1}</span><div style="flex:1"><div class="bar"><i style="width:${(f.i / mx) * 100}%;background:var(--win)"></i></div><div class="bar" style="margin-top:2px"><i style="width:${(f.o / mx) * 100}%;background:var(--loss)"></i></div></div><span style="font-size:13px;width:74px;text-align:right">${money(f.i - f.o)}</span></div>`).join('') : '<p class="mut">Sem movimentação ainda.</p>'}
   <p class="mut" style="font-size:13px">Verde: TV, patrocínio e bilheteria. Vermelho: salários.</p></div>
  <div class="card"><h3>Diretoria</h3><p style="margin-top:0">Objetivo: <b>${TGT[G.tgt]}</b></p><div class="row"><span>Confiança</span><b class="num" style="font-size:22px">${G.conf}%</b></div><div class="bar" style="height:10px"><i style="width:${G.conf}%;background:${confColor(G.conf)}"></i></div>
   <h3 style="margin-top:18px">Histórico</h3>${G.hist.length ? `<table class="tbl">${G.hist.map((h) => `<tr><td>${h.s}</td><td>${esc(G.teams[h.club]?.s || '')}</td><td>${h.pos}º</td><td class="mut">Campeão: ${esc(G.teams[h.ch].s)}</td></tr>`).join('')}</table>` : '<p class="mut">Primeira temporada no cargo.</p>'}</div>
  <div class="card"><h3>Save</h3><p style="margin-top:0" class="mut">O jogo salva sozinho a cada rodada neste navegador. Exporte o arquivo para guardar uma cópia ou continuar em outro aparelho (a importação fica na tela inicial).</p>
   <div class="row"><button id="exp">Exportar save (.json)</button></div>
   <h3 style="margin-top:18px">Carreira</h3><p class="mut" style="margin-top:0">Técnico: ${esc(G.mgr)}</p><button id="new">Começar nova carreira</button><div id="newx"></div></div></div>`;
  $('#exp').onclick = () => { exportSave(); toast('Save exportado'); };
  $('#new').onclick = () => {
    $('#newx').innerHTML = '<p>A carreira atual será apagada deste navegador. Exporte o save antes se quiser guardá-la.</p><button class="pri" id="nok">Sim, começar do zero</button>';
    $('#nok').onclick = () => { clearSave(); setG(null); render(); };
  };
}
