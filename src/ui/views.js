// Telas da carreira: Início, Elenco, Tática, Tabelas, Jogos, Mercado, Mensagens e Clube.
import { G, setG, P, squad, avail, wageBill, winOpen, table, posOf, fxOf, nextMyDate, myDiv } from '../core/state.js';
import { F, POS, PN, MN, TR, ROLES, AGROUPS, AN, PERS, COMP, ROUNDS, fitPos, rolesOf } from '../core/constants.js';
import { $, $$, esc, money, short, toast } from '../core/util.js';
import { value, avgR, assign, bestXI, fixXI, teamRoles, roleRating } from '../core/players.js';
import { strength } from '../core/engine.js';
import { tryBuy, acceptOffer, rejectOffer, askFee, wantWage, releaseCost, release, renewDemand, renew, loanIn, loanOut } from '../core/transfers.js';
import { know, ovrTxt, attrTxt, potTxt, toggleScout, scoutSlots, recommend, SCOUT_COST, SCOUT_SLOTS } from '../core/scouting.js';
import { TALKS, talk, canTalk, prePress, answerPre } from '../core/people.js';
import { tgtText, aggInfo } from '../core/career.js';
import { aliveIn } from '../core/competitions.js';
import { save, exportSave, clearSave, download } from '../core/save.js';
import { exportDataset } from '../core/datasets.js';
import { U, badge, tname, formH, ovrB, ovrF, ovrCol, posB, fitB, moodTxt, stat, modal, closeModal, render, shell, go, compTag } from './common.js';
import { startMatch } from './match.js';
import { oppModal, ntModal, ntOfferModal, radar, compareModal, careerTable, staffCard, bindStaff, instrCard, bindInstr } from './extra.js';
import { fansText, staffBill } from '../core/world.js';
import { regionalTable } from '../core/competitions.js';
import { challengeOf, challengeStatus } from '../core/awards.js';
import { showSeasonEnd } from './season.js';

/** @param {string} sel @param {(el:HTMLElement)=>void} fn */
const on = (sel, fn) => $$(sel).forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => fn(/** @type {HTMLElement} */ (b))));
/** @param {string} id */
const btn = (id) => /** @type {HTMLElement} */ ($(id));
/** @param {string} id */
const inp = (id) => /** @type {HTMLInputElement} */ ($(id));
const bindPlayers = () => on('[data-pid]', (r) => playerModal(+(/** @type {string} */ (r.dataset.pid))));
function bindOffers() {
  on('[data-acc]', (b) => { const t = acceptOffer(+(/** @type {string} */ (b.dataset.acc))); if (t) toast(t); render(); });
  on('[data-rej]', (b) => { rejectOffer(+(/** @type {string} */ (b.dataset.rej))); toast('Proposta recusada'); render(); });
}
/** @param {number} c */
const confColor = (c) => (c > 60 ? 'var(--win)' : c > 30 ? 'var(--yel)' : 'var(--loss)');
/** @param {any} f @param {number} tid */
function resFor(f, tid) {
  const me = f.h === tid;
  const gf = me ? f.hg : f.ag, ga = me ? f.ag : f.hg;
  return { gf, ga, r: gf > ga ? 'W' : gf < ga ? 'D' : 'E', home: me };
}

