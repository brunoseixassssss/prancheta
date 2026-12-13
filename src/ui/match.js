// Partida ao vivo: placar, narração, estatísticas e substituições.
import { G, P, myFx } from '../core/state.js';
import { F, MN } from '../core/constants.js';
import { $, $$, esc, short } from '../core/util.js';
import { newMatch, step, doSub } from '../core/engine.js';
import { finishRound, seasonOver } from '../core/career.js';
import { U, badge, posB, fitB, modal, closeModal, render } from './common.js';
import { showSeasonEnd, showFired } from './season.js';

const SPEED = [0, 380, 170, 60];
const LBL = { goal: 'GOL', yel: 'Amarelo', red: 'Vermelho', sub: 'Troca', inj: 'Lesão' };

export function startMatch(quick) {
  const f = myFx(G.r);
  if (!f) return;
  const m = (U.LM = newMatch(f));
  U.mSel = null;
  const me = m.sides.find((s) => s.tid === G.my);
  if (me.ch.length) m.ev.push({ min: 0, k: 'inj', tx: `Ajuste automático na escalação: ${me.ch.map((p) => p.n).join(', ')} não ${me.ch.length > 1 ? 'podiam' : 'podia'} jogar.` });
  m.ev.push({ min: 0, k: 'ko', tx: `Rola a bola para ${G.teams[f.h].n} x ${G.teams[f.a].n}!` });
  if (quick) {
    m.auto = true;
    while (!m.end) step(m);
    endMatch();
    return;
  }
  U.view = 'match';
  render();
  run();
}

function run() {
  clearInterval(U.timer);
  U.timer = setInterval(tick, SPEED[U.spd]);
}

function tick() {
  const m = U.LM;
  if (!m || m.paused || m.end) return;
  const out = step(m);
  if (out.some((e) => e.k === 'ht')) m.paused = true;
  if (m.end) clearInterval(U.timer);
  updMatch();
}

export function vMatch() {
  const m = U.LM;
  if (!m) { U.view = 'home'; render(); return; }
  const [A, B] = m.sides;
  $('#view').innerHTML = `<section class="sb"><div>${badge(A.tid, 56)}<div class="nm">${esc(G.teams[A.tid].n)}</div><div id="scA" class="scl"></div></div><div><div class="sc" id="sc"></div><div class="mn" id="mn"></div></div><div>${badge(B.tid, 56)}<div class="nm">${esc(G.teams[B.tid].n)}</div><div id="scB" class="scl"></div></div></section>
  <div class="row" style="margin-top:12px" id="mctl"></div>
  <div class="mgrid"><div class="card"><h3>Lance a lance</h3><ol id="feed"></ol></div>
   <div class="card"><h3>Estatísticas</h3><div id="mst"></div><h3 style="margin-top:16px">Seu time</h3><div class="seg" id="mmen"></div><p class="mut" id="msub" style="font-size:14px"></p><div class="xi" id="mxi"></div><p class="mut" style="margin:10px 0 4px">Banco</p><div class="xi" id="mbn"></div></div></div>`;
  updMatch();
}

