// Partida ao vivo: campo 2D, placar, narração, estatísticas e substituições.
import { G, P, seasonOver } from '../core/state.js';
import { MN } from '../core/constants.js';
import { $, $$, esc, short } from '../core/util.js';
import { step, doSub } from '../core/engine.js';
import { advanceToMyMatch, myMatch, finishMyDate, aggInfo } from '../core/career.js';
import { postPress, answerPost } from '../core/people.js';
import { U, badge, posB, fitB, modal, closeModal, render, compTag } from './common.js';
import { showSeasonEnd, showFired } from './season.js';
import { Pitch2D } from './pitch2d.js';

const SPEED = [0, 380, 170, 60];
const LBL = { goal: 'GOL', yel: 'Amarelo', red: 'Vermelho', sub: 'Troca', inj: 'Lesão' };
/** @type {Pitch2D|null} */
let pitch = null;

/** Joga a próxima partida do usuário (ao vivo ou simulada). @param {boolean} [quick] */
export function startMatch(quick) {
  const skipped = advanceToMyMatch();
  if (G.fired) { render(); showFired(); return; }
  if (seasonOver()) { render(); showSeasonEnd(); return; }
  const m = myMatch();
  if (!m) { render(); return; }
  m.skipped = skipped;
  U.LM = m;
  U.mSel = null;
  const me = m.sides.find((/** @type {any} */ s) => s.tid === G.my);
  if (me.ch.length) m.ev.push({ min: 0, k: 'inj', tx: `Ajuste automático na escalação: ${me.ch.map((/** @type {any} */ p) => p.n).join(', ')} não ${me.ch.length > 1 ? 'podiam' : 'podia'} jogar.` });
  m.ev.push({ min: 0, k: 'ko', tx: `Rola a bola para ${G.teams[m.fx.h].n} x ${G.teams[m.fx.a].n}!` });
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
  if (pitch) pitch.minute(out);
  if (out.some((/** @type {any} */ e) => e.k === 'ht')) m.paused = true;
  if (m.end) clearInterval(U.timer);
  updMatch();
}

export function vMatch() {
  const m = U.LM;
  if (!m) { U.view = 'home'; render(); return; }
  const [A, B] = m.sides;
  const agg = aggInfo(m.fx);
  $('#view').innerHTML = `<div class="row" style="margin-bottom:8px">${compTag(m.fx.comp)}<span class="mut">${esc(G.cal[G.d].label)}${agg ? ` · ida: ${G.teams[m.fx.a].s} ${agg[1]} x ${agg[0]} ${G.teams[m.fx.h].s}` : ''}${m.fx.neutral ? ' · campo neutro' : ''}</span></div>
  <section class="sb"><div>${badge(A.tid, 56)}<div class="nm">${esc(G.teams[A.tid].n)}</div><div id="scA" class="scl"></div></div><div><div class="sc" id="sc"></div><div class="mn" id="mn"></div></div><div>${badge(B.tid, 56)}<div class="nm">${esc(G.teams[B.tid].n)}</div><div id="scB" class="scl"></div></div></section>
  <div class="row" style="margin-top:12px" id="mctl"></div>
  <div id="p2wrap" style="margin-top:12px;${U.show2d ? '' : 'display:none'}"><canvas id="p2" style="width:100%;border-radius:14px;display:block" aria-label="Campo com a posição dos jogadores"></canvas></div>
  <div class="mgrid"><div class="card"><h3>Lance a lance</h3><ol id="feed"></ol></div>
   <div class="card"><h3>Estatísticas</h3><div id="mst"></div><h3 style="margin-top:16px">Seu time</h3><div class="seg" id="mmen"></div><p class="mut" id="msub" style="font-size:14px"></p><div class="xi" id="mxi"></div><p class="mut" style="margin:10px 0 4px">Banco</p><div class="xi" id="mbn"></div></div></div>`;
  if (pitch) pitch.stop();
  pitch = U.show2d ? new Pitch2D(/** @type {HTMLCanvasElement} */ ($('#p2')), m) : null;
  updMatch();
}