/* ---------- Início ---------- */
export function vHome() {
  const div = myDiv();
  const tb = table(div);
  const pos = posOf(tb, G.my);
  const nd = nextMyDate();
  const f = nd >= 0 ? fxOf(nd) : null;
  let next;
  if (f) {
    const opp = f.h === G.my ? f.a : f.h;
    const ot = G.teams[opp];
    const star = squad(opp).filter(avail).sort((a, b) => b.ovr - a.ovr)[0];
    const otb = ot.div === 'A' || ot.div === 'B' ? table(ot.div) : null;
    const orow = otb ? otb.find((r) => r.i === opp) : null;
    const agg = aggInfo(f, nd);
    const skip = nd - G.d;
    const derby = G.teams[f.h].c === G.teams[f.a].c;
    /** @param {number} tid */
    const sideSub = (tid) => { const t2 = G.teams[tid]; const b2 = t2.div === 'A' || t2.div === 'B' ? table(t2.div) : null; return b2 ? `${posOf(b2, tid)}º na ${COMP[/** @type {'A'|'B'} */ (t2.div)]}` : esc(t2.c); };
    next = `<section class="next"><div class="top">${compTag(f.comp)}<span class="lbl">${esc(G.cal[nd].label)}, ${f.neutral ? 'campo neutro' : f.h === G.my ? 'em casa' : 'fora de casa'}${derby ? ', clássico' : ''}</span>${orow ? formH(orow.f) : ''}</div>
    <div class="vs"><div>${badge(f.h, 76)}<div class="nm">${tname(f.h)}</div><div class="sub">${sideSub(f.h)}</div></div><div class="x">×</div><div>${badge(f.a, 76)}<div class="nm">${tname(f.a)}</div><div class="sub">${sideSub(f.a)}</div></div></div>
    <p class="brief">${tname(opp)} joga no ${esc(ot.form)}${star ? ` e tem ${esc(star.n)} (${star.pos}, ${ovrTxt(star)}) como destaque` : ''}.${agg ? ` Na ida: ${G.teams[f.a].s} ${agg[1]} x ${agg[0]} ${G.teams[f.h].s}.` : ''}${skip ? ` Antes, ${skip === 1 ? '1 data' : `${skip} datas`} de outras competições serão simuladas.` : ''}</p>
    <div class="acts"><button class="pri" id="play">Ir para o jogo</button><button id="sim">Simular</button><button id="rep">Relatório do adversário</button><button id="tac">Tática</button>${G.press.pre !== nd ? '<button id="press">Coletiva</button>' : ''}</div></section>`;
  } else next = '<section class="next over"><div class="vs" style="grid-template-columns:1fr"><div class="nm">Temporada encerrada</div></div><div class="acts"><button class="pri" id="endS">Ver o balanço da temporada</button></div></section>';

  /** @type {any[]} */
  const last = [];
  for (let d = G.d - 1; d >= 0 && last.length < 5; d--) { const x = fxOf(d); if (x && x.done) last.push(x); }
  const from = Math.max(0, Math.min(pos - 3, tb.length - 5));
  const near = tb.slice(from, from + 5);
  const alive = aliveIn(G.my);
  const cupsLine = /** @type {('cdb'|'lib'|'sul')[]} */ (['cdb', 'lib', 'sul']).filter((k) => G.cups[k].teams.includes(G.my))
    .map((k) => `<div class="row" style="padding:5px 0;justify-content:space-between">${compTag(k)}<span>${G.cups[k].champ === G.my ? '<b>Campeão</b>' : alive.includes(k) ? 'Na disputa' : '<span class="mut">Eliminado</span>'}</span></div>`).join('') || '<p class="mut" style="margin:0">O clube não disputa copas nesta temporada.</p>';
  const paper = G.papers[0];
  const ch = challengeOf();
  const regC = G.regional ? G.regional.comps.find((/** @type {any} */ c) => c.teams.includes(G.my)) : null;
  const inReg = regC && G.cal.slice(G.d).some((/** @type {any} */ c) => c.t === 'R');
  const alerts = [
    G.ntOffer ? '<div class="alert"><b>A CBF quer você no comando da Seleção.</b><button class="pri" id="ntoff">Responder</button></div>' : '',
    G.ntPending ? `<div class="alert"><b>Data FIFA: convoque a Seleção para enfrentar a ${esc(G.ntPending.opp)}.</b><button class="pri" id="ntgo">Convocar</button></div>` : '',
    G.offers.some((o) => o.eu) ? `<div class="alert eu"><b>Proposta da Europa: ${esc(G.offers.filter((o) => o.eu).map((o) => `${o.eu} quer ${P(o.pid)?.n} por ${money(o.amt)}`).join('; '))}.</b><button id="eugo">Decidir no Mercado</button></div>` : '',
  ].join('');
  const fansLine = G.fans >= 80 ? 'Estádio cheio e apoio total: o mando de campo pesa mais.' : G.fans >= 60 ? 'A torcida acredita no trabalho.' : G.fans >= 40 ? 'Vitórias, principalmente em clássicos, reconquistam a arquibancada.' : 'Protesto: o público cai, o patrocínio sente e a diretoria fica pressionada.';
  const tableCard = inReg && regC
    ? `<div class="card"><div class="card-h"><h3>${esc(regC.n)}</h3><button class="link" id="regb">Ver todos os estaduais</button></div><table class="tbl">${regionalTable(regC.k).map((r, k) => `<tr class="${r.i === G.my ? 'me' : ''}"><td style="width:28px;color:${k < 2 ? 'var(--win)' : 'inherit'};font-weight:700">${k + 1}</td><td>${badge(r.i, 18)} ${tname(r.i)}</td><td class="mut">${r.J} j</td><td style="text-align:right"><b>${r.P}</b></td></tr>`).join('')}</table><p class="mut" style="font-size:13px;margin:8px 0 0">Os dois primeiros fazem a final.</p></div>`
    : `<div class="card"><div class="card-h"><h3>${COMP[/** @type {'A'|'B'} */ (div)]}</h3><button class="link" id="tabb">Tabela completa</button></div><table class="tbl">${near.map((r) => `<tr class="${r.i === G.my ? 'me' : ''}"><td style="width:28px">${posOf(tb, r.i)}</td><td>${badge(r.i, 20)} ${tname(r.i)}</td><td>${formH(r.f)}</td><td style="text-align:right"><b>${r.P}</b></td></tr>`).join('')}</table></div>`;
  $('#view').innerHTML = `${alerts}${next}
  <div class="strip">
   <div>Posição na ${COMP[/** @type {'A'|'B'} */ (div)]}<b>${pos}<small>º</small></b><span>${tb[pos - 1].P} ${tb[pos - 1].P === 1 ? 'ponto' : 'pontos'}</span></div>
   <div>Diretoria<b>${G.conf}%</b><span>${esc(tgtText())}</span><div class="bar meter"><i style="width:${G.conf}%;background:${confColor(G.conf)}"></i></div></div>
   <div>Torcida<b>${Math.round(G.fans)}%</b><span>${esc(fansText())}</span><div class="bar meter"><i style="width:${Math.round(G.fans)}%;background:var(--eletrico)"></i></div></div>
   <div>Caixa<b>${money(G.cash)}</b><span>Folha de ${money(wageBill())}/sem</span></div>
  </div>
  <div class="home"><div class="col">
   ${tableCard}
   <div class="card"><div class="card-h"><h3>Últimos jogos</h3><button class="link" id="fxb">Calendário</button></div>${last.length ? last.map((x) => {
     const r = resFor(x, G.my);
     return `<div class="res"><span class="form"><i class="f${r.r}">${r.r === 'W' ? 'V' : r.r}</i></span><span>${badge(x.h, 18)} ${esc(G.teams[x.h].s)} <span class="sc">${x.hg} × ${x.ag}</span> ${esc(G.teams[x.a].s)} ${badge(x.a, 18)}</span>${compTag(x.comp)}</div>`;
   }).join('') : '<p class="mut" style="margin:0">Nenhum jogo disputado ainda. A estreia está logo acima.</p>'}</div>
   <div class="card"><div class="card-h"><h3>Mensagens</h3><button class="link" id="ibx">Abrir caixa de entrada</button></div>${G.inbox.slice(0, 4).map((m) => `<div class="msg ${m.rd ? '' : 'new'}"><b>${esc(m.t)}</b><span class="mut" style="font-size:14px">${esc(m.b.slice(0, 120))}${m.b.length > 120 ? '…' : ''}</span></div>`).join('')}</div>
  </div><div class="col">
   ${paper ? `<div class="card paper-mini" id="pmini" role="button" tabindex="0"><span class="mut" style="font-size:12.5px">Diário da Prancheta, ${paper.lp}ª rodada</span><h3>${esc(paper.head)}</h3><p class="mut" style="margin:0;font-size:14px">${esc(paper.sub)}</p></div>` : ''}
   ${ch ? `<div class="card chal"><h3>Desafio: ${esc(ch.t)}</h3><p style="margin:0 0 6px;font-size:14.5px">${esc(ch.d)}</p><span class="mut" style="font-size:14px">${esc(challengeStatus())}</span></div>` : ''}
   <div class="card"><div class="card-h"><h3>Copas</h3><button class="link" id="cupsb">Chaves e grupos</button></div>${cupsLine}</div>
   <div class="card"><h3>Torcida</h3><div class="fans"><div class="gauge" style="--v:${Math.round(G.fans)}"><span>${Math.round(G.fans)}</span></div><div><b>${fansText()}</b><p class="mut" style="margin:2px 0 0;font-size:14px">${fansLine}</p></div></div></div>
  </div></div>`;
  if (f) {
    btn('#play').onclick = () => startMatch();
    btn('#sim').onclick = () => startMatch(true);
    btn('#tac').onclick = () => go('tactics');
    btn('#rep').onclick = () => oppModal(f.h === G.my ? f.a : f.h);
    if ($('#press')) btn('#press').onclick = () => pressModal(nd);
  } else btn('#endS').onclick = () => showSeasonEnd();
  btn('#ibx').onclick = () => go('inbox');
  btn('#cupsb').onclick = () => go('cups');
  btn('#fxb').onclick = () => go('fixtures');
  if ($('#tabb')) btn('#tabb').onclick = () => go('table');
  if ($('#regb')) btn('#regb').onclick = () => { U.cup = 'est'; go('cups'); };
  if ($('#pmini')) { const pm = btn('#pmini'); pm.onclick = () => { U.paper = 0; go('paper'); }; pm.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pm.click(); } }; }
  if ($('#ntoff')) btn('#ntoff').onclick = ntOfferModal;
  if ($('#ntgo')) btn('#ntgo').onclick = ntModal;
  if ($('#eugo')) btn('#eugo').onclick = () => go('market');
}