function updMatch() {
  const m = U.LM;
  if (!m || U.view !== 'match' || !$('#sc')) return;
  const [A, B] = m.sides;
  $('#sc').textContent = `${A.g} – ${B.g}`;
  $('#mn').textContent = m.end ? 'Encerrado' : m.min === 0 ? 'Pré-jogo' : (m.min > 90 ? `90+${m.min - 90}'` : m.min + "'") + (m.paused ? ' · pausado' : '');
  const scl = (sd) => sd.sc.map(([id, mi]) => `${esc(short(P(id)?.n || '?'))} ${mi}'`).join(', ');
  $('#scA').innerHTML = scl(A);
  $('#scB').innerHTML = scl(B);

  $('#mctl').innerHTML = m.end
    ? '<button class="pri" id="fin">Encerrar e ver a rodada</button>'
    : `<button class="pri" id="pp">${m.paused ? 'Continuar' : 'Pausar'}</button>${[1, 2, 3].map((s) => `<button data-sp="${s}" class="${U.spd === s ? 'on' : ''}">${['', '1x', '2x', '4x'][s]}</button>`).join('')}<button id="skip">Ir para o fim</button>`;
  if (m.end) $('#fin').onclick = () => endMatch();
  else {
    $('#pp').onclick = () => { m.paused = !m.paused; updMatch(); };
    $$('[data-sp]').forEach((b) => (b.onclick = () => { U.spd = +b.dataset.sp; run(); updMatch(); }));
    $('#skip').onclick = () => { m.paused = false; while (!m.end) step(m); clearInterval(U.timer); updMatch(); };
  }

  $('#feed').innerHTML = m.ev.slice(-60).reverse().map((e) => `<li class="${e.k === 'goal' ? 'goal' : ''}"><span class="m">${e.min ? e.min + "'" : ''}</span><span>${LBL[e.k] ? `<span class="k ${e.k}">${LBL[e.k]}</span>` : ''}${esc(e.tx)}</span></li>`).join('');

  const tp = m.poss[0] + m.poss[1] || 1;
  const pa = Math.round((m.poss[0] / tp) * 100);
  const row = (l, a, b) => { const t = a + b || 1; return `<div class="mut" style="font-size:13px;text-align:center">${l}</div><div class="st"><span>${a}</span><div class="bar"><i style="width:${(a / t) * 100}%;background:${esc(G.teams[A.tid].c1)}"></i></div><span>${b}</span></div>`; };
  $('#mst').innerHTML = row('Posse de bola (%)', m.min ? pa : 50, m.min ? 100 - pa : 50) + row('Finalizações', A.sh, B.sh) + row('No alvo', A.ot, B.ot);

  const me = m.sides.find((s) => s.tid === G.my);
  const slots = F[me.form];
  $('#mmen').innerHTML = Object.keys(MN).map((k) => `<button data-mm="${k}" class="${me.ment === k ? 'on' : ''}">${MN[k]}</button>`).join('');
  $$('[data-mm]').forEach((b) => (b.onclick = () => {
    me.ment = b.dataset.mm;
    m.ev.push({ min: m.min, k: 'ko', tx: `O técnico muda a postura do ${G.teams[G.my].s}: ${MN[me.ment].toLowerCase()}.` });
    updMatch();
  }));
  $('#msub').textContent = m.end ? '' : `Substituições: ${me.subs}/5. Toque num titular e depois num reserva para trocar.`;
  $('#mxi').innerHTML = me.xi.map((id, k) => {
    const p = P(id);
    return `<button data-mx="${k}" class="${U.mSel === k ? 'on' : ''}" ${!p || m.end ? 'disabled' : ''}>${posB(slots[k][0])}<span>${p ? esc(p.n) + (me.yel[id] ? ' <span class="k yel">A</span>' : '') : '<i class="mut">expulso / vazio</i>'}</span>${p ? fitB(p.fit) : ''}</button>`;
  }).join('');
  $('#mbn').innerHTML = me.bench.map((id) => {
    const p = P(id);
    return `<button data-mb="${id}" ${m.end || me.subs >= 5 || U.mSel == null ? 'disabled' : ''}>${posB(p.pos)}<span>${esc(p.n)} · ${p.ovr}</span>${fitB(p.fit)}</button>`;
  }).join('') || '<p class="mut">Sem reservas.</p>';
  $$('[data-mx]').forEach((b) => (b.onclick = () => { const k = +b.dataset.mx; U.mSel = U.mSel === k ? null : k; updMatch(); }));
  $$('[data-mb]').forEach((b) => (b.onclick = () => {
    if (U.mSel == null || me.subs >= 5) return;
    doSub(m, me, U.mSel, +b.dataset.mb, m.ev, m.sides.indexOf(me));
    U.mSel = null;
    updMatch();
  }));
}

function endMatch() {
  clearInterval(U.timer);
  U.timer = null;
  const m = U.LM;
  const { r, res, fired } = finishRound(m);
  U.LM = null;
  U.view = 'home';
  render();
  if (fired) { showFired(); return; }
  const mm = m.fx.mm != null ? P(m.fx.mm) : null;
  modal(`<h2>Rodada ${r + 1}</h2><p style="margin-top:0">${res === 'W' ? 'Vitória!' : res === 'E' ? 'Empate.' : 'Derrota.'} ${mm ? `Melhor em campo: ${esc(mm.n)} (${esc(G.teams[mm.t]?.s || '')}).` : ''}</p>
   <table class="tbl">${G.fx[r].map((f) => `<tr class="${f.h === G.my || f.a === G.my ? 'me' : ''}"><td style="text-align:right;white-space:normal">${esc(G.teams[f.h].n)}</td><td class="num" style="text-align:center;font-size:19px">${f.hg} x ${f.ag}</td><td style="white-space:normal">${esc(G.teams[f.a].n)}</td></tr>`).join('')}</table>
   <div class="row" style="margin-top:14px"><button class="pri" id="cls">Continuar</button></div>`);
  $('#cls').onclick = () => { closeModal(); if (seasonOver()) showSeasonEnd(); };
}