function updMatch() {
  const m = U.LM;
  if (!m || U.view !== 'match' || !$('#sc')) return;
  const [A, B] = m.sides;
  $('#sc').textContent = `${A.g} – ${B.g}`;
  $('#mn').textContent = m.end ? 'Encerrado' : m.min === 0 ? 'Pré-jogo' : (m.min > 90 ? `90+${m.min - 90}'` : m.min + "'") + (m.paused ? ' · pausado' : '');
  const scl = (/** @type {any} */ sd) => sd.sc.map((/** @type {number[]} */ [id, mi]) => `${esc(short(P(id)?.n || '?'))} ${mi}'`).join(', ');
  $('#scA').innerHTML = scl(A);
  $('#scB').innerHTML = scl(B);

  $('#mctl').innerHTML = (m.end
    ? '<button class="pri" id="fin">Encerrar e ver a rodada</button>'
    : `<button class="pri" id="pp">${m.paused ? 'Continuar' : 'Pausar'}</button>${[1, 2, 3].map((s) => `<button data-sp="${s}" class="${U.spd === s ? 'on' : ''}">${['', '1x', '2x', '4x'][s]}</button>`).join('')}<button id="skip">Ir para o fim</button>`)
    + `<button id="t2d">${U.show2d ? 'Esconder campo' : 'Mostrar campo'}</button>`;
  /** @type {HTMLElement} */ ($('#t2d')).onclick = () => { U.show2d = !U.show2d; vMatch(); };
  if (m.end) /** @type {HTMLElement} */ ($('#fin')).onclick = () => endMatch();
  else {
    /** @type {HTMLElement} */ ($('#pp')).onclick = () => { m.paused = !m.paused; updMatch(); };
    $$('[data-sp]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { U.spd = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.sp)); run(); updMatch(); }));
    /** @type {HTMLElement} */ ($('#skip')).onclick = () => { m.paused = false; while (!m.end) step(m); clearInterval(U.timer); updMatch(); };
  }

  $('#feed').innerHTML = m.ev.slice(-60).reverse().map((/** @type {any} */ e) => `<li class="${e.k === 'goal' ? 'goal' : ''}"><span class="m">${e.min ? e.min + "'" : ''}</span><span>${LBL[/** @type {keyof typeof LBL} */ (e.k)] ? `<span class="k ${e.k}">${LBL[/** @type {keyof typeof LBL} */ (e.k)]}</span>` : ''}${esc(e.tx)}</span></li>`).join('');

  const tp = m.poss[0] + m.poss[1] || 1;
  const pa = Math.round((m.poss[0] / tp) * 100);
  const row = (/** @type {string} */ l, /** @type {number} */ a, /** @type {number} */ b) => { const t = a + b || 1; return `<div class="mut" style="font-size:13px;text-align:center">${l}</div><div class="st"><span>${a}</span><div class="bar"><i style="width:${(a / t) * 100}%;background:${esc(G.teams[A.tid].c1 === '#ffffff' ? G.teams[A.tid].c2 : G.teams[A.tid].c1)}"></i></div><span>${b}</span></div>`; };
  $('#mst').innerHTML = row('Posse de bola (%)', m.min ? pa : 50, m.min ? 100 - pa : 50) + row('Finalizações', A.sh, B.sh) + row('No alvo', A.ot, B.ot);

  const me = m.sides.find((/** @type {any} */ s) => s.tid === G.my);
  $('#mmen').innerHTML = Object.keys(MN).map((k) => `<button data-mm="${k}" class="${me.ment === k ? 'on' : ''}">${MN[/** @type {keyof typeof MN} */ (k)]}</button>`).join('');
  $$('[data-mm]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    me.ment = /** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.mm);
    m.ev.push({ min: m.min, k: 'ko', tx: `O técnico muda a postura do ${G.teams[G.my].s}: ${MN[/** @type {keyof typeof MN} */ (me.ment)].toLowerCase()}.` });
    updMatch();
  }));
  $('#msub').textContent = m.end ? '' : `Substituições: ${me.subs}/5. Toque num titular e depois num reserva para trocar.`;
  $('#mxi').innerHTML = me.xi.map((/** @type {number|null} */ id, /** @type {number} */ k) => {
    const p = id == null ? null : P(id);
    return `<button data-mx="${k}" class="${U.mSel === k ? 'on' : ''}" ${!p || m.end ? 'disabled' : ''}>${posB(p ? p.pos : '—')}<span>${p ? esc(p.n) + (me.yel[id] ? ' <span class="k yel">A</span>' : '') : '<i class="mut">expulso / vazio</i>'}</span>${p ? fitB(p.fit) : ''}</button>`;
  }).join('');
  $('#mbn').innerHTML = me.bench.map((/** @type {number} */ id) => {
    const p = P(id);
    return `<button data-mb="${id}" ${m.end || me.subs >= 5 || U.mSel == null ? 'disabled' : ''}>${posB(p.pos)}<span>${esc(p.n)} · ${p.ovr}</span>${fitB(p.fit)}</button>`;
  }).join('') || '<p class="mut">Sem reservas.</p>';
  $$('[data-mx]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { const k = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.mx)); U.mSel = U.mSel === k ? null : k; updMatch(); }));
  $$('[data-mb]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    if (U.mSel == null || me.subs >= 5) return;
    doSub(m, me, U.mSel, +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.mb)), m.ev, m.sides.indexOf(me));
    U.mSel = null;
    updMatch();
  }));
}