/** @param {number} d */
function pressModal(d) {
  const pq = prePress(d);
  if (!pq) return;
  modal(`<h2>Coletiva pré-jogo</h2><p>${esc(pq.q)}</p><div class="plist">${pq.a.map((a, i) => `<button data-pa="${i}" style="grid-template-columns:1fr">${esc(a.t)}</button>`).join('')}</div><p id="pqr" class="mut"></p><div class="row"><button id="cls">Fechar</button></div>`);
  on('[data-pa]', (b) => {
    $('#pqr').textContent = answerPre(pq, +(/** @type {string} */ (b.dataset.pa)));
    $$('[data-pa]').forEach((x) => { /** @type {HTMLButtonElement} */ (x).disabled = true; });
  });
  btn('#cls').onclick = () => { closeModal(); render(); };
}

/* ---------- Elenco ---------- */
export function vSquad() {
  const sq = squad(G.my).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
  const out = Object.values(G.pl).filter((p) => p.loan && p.loan.from === G.my);
  const xi = G.teams[G.my].xi || [];
  $('#view').innerHTML = `<h2>Elenco · ${sq.length} jogadores</h2><p class="mut" style="margin-top:-6px">Folha: ${money(wageBill())}/sem de ${money(G.wcap)} permitidos. Toque num jogador para ver atributos, conversar, renovar, vender ou emprestar.</p>
  <div class="card scroll" style="padding:6px"><table class="tbl"><thead><tr><th>Pos</th><th>Nome</th><th>Idade</th><th>GER</th><th>POT</th><th>Cond.</th><th>Moral</th><th>J</th><th>G</th><th>A</th><th>Nota</th><th>Salário</th><th>Contrato</th><th>Valor</th></tr></thead><tbody>
  ${sq.map((p) => `<tr data-pid="${p.id}"><td>${posB(p.pos)}</td><td><b>${esc(p.n)}</b>${xi.includes(p.id) ? ' <span class="mut" style="font-size:12px">titular</span>' : ''} ${stat(p)}${p.loan ? ' <span class="tag" style="background:#6d4c41">Por empréstimo</span>' : ''}</td><td>${p.age}</td><td>${ovrB(p.ovr)}</td><td>${p.pot}</td><td>${fitB(p.fit)}</td><td>${moodTxt(p.mor)}</td><td>${p.ap}</td><td>${p.g + (p.gc || 0)}</td><td>${p.as}</td><td>${avgR(p)}</td><td>${money(p.w)}</td><td>${p.loan ? '—' : p.c + ' temp.'}</td><td>${money(value(p))}</td></tr>`).join('')}
  </tbody></table></div>
  ${out.length ? `<h3 style="margin-top:16px">Emprestados a outros clubes</h3><div class="card">${out.map((p) => `<div class="row" data-pid="${p.id}" style="cursor:pointer;padding:4px 0">${posB(p.pos)} <b>${esc(p.n)}</b> ${ovrB(p.ovr)} <span class="mut">no ${tname(p.t)} · ${p.ap} jogos</span></div>`).join('')}</div>` : ''}`;
  bindPlayers();
}

const yearsSelect = (/** @type {string} */ id) => `<select id="${id}">${[1, 2, 3, 4, 5].map((y) => `<option ${y === 3 ? 'selected' : ''}>${y}</option>`).join('')}</select>`;

/** @param {any} p */
function attrsBlock(p) {
  const k = know(p);
  const groups = AGROUPS.filter(([g]) => g !== 'Goleiro' || p.pos === 'GOL');
  return `<div class="attrs">${groups.map(([g, keys]) => `<div><b>${g}</b>${/** @type {string[]} */ (keys).map((a) => {
    const v = p.a[a];
    const t = attrTxt(p, a);
    return `<div class="at"><span>${AN[/** @type {keyof typeof AN} */ (a)]}</span><span class="num" style="color:${k >= 40 ? ovrCol(v) : 'var(--mut)'}">${t}</span></div>`;
  }).join('')}</div>`).join('')}</div>`;
}

/** @param {number} id */
function playerModal(id) {
  const p = P(id);
  if (!p) return;
  const mine = p.t === G.my;
  const ownLoaned = p.loan && p.loan.from === G.my;
  const k = know(p);
  const club = p.t >= 0 ? G.teams[p.t].n : 'Sem clube';
  const roles = mine || k >= 75
    ? rolesOf(p.pos).map((r) => `${ROLES[r].n} <b>${Math.round(roleRating(p, r))}</b>`).join(' · ')
    : 'Observe o jogador para saber em que função rende melhor.';
  /** @type {string} */
  let acts;
  if (mine && p.loan) acts = '<span class="mut">Emprestado pelo ' + tname(p.loan.from) + ' até o fim da temporada.</span><button id="talk">Conversar</button>';
  else if (mine) acts = '<button id="talk">Conversar</button><button id="ren">Renovar</button><button id="lst">' + (p.lst ? 'Tirar da lista' : 'Colocar à venda') + '</button><button id="lout">Emprestar</button><button id="rel">Dispensar</button>';
  else if (ownLoaned) acts = '<span class="mut">Seu jogador, emprestado ao ' + tname(p.t) + ' até o fim da temporada.</span>';
  else acts = `<button class="pri" id="bid">${p.t >= 0 ? 'Fazer proposta' : 'Oferecer contrato'}</button>${p.t >= 0 ? '<button id="lin">Pedir emprestado</button>' : ''}<button id="obs">${G.scout.includes(p.id) ? 'Cancelar observação' : 'Observar'}</button>`;
  modal(`<div class="row">${p.t >= 0 ? badge(p.t, 40) : ''}<div style="flex:1"><h2 style="margin:0">${esc(p.n)}</h2><div class="mut">${PN[/** @type {keyof typeof PN} */ (p.pos)]} · ${p.age} anos · ${esc(club)}${p.nat && p.nat !== 'BRA' ? ' · ' + esc(p.nat) : ''}${mine || k >= 50 ? ' · ' + PERS[/** @type {keyof typeof PERS} */ (p.per)] : ''}</div></div>${mine ? ovrB(p.ovr) : ovrF(p)}</div>
  ${!mine && k < 100 ? `<p class="mut" style="font-size:13px;margin:8px 0 0">Conhecimento dos olheiros: ${k}%${G.scout.includes(p.id) ? ' (em observação)' : ''}.</p>` : ''}
  <div class="kv"><div>Potencial<b>${potTxt(p)}</b></div><div>Valor<b>${money(value(p))}</b></div><div>Salário<b>${money(p.w)}/sem</b></div><div>Contrato<b>${p.loan ? 'Empréstimo' : p.t >= 0 ? p.c + ' temp.' : 'Livre'}</b></div>${p.cl && (mine || k >= 50) ? `<div>Multa rescisória<b>${money(p.cl)}</b></div>` : ''}${mine ? `<div>Condição<b>${Math.round(p.fit)}%</b></div><div>Moral<b>${moodTxt(p.mor)}</b></div>` : ''}<div>Jogos · Gols<b>${p.ap} · ${p.g + (p.gc || 0)}</b></div><div>Nota média<b>${avgR(p)}</b></div></div>
  <div class="pm-attrs">${mine || k >= 75 ? `<div class="pm-radar">${radar(p)}</div>` : ''}${attrsBlock(p)}</div>
  <p style="font-size:14px;margin:10px 0 0"><span class="mut">Funções:</span> ${roles}</p>${careerTable(p)}${p.mc && p.mc.ap ? `<p class="mut" style="font-size:13px;margin:6px 0 0">Pelo ${esc(G.teams[G.my].s)} na sua gestão: ${p.mc.ap} jogos, ${p.mc.g} gols.</p>` : ''}
  ${p.inj ? `<p>Lesionado: volta em ${p.inj} rodada(s).</p>` : ''}${p.sus ? '<p>Suspenso para o próximo jogo.</p>' : ''}${p.pr ? `<p>Promessa de minutos: titular em ${p.pr.s} de ${p.pr.n} jogos (precisa de 3 em 6).</p>` : ''}
  <div id="pm-x"></div><div class="row" style="margin-top:10px">${acts}${mine || k >= 75 ? '<button id="cmpb">Comparar</button>' : ''}<button id="cls">Fechar</button></div>`);
  btn('#cls').onclick = closeModal;
  if ($('#cmpb')) btn('#cmpb').onclick = () => compareModal(p);
  const x = $('#pm-x');
  if ($('#talk')) btn('#talk').onclick = () => {
    if (!canTalk(p)) { x.innerHTML = '<p>Você já conversou com ele nesta rodada.</p>'; return; }
    x.innerHTML = `<div class="card" style="margin-top:8px"><div class="seg">${Object.entries(TALKS).map(([k2, l]) => `<button data-tk="${k2}">${l}</button>`).join('')}</div><p id="tkr" style="margin:8px 0 0"></p></div>`;
    on('[data-tk]', (b) => { $('#tkr').textContent = talk(p, /** @type {any} */ (b.dataset.tk)); $$('[data-tk]').forEach((y) => { /** @type {HTMLButtonElement} */ (y).disabled = true; }); save(); });
  };
  if ($('#lst')) btn('#lst').onclick = () => { p.lst = p.lst ? 0 : 1; save(); toast(p.lst ? `${p.n} está na lista de vendas. Propostas chegam com a janela aberta.` : `${p.n} saiu da lista de vendas.`); closeModal(); render(); };
  if ($('#lout')) btn('#lout').onclick = () => { const r = loanOut(p); toast(r.m); if (r.ok) { closeModal(); render(); } };
  if ($('#rel')) btn('#rel').onclick = () => {
    x.innerHTML = `<div class="card" style="margin-top:8px"><p style="margin-top:0">Dispensar ${esc(p.n)} custa ${money(releaseCost(p))} de rescisão. Ele vira jogador livre.</p><button class="pri" id="rok">Confirmar dispensa</button></div>`;
    btn('#rok').onclick = () => { const r = release(p); toast(r.m); if (r.ok) { closeModal(); render(); } };
  };
  if ($('#ren')) btn('#ren').onclick = () => {
    if (p.mor < 30) { x.innerHTML = `<p>${esc(p.n)} está insatisfeito e não quer conversar sobre renovação agora. Converse com ele ou dê mais minutos.</p>`; return; }
    const want = renewDemand(p);
    x.innerHTML = `<div class="card" style="margin-top:8px"><p style="margin-top:0">${esc(p.n)} pede ${money(want)}/sem (hoje recebe ${money(p.w)}).</p><div class="row"><label>Anos ${yearsSelect('ry')}</label><label>Multa (R$ mi, opcional) <input id="rcl" type="number" min="0" step="0.5" style="width:110px" value="${p.cl ? (p.cl / 1e6).toFixed(1) : ''}"></label><button class="pri" id="rok">Renovar</button></div><p class="mut" style="font-size:13px;margin:6px 0 0">Multa baixa facilita a saída; multa muito alta o jogador só aceita com salário maior.</p></div>`;
    btn('#rok').onclick = () => { const cl = Math.round(+inp('#rcl').value * 1e6) || 0; const r = renew(p, want, +inp('#ry').value, cl); toast(r.m); if (r.ok) { closeModal(); render(); } };
  };
  if ($('#bid')) btn('#bid').onclick = () => bidForm(p);
  if ($('#obs')) btn('#obs').onclick = () => { const r = toggleScout(p.id); toast(r.m); save(); playerModal(p.id); };
  if ($('#lin')) btn('#lin').onclick = () => {
    x.innerHTML = `<div class="card" style="margin-top:8px"><p style="margin-top:0">Empréstimo até o fim da temporada. Quanto do salário (${money(p.w)}/sem) você paga?</p><div class="seg">${[0.5, 0.75, 1].map((s) => `<button data-sh="${s}">${s * 100}%</button>`).join('')}</div><p id="lres" style="font-weight:600"></p></div>`;
    on('[data-sh]', (b) => { const r = loanIn(p, +(/** @type {string} */ (b.dataset.sh))); if (r.ok) { closeModal(); render(); toast(r.m); } else $('#lres').textContent = r.m; });
  };
}