function endMatch() {
  clearInterval(U.timer);
  U.timer = null;
  if (pitch) { pitch.stop(); pitch = null; }
  const m = U.LM;
  const label = G.cal[G.d].label;
  const c = G.cal[G.d];
  const { d, res, fired } = finishMyDate(m);
  U.LM = null;
  U.view = 'home';
  render();
  if (fired) { showFired(); return; }
  const mm = m.fx.mm != null ? P(m.fx.mm) : null;
  const news = G.inbox.filter((x) => x.d === d && x.s === G.season).map((x) => `<li>${esc(x.t)}</li>`).join('');
  const other = c.t === 'L'
    ? c.fx.filter((f) => f.comp === m.fx.comp)
    : c.fx.filter((f) => f.comp === m.fx.comp);
  const pq = postPress(res);
  const skipped = m.skipped && m.skipped.length ? `<p class="mut" style="font-size:14px">Antes deste jogo foram disputadas: ${m.skipped.map(esc).join('; ')}.</p>` : '';
  modal(`<h2>${esc(label)}</h2>${skipped}<p style="margin-top:0"><b>${res === 'W' ? 'Vitória!' : res === 'E' ? 'Empate.' : 'Derrota.'}</b> ${mm ? `Melhor em campo: ${esc(mm.n)} (${esc(G.teams[mm.t]?.s || '')}).` : ''}</p>
   ${news ? `<ul style="margin:0 0 10px;padding-left:20px">${news}</ul>` : ''}
   <div style="max-height:260px;overflow:auto"><table class="tbl">${other.map((f) => `<tr class="${f.h === G.my || f.a === G.my ? 'me' : ''}"><td style="text-align:right;white-space:normal">${esc(G.teams[f.h].n)}</td><td class="num" style="text-align:center;font-size:19px">${f.hg} x ${f.ag}</td><td style="white-space:normal">${esc(G.teams[f.a].n)}</td></tr>`).join('')}</table></div>
   <div class="card" style="margin-top:12px"><b>Coletiva pós-jogo</b><p style="margin:4px 0 8px">${esc(pq.q)}</p><div class="seg" id="pq">${pq.a.map((a, i) => `<button data-pa="${i}">${esc(a.t)}</button>`).join('')}</div><p id="pqr" class="mut" style="margin:8px 0 0"></p></div>
   <div class="row" style="margin-top:14px"><button class="pri" id="cls">Continuar</button></div>`);
  $$('[data-pa]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    $('#pqr').textContent = answerPost(pq, +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.pa)));
    $$('[data-pa]').forEach((x) => { /** @type {HTMLButtonElement} */ (x).disabled = true; });
  }));
  /** @type {HTMLElement} */ ($('#cls')).onclick = () => { closeModal(); advanceToMyMatch(); render(); if (G.fired) showFired(); else if (seasonOver()) showSeasonEnd(); };
}