/** @param {any} p */
function bidForm(p) {
  const free = p.t < 0;
  const fee = free ? 0 : askFee(p);
  const wage = wantWage(p);
  const mineList = squad(G.my).filter((x) => !x.loan).sort((a, b) => b.ovr - a.ovr);
  $('#pm-x').innerHTML = `<div class="card" style="margin-top:8px"><div class="row">
   ${free ? '' : `<label style="flex:1 1 150px">Valor (R$ mil)<input id="bf" type="number" min="0" step="10" value="${Math.round(fee / 1000)}" style="width:100%"></label>`}
   <label style="flex:1 1 150px">Salário semanal (R$ mil)<input id="bw" type="number" min="1" step="0.1" value="${(wage / 1000).toFixed(1)}" style="width:100%"></label>
   <label style="flex:0 1 90px">Anos${yearsSelect('by')}</label></div>
   ${free ? '' : `<div class="row" style="margin-top:8px"><label style="flex:1 1 220px">Incluir na troca<select id="bs" style="width:100%"><option value="">Ninguém</option>${mineList.map((x) => `<option value="${x.id}">${esc(x.n)} (${x.pos}, ${x.ovr}) · ${money(value(x))}</option>`).join('')}</select></label></div>`}
   <p class="mut" style="font-size:14px">Caixa: ${money(G.cash)} · Folha: ${money(wageBill())} de ${money(G.wcap)}/sem${free ? '' : ' · Janela ' + (winOpen() ? 'aberta' : 'fechada')}${p.cl && know(p) >= 50 ? ` · Multa rescisória: ${money(p.cl)} (pagando, o clube não pode recusar)` : ''}</p>
   <button class="pri" id="bgo">Enviar proposta</button><p id="bres" style="font-weight:600"></p></div>`;
  btn('#bgo').onclick = () => {
    const f = free ? 0 : Math.round(+inp('#bf').value * 1000);
    const w = Math.round(+inp('#bw').value * 1000);
    const sw = !free && inp('#bs').value ? +inp('#bs').value : undefined;
    if (!(w > 0) || !(f >= 0)) { $('#bres').textContent = 'Preencha valores válidos.'; return; }
    const r = tryBuy(p, f, w, +inp('#by').value, sw);
    if (r.ok) { closeModal(); render(); toast(r.m); return; }
    $('#bres').textContent = r.m;
    if (r.cf != null && $('#bf')) inp('#bf').value = String(Math.round(r.cf / 1000));
    if (r.cw) inp('#bw').value = (r.cw / 1000).toFixed(1);
  };
}

/* ---------- Tática ---------- */
const pitchLines = () => '<svg viewBox="0 0 68 88" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".4"><rect x="2" y="2" width="64" height="84"/><line x1="2" y1="44" x2="66" y2="44"/><circle cx="34" cy="44" r="7"/><rect x="16" y="2" width="36" height="13"/><rect x="16" y="73" width="36" height="13"/><rect x="26" y="2" width="16" height="5"/><rect x="26" y="81" width="16" height="5"/></g></svg>';

export function vTactics() {
  const t = G.teams[G.my];
  // mostra a escalação escolhida pelo usuário, não a ajustada pelo rodízio
  if (!U.LM && t.pref && t.auto && t.xi && t.xi.every((id, k) => id === /** @type {any[]} */ (t.auto)[k])) { t.xi = t.pref.slice(); t.auto = t.xi.slice(); }
  const roles = teamRoles(G.my);
  if (!t.xi || t.xi.length !== 11) fixXI();
  const xi = /** @type {(number|null)[]} */ (t.xi);
  const slots = F[t.form];
  const sel = U.tSel;
  const sq = squad(G.my).sort((a, b) => +xi.includes(b.id) - +xi.includes(a.id) || POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
  const s = strength({ form: t.form, xi, roles, ment: t.ment }, false);
  const si = sel && sel.slot != null ? sel.slot : null;
  const roleBox = si != null ? (() => {
    const pos = slots[si][0];
    const pid = xi[si];
    const p = pid != null ? P(pid) : null;
    return `<div class="card" style="margin-top:12px"><b>Função da vaga ${si + 1} (${PN[/** @type {keyof typeof PN} */ (pos)]})</b><div class="seg" style="margin-top:8px">${rolesOf(pos).map((r) => `<button data-role="${r}" class="${roles[si] === r ? 'on' : ''}">${ROLES[r].n}${p ? ` · ${Math.round(roleRating(p, r) * fitPos(p.pos, pos))}` : ''}</button>`).join('')}</div><p class="mut" style="font-size:13px;margin:8px 0 0">O número é a nota do jogador escalado em cada função. Agora toque num jogador da lista para colocá-lo nesta vaga.</p></div>`;
  })() : '';
  $('#view').innerHTML = `<h2>Tática</h2>
  <div class="tac"><div>
   <div class="pitch">${pitchLines()}${slots.map((sl, i) => {
     const pid = xi[i];
     const p = pid != null ? P(pid) : null;
     const r = roles[i];
     const rr = p ? Math.round(roleRating(p, r) * fitPos(p.pos, sl[0])) : 0;
     return `<button class="slot ${si === i ? 'on' : ''} ${p && (fitPos(p.pos, sl[0]) < 1 || !avail(p)) ? 'warn' : ''}" style="left:${sl[1]}%;top:${sl[2]}%" data-slot="${i}"><b>${ROLES[r].n}</b><span>${p ? esc(short(p.n)) : 'vazio'}</span><i>${p ? rr : ''}</i></button>`;
   }).join('')}</div>
   <p class="mut" style="font-size:14px;text-align:center">Toque numa vaga para escolher a função e depois num jogador da lista para trocar. O número é a nota do jogador naquela função; nome em amarelo: fora de posição ou indisponível.</p>
   ${roleBox}
  </div><div>
   <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Plano de jogo</h3><button id="auto">Escalar melhor time</button></div>
    <p class="mut" style="margin:12px 0 6px">Formação</p><div class="seg">${Object.keys(F).map((k) => `<button data-f="${k}" class="${t.form === k ? 'on' : ''}">${k}</button>`).join('')}</div>
    <p class="mut" style="margin:12px 0 6px">Mentalidade</p><div class="seg">${Object.keys(MN).map((k) => `<button data-m="${k}" class="${t.ment === k ? 'on' : ''}">${MN[/** @type {keyof typeof MN} */ (k)]}</button>`).join('')}</div>
    <p class="mut" style="margin:12px 0 6px">Intensidade dos treinos</p><div class="seg">${Object.keys(TR).map((k) => `<button data-t="${k}" class="${G.train === k ? 'on' : ''}">${TR[/** @type {keyof typeof TR} */ (k)].n}</button>`).join('')}</div>
    <div class="kv"><div>Ataque<b>${s.a.toFixed(0)}</b></div><div>Meio-campo<b>${s.m.toFixed(0)}</b></div><div>Defesa<b>${s.d.toFixed(0)}</b></div></div>
    <p class="mut" style="font-size:14px;margin:0">Laterais ofensivos e pontas cruzam; armadores e volantes construtores criam pelo meio; pontas e meias atacantes driblam. Os cruzamentos procuram quem cabeceia bem, os passes procuram quem finaliza e corre. Ofensiva arrisca mais atrás; pressão alta ganha o meio, mas cansa.</p></div>
   ${instrCard()}
   <div class="plist" style="margin-top:14px">${sq.map((p) => `<button data-p="${p.id}" class="${xi.includes(p.id) ? 'in' : ''} ${sel && sel.pid === p.id ? 'on' : ''}">${posB(p.pos)}<span class="nm">${esc(p.n)} ${stat(p)}</span>${ovrB(p.ovr)}${fitB(p.fit)}</button>`).join('')}</div>
  </div></div>`;

  const put = (/** @type {number} */ i, /** @type {number} */ id) => { const j = xi.indexOf(id); if (j >= 0) xi[j] = xi[i]; xi[i] = id; U.tSel = null; save(); vTactics(); };
  on('[data-slot]', (b) => {
    const i = +(/** @type {string} */ (b.dataset.slot));
    if (sel && sel.pid != null) put(i, sel.pid);
    else { U.tSel = sel && sel.slot === i ? null : { slot: i }; vTactics(); }
  });
  on('[data-p]', (b) => {
    const id = +(/** @type {string} */ (b.dataset.p));
    if (sel && sel.slot != null) put(sel.slot, id);
    else { U.tSel = sel && sel.pid === id ? null : { pid: id }; vTactics(); }
  });
  on('[data-role]', (b) => { if (si == null) return; roles[si] = /** @type {string} */ (b.dataset.role); save(); vTactics(); });
  on('[data-f]', (b) => { t.form = /** @type {string} */ (b.dataset.f); t.roles = undefined; t.xi = assign(/** @type {number[]} */ (xi.filter((x) => x != null)), teamRoles(G.my)); fixXI(); U.tSel = null; save(); vTactics(); });
  on('[data-m]', (b) => { t.ment = /** @type {string} */ (b.dataset.m); save(); vTactics(); });
  on('[data-t]', (b) => { G.train = /** @type {string} */ (b.dataset.t); save(); vTactics(); });
  btn('#auto').onclick = () => { t.xi = bestXI(G.my); U.tSel = null; save(); vTactics(); toast('Melhor time escalado para as funções escolhidas'); };
  bindInstr(vTactics);
}

/* ---------- Tabelas ---------- */
export function vTable() {
  const div = U.tabDiv || myDiv();
  const tb = table(div);
  const sc = Object.values(G.pl).filter((p) => p.t >= 0 && G.teams[p.t].div === div && p.g > 0).sort((a, b) => b.g - a.g || b.as - a.as).slice(0, 12);
  /** @param {number} k */
  const zone = (k) => (div === 'A' ? (k < 6 ? 'var(--win)' : k < 12 ? '#1f6fb2' : k > 15 ? 'var(--loss)' : 'inherit') : k < 4 ? 'var(--win)' : k > 15 ? 'var(--loss)' : 'inherit');
  $('#view').innerHTML = `<h2>Tabelas ${G.season}</h2><div class="seg" style="margin-bottom:12px">${['A', 'B'].map((d) => `<button data-dv="${d}" class="${div === d ? 'on' : ''}">${COMP[/** @type {'A'|'B'} */ (d)]}</button>`).join('')}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
  <div class="card scroll" style="padding:6px"><table class="tbl"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>Forma</th></tr></thead><tbody>
  ${tb.map((r, k) => `<tr class="${r.i === G.my ? 'me' : ''}"><td><b style="color:${zone(k)}">${k + 1}</b></td><td>${badge(r.i, 20)} ${tname(r.i)}</td><td><b>${r.P}</b></td><td>${r.J}</td><td>${r.V}</td><td>${r.E}</td><td>${r.D}</td><td>${r.SG > 0 ? '+' : ''}${r.SG}</td><td>${formH(r.f)}</td></tr>`).join('')}</tbody></table>
  <p class="mut" style="font-size:13px;padding:0 8px">${div === 'A' ? 'Verde: Libertadores (o 7º lugar também entra se o campeão da Copa do Brasil já estiver classificado). Azul: Sul-Americana. Vermelho: rebaixamento.' : 'Verde: acesso à Série A. Vermelho: zona de rebaixamento (no jogo não há Série C, mas a diretoria demite).'}</p></div>
  <div class="card"><h3>Artilharia</h3>${sc.length ? `<table class="tbl">${sc.map((p, k) => `<tr data-pid="${p.id}"><td>${k + 1}</td><td>${esc(p.n)}<div class="mut" style="font-size:13px">${tname(p.t)}</div></td><td class="num" style="font-size:20px;text-align:right">${p.g}</td></tr>`).join('')}</table>` : '<p class="mut">Ninguém marcou ainda.</p>'}</div></div>`;
  on('[data-dv]', (b) => { U.tabDiv = /** @type {string} */ (b.dataset.dv); vTable(); });
  bindPlayers();
}

/* ---------- Jogos ---------- */
export function vFixtures() {
  if (U.fxDate == null) U.fxDate = Math.max(0, G.d - 1);
  U.fxDate = Math.max(0, Math.min(G.cal.length - 1, U.fxDate));
  const c = G.cal[U.fxDate];
  const div = myDiv();
  const fx = c.t === 'L' ? c.fx.filter((f) => f.comp === div) : c.fx;
  const mine = G.cal.map((cd, d) => [d, fxOf(d)]).filter(([, f]) => f);
  $('#view').innerHTML = `<h2>Jogos</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))">
  <div class="card"><div class="row" style="justify-content:space-between"><button id="pr" aria-label="Data anterior">‹</button><h3 style="margin:0;text-align:center;flex:1">${esc(c.label)}</h3><button id="nx" aria-label="Próxima data">›</button></div>
  <table class="tbl" style="margin-top:8px">${fx.map((f) => `<tr class="${f.h === G.my || f.a === G.my ? 'me' : ''}"><td style="text-align:right;white-space:normal">${tname(f.h)} ${badge(f.h, 18)}</td><td class="num" style="text-align:center;font-size:19px;width:70px">${f.done ? f.hg + ' x ' + f.ag : '–'}</td><td style="white-space:normal">${badge(f.a, 18)} ${tname(f.a)}</td></tr>${f.done && f.e && f.e.length ? `<tr class="${f.h === G.my || f.a === G.my ? 'me' : ''}"><td colspan="3" class="mut" style="font-size:13px;white-space:normal;text-align:center">${[...f.e].sort((a, b) => a[2] - b[2]).map(([, id, mi]) => `${esc(short(P(id)?.n || '?'))} ${mi}'`).join(' · ')}</td></tr>` : ''}`).join('') || '<tr><td class="mut">Jogos ainda não sorteados.</td></tr>'}</table></div>
  <div class="card"><h3>Calendário do ${esc(G.teams[G.my].s)}</h3><div style="max-height:560px;overflow:auto"><table class="tbl">${mine.map(([d, f]) => {
    const ff = /** @type {any} */ (f);
    const home = ff.h === G.my;
    const o = home ? ff.a : ff.h;
    let r = '';
    if (ff.done) { const x = resFor(ff, G.my); r = `<span class="form"><i class="f${x.r}">${x.r === 'W' ? 'V' : x.r}</i></span> ${x.gf} x ${x.ga}`; }
    return `<tr class="${d === nextMyDate() ? 'me' : ''}" data-dd="${d}" style="cursor:pointer"><td>${compTag(ff.comp)}</td><td>${badge(o, 18)} ${tname(o)}</td><td class="mut">${ff.neutral ? 'neutro' : home ? 'casa' : 'fora'}</td><td>${r}</td></tr>`;
  }).join('')}</table></div></div></div>`;
  btn('#pr').onclick = () => { U.fxDate = /** @type {number} */ (U.fxDate) - 1; vFixtures(); };
  btn('#nx').onclick = () => { U.fxDate = /** @type {number} */ (U.fxDate) + 1; vFixtures(); };
  on('[data-dd]', (b) => { U.fxDate = +(/** @type {string} */ (b.dataset.dd)); vFixtures(); window.scrollTo(0, 0); });
}

/* ---------- Mercado ---------- */
export function vMarket() {
  const k = U.mkt;
  const org = /** @type {any} */ (k).org || '';
  let list = Object.values(G.pl).filter((p) => p.t !== G.my
    && (!k.pos || p.pos === k.pos) && (!k.min || p.ovr >= +k.min) && (!k.max || value(p) <= +k.max * 1e6)
    && (!k.q || p.n.toLowerCase().includes(k.q.toLowerCase()))
    && (!org || (org === 'L' ? p.t < 0 : p.t >= 0 && G.teams[p.t].div === org)));
  list.sort((a, b) => b.ovr - a.ovr);
  const n = list.length;
  list = list.slice(0, 60);
  const offs = G.offers.filter((o) => P(o.pid) && P(o.pid).t === G.my);
  const open = winOpen();
  $('#view').innerHTML = `<h2>Mercado</h2>
  <p style="margin-top:-6px"><span class="tag" style="background:${open ? 'var(--win)' : 'var(--draw)'}">Janela ${open ? 'aberta' : 'fechada'}</span> <span class="mut">${open ? (G.lp < 3 ? 'Fecha depois da 3ª rodada.' : 'Fecha depois da 22ª rodada.') : 'Abre entre a 18ª e a 22ª rodada. Jogadores livres podem ser contratados a qualquer momento.'} Caixa: ${money(G.cash)}.</span></p>
  ${offs.length ? `<div class="card" style="margin-bottom:14px"><h3>Propostas recebidas</h3>${offs.map((o) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">${o.eu ? '<span class="tag" style="background:#1f3fb2">Europa</span>' : badge(o.from, 22)}<span style="flex:1 1 200px">${o.eu ? esc(o.eu) : tname(o.from)} oferece <b>${money(o.amt)}</b> por ${esc(P(o.pid).n)}</span><button class="pri" data-acc="${o.id}">Aceitar</button><button data-rej="${o.id}">Recusar</button></div>`).join('')}</div>` : ''}
  <div class="card" style="margin-bottom:14px"><h3>Olheiros</h3><p class="mut" style="margin-top:0">Observando ${G.scout.length} de ${scoutSlots()} jogadores${G.scout.length ? ': ' + G.scout.map((id) => esc(P(id)?.n || '')).join(', ') : ''}. Jogadores pouco observados aparecem com o geral em faixa.</p>
   <div class="row"><select id="rp" aria-label="Posição para indicações">${POS.map((p) => `<option value="${p}">${PN[/** @type {keyof typeof PN} */ (p)]}</option>`).join('')}</select><button id="rec">Pedir indicações</button></div></div>
  <div class="card"><div class="row">
   <select id="fp" aria-label="Posição"><option value="">Todas as posições</option>${POS.map((p) => `<option value="${p}" ${k.pos === p ? 'selected' : ''}>${PN[/** @type {keyof typeof PN} */ (p)]}</option>`).join('')}</select>
   <select id="fo" aria-label="Origem"><option value="">Todos</option>${[['A', 'Série A'], ['B', 'Série B'], ['F', 'Exterior'], ['L', 'Livres']].map(([v, l]) => `<option value="${v}" ${org === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
   <input id="fmin" type="number" placeholder="Geral mín." value="${esc(k.min)}" style="width:120px" aria-label="Geral mínimo">
   <input id="fmax" type="number" placeholder="Valor máx. (mi)" value="${esc(k.max)}" style="width:150px" aria-label="Valor máximo em milhões">
   <input id="fq" placeholder="Buscar nome" value="${esc(k.q)}" style="flex:1 1 160px" aria-label="Buscar nome"></div>
  <p class="mut" style="font-size:14px">${n} jogadores encontrados${n > 60 ? ', mostrando os 60 melhores' : ''}.</p>
  <div class="scroll"><table class="tbl"><thead><tr><th>Pos</th><th>Nome</th><th>Idade</th><th>GER</th><th>POT</th><th>Clube</th><th>Valor</th><th>Salário</th></tr></thead><tbody>
  ${list.map((p) => `<tr data-pid="${p.id}"><td>${posB(p.pos)}</td><td><b>${esc(p.n)}</b>${G.scout.includes(p.id) ? ' <span class="tag" style="background:#1f6fb2">Observando</span>' : ''}</td><td>${p.age}</td><td>${ovrF(p)}</td><td>${potTxt(p)}</td><td>${p.t >= 0 ? badge(p.t, 18) + ' ' + esc(G.teams[p.t].s) : '<span class="mut">Livre</span>'}</td><td>${p.t >= 0 ? money(value(p)) : '—'}</td><td>${money(p.w)}</td></tr>`).join('')}</tbody></table></div></div>`;

  const upd = () => {
    U.mkt = /** @type {any} */ ({ pos: inp('#fp').value, org: inp('#fo').value, min: inp('#fmin').value, max: inp('#fmax').value, q: inp('#fq').value, free: false });
    const a = document.activeElement?.id;
    vMarket();
    const el = a && /** @type {HTMLInputElement|null} */ (document.getElementById(a));
    if (el) { el.focus(); if (el.type === 'text') el.setSelectionRange(el.value.length, el.value.length); }
  };
  ['#fp', '#fo', '#fmin', '#fmax', '#fq'].forEach((s) => (/** @type {HTMLElement} */ ($(s)).onchange = upd));
  inp('#fq').oninput = upd;
  btn('#rec').onclick = () => { recommend(inp('#rp').value); save(); toast('Relatório enviado para a caixa de entrada'); shell(); };
  bindPlayers();
  bindOffers();
}

/* ---------- Mensagens ---------- */
export function vInbox() {
  $('#view').innerHTML = `<h2>Mensagens</h2><div class="card">${G.inbox.map((m) => {
    const o = m.o && m.o.offer ? G.offers.find((x) => x.id === m.o.offer) : null;
    return `<div class="msg ${m.rd ? '' : 'new'}"><b>${esc(m.t)}</b><div class="mut" style="font-size:13px">Temporada ${m.s} · ${G.cal[m.d] && m.s === G.season ? esc(G.cal[m.d].label) : `rodada ${Math.min((m.lp || 0) + 1, ROUNDS)}`}</div><p style="margin:4px 0">${esc(m.b)}</p>${o ? `<div class="row"><button class="pri" data-acc="${o.id}">Aceitar proposta</button><button data-rej="${o.id}">Recusar</button></div>` : ''}</div>`;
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
  const lvl = G.scoutLvl;
  const nextCost = SCOUT_COST[lvl + 1];
  $('#view').innerHTML = `<h2>${esc(t.n)}</h2><div class="grid">
  <div class="card"><h3>Finanças</h3><div class="kv" style="margin-top:0"><div>Caixa<b>${money(G.cash)}</b></div><div>Folha semanal<b>${money(wageBill())}</b></div><div>Teto salarial<b>${money(G.wcap)}</b></div><div>Reputação<b>${t.rep}</b></div></div>
   <p class="mut" style="font-size:14px;margin:0 0 6px">Receitas e despesas das últimas rodadas</p>
   ${fin.length ? fin.map((f) => `<div class="row" style="gap:6px;margin:4px 0;flex-wrap:nowrap"><span class="mut" style="width:32px;font-size:13px">${f.lp ? `R${f.lp}` : 'Est'}</span><div style="flex:1"><div class="bar"><i style="width:${(f.i / mx) * 100}%;background:var(--win)"></i></div><div class="bar" style="margin-top:2px"><i style="width:${(f.o / mx) * 100}%;background:var(--loss)"></i></div></div><span style="font-size:13px;width:74px;text-align:right">${money(f.i - f.o)}</span></div>`).join('') : '<p class="mut">Sem movimentação ainda.</p>'}
   <p class="mut" style="font-size:13px">Comissão técnica: ${money(staffBill())}/sem. Verde: TV, patrocínio e bilheteria (dependem da torcida). Vermelho: salários. Premiações de copas e transferências entram direto no caixa.</p></div>
  <div class="card"><h3>Diretoria</h3><p style="margin-top:0">Objetivo: <b>${tgtText()}</b></p><div class="row"><span>Confiança</span><b class="num" style="font-size:22px">${G.conf}%</b></div><div class="bar" style="height:10px"><i style="width:${G.conf}%;background:${confColor(G.conf)}"></i></div>
   <h3 style="margin-top:18px">Departamento de olheiros</h3><p class="mut" style="margin-top:0">Nível ${lvl + 1} de 3: observa ${SCOUT_SLOTS[lvl]} jogadores por vez.</p>${nextCost ? `<button id="scup">Melhorar para o nível ${lvl + 2} (${money(nextCost)})</button>` : '<p class="mut">Departamento no nível máximo.</p>'}</div>
  <div class="card"><h3>Histórico</h3>${G.hist.length ? `<table class="tbl">${G.hist.map((h) => `<tr><td>${h.s}</td><td>${esc(G.teams[h.club]?.s || '')}</td><td>${h.pos}º ${COMP[/** @type {'A'|'B'} */ (h.div)] || ''}</td><td class="mut">${h.cups && h.cups.length ? 'Campeão: ' + esc(h.cups.join(', ')) : ''}</td></tr>`).join('')}</table>` : '<p class="mut">Primeira temporada no cargo.</p>'}
   ${G.news.length ? `<h3 style="margin-top:18px">Mercado da bola</h3><ul style="padding-left:18px;margin:0;font-size:14px">${G.news.slice(0, 8).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
  ${staffCard()}
  <div class="card"><h3>Save e dados</h3><p style="margin-top:0" class="mut">O jogo salva sozinho neste navegador. Exporte o save para guardar uma cópia ou continuar em outro aparelho (a importação fica na tela inicial). A base de dados exportada serve para começar carreiras novas com os elencos e as notas atuais, inclusive o que você mudou no Editor.</p>
   <div class="row"><button id="exp">Exportar save</button><button id="expd">Exportar base de dados</button></div>
   <h3 style="margin-top:18px">Carreira</h3><p class="mut" style="margin-top:0">Técnico: ${esc(G.mgr)}</p><button id="new">Começar nova carreira</button><div id="newx"></div></div></div>`;
  bindStaff();
  btn('#exp').onclick = () => { exportSave(); toast('Save exportado'); };
  btn('#expd').onclick = () => { download(exportDataset(), `prancheta-base-${G.season}.json`); toast('Base de dados exportada'); };
  if ($('#scup')) btn('#scup').onclick = () => {
    if (G.cash < nextCost) { toast('Caixa insuficiente'); return; }
    G.cash -= nextCost; G.scoutLvl++; save(); toast('Departamento de olheiros melhorado'); render();
  };
  btn('#new').onclick = () => {
    $('#newx').innerHTML = '<p>A carreira atual será apagada deste navegador. Exporte o save antes se quiser guardá-la.</p><button class="pri" id="nok">Sim, começar do zero</button>';
    btn('#nok').onclick = () => { clearSave(); setG(null); render(); };
  };
}
