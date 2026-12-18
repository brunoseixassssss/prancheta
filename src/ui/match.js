// Partida ao vivo: túnel pré-jogo, campo 2D, placar, linha de pressão, narração (texto, voz e rádio),
// som de estádio, replays dos gols, estatísticas e substituições.
import { G, P, seasonOver } from '../core/state.js';
import { MN, ROLES } from '../core/constants.js';
import { $, $$, esc, short } from '../core/util.js';
import { step, doSub, strength } from '../core/engine.js';
import { advanceToMyMatch, myMatch, finishMyDate, aggInfo } from '../core/career.js';
import { postPress, answerPost } from '../core/people.js';
import { U, badge, posB, fitB, modal, closeModal, render, compTag } from './common.js';
import { showSeasonEnd, showFired } from './season.js';
import { Pitch2D, playReplay } from './pitch2d.js';
import { kits, shirt } from './crest.js';
import { AU, savePrefs, crowdStart, crowdStop, crowdMood, whistle, roar, say, hush, radioLine, canSpeak } from './audio.js';

const SPEED = [0, 380, 170, 60];
const LBL = { goal: 'GOL', yel: 'Amarelo', red: 'Vermelho', sub: 'Troca', inj: 'Lesão', var: 'VAR', pen: 'Pênalti' };
const WEATHER = { sol: 'Sol', nublado: 'Nublado', chuva: 'Chuva' };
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
  if (G.rested && G.rested.length) m.ev.push({ min: 0, k: 'ko', tx: `Rodízio automático: ${G.rested.join(', ')} ${G.rested.length > 1 ? 'começam' : 'começa'} no banco para recuperar o fôlego.` });
  m.ev.push({ min: 0, k: 'ko', tx: `Rola a bola para ${G.teams[m.fx.h].n} x ${G.teams[m.fx.a].n}!` });
  if (quick) {
    m.auto = true;
    while (!m.end) step(m);
    endMatch();
    return;
  }
  tunnel(m);
}

/* ---------- túnel ---------- */
/** @param {any} m */
function tunnel(m) {
  const [A, B] = m.sides;
  const ks = kits(G.teams[A.tid], G.teams[B.tid]);
  const sa = strength(A, !m.fx.neutral, m), sb = strength(B, false, m);
  const tot = (/** @type {any} */ s) => (s.a + s.m + s.d) / 3;
  const pa = Math.round(100 / (1 + Math.exp(-(tot(sa) - tot(sb)) / 4)));
  /** @param {any} sd @param {number} i */
  const card = (sd, i) => `<div class="tun-side"><div class="row" style="gap:8px">${badge(sd.tid, 34)}<b class="num" style="font-size:20px">${esc(G.teams[sd.tid].n)}</b></div><div class="mut" style="font-size:13px">${esc(sd.form)}${ks[i].alt ? ' · uniforme reserva' : ''}</div>
    <div class="tun-xi">${sd.xi.map((/** @type {number|null} */ id, /** @type {number} */ k) => { const p = id == null ? null : P(id); return p ? `<div>${shirt(ks[i], 30, String(k + 1))}<span>${esc(short(p.n))}<small>${ROLES[sd.roles[k]].n} · ${p.ovr}</small></span></div>` : ''; }).join('')}</div></div>`;
  // duelo: o perigo deles contra quem marca, e o nosso craque contra o melhor defensor deles
  const ui = A.tid === G.my ? 0 : 1;
  const us = m.sides[ui], op = m.sides[1 - ui];
  const pl = (/** @type {any} */ sd, /** @type {string[]} */ pos) => sd.xi.filter((/** @type {any} */ x) => x != null).map(P).filter((/** @type {any} */ p) => pos.includes(p.pos));
  const theirStar = pl(op, ['ATA', 'MEI']).sort((/** @type {any} */ a, /** @type {any} */ b) => b.ovr - a.ovr)[0];
  const ourDef = m.mark ? P(m.mark.m) : pl(us, ['ZAG', 'VOL']).sort((/** @type {any} */ a, /** @type {any} */ b) => b.a.mar - a.a.mar)[0];
  const ourStar = pl(us, ['ATA', 'MEI']).sort((/** @type {any} */ a, /** @type {any} */ b) => b.ovr - a.ovr)[0];
  const theirDef = pl(op, ['ZAG']).sort((/** @type {any} */ a, /** @type {any} */ b) => b.a.mar + b.a.des - a.a.mar - a.a.des)[0];
  const duel = (/** @type {any} */ x, /** @type {any} */ y, /** @type {string} */ t) => x && y ? `<div class="duel"><span class="mut" style="font-size:12px">${t}</span><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(short(x.n))}</b><span class="num">${x.a.fin + x.a.dri + x.a.vel} × ${y.a.mar + y.a.des + y.a.vel}</span><b>${esc(short(y.n))}</b></div><div class="mut" style="font-size:12px;display:flex;justify-content:space-between"><span>finaliz. + drible + vel.</span><span>marcação + desarme + vel.</span></div></div>` : '';
  modal(`<div class="tunnel"><div class="tun-head"><span class="mut">${esc(G.cal[G.d].label)}</span><h2 style="margin:4px 0">${esc(G.teams[A.tid].s)} × ${esc(G.teams[B.tid].s)}</h2>
   <div class="amb">${m.night ? '🌙 Noite, refletores acesos' : '☀️ Jogo de dia'} · ${WEATHER[/** @type {'sol'} */ (m.weather)]}${m.weather === 'chuva' ? ' (gramado pesado: bola longa ganha força, drible perde)' : ''} · ${m.att.toLocaleString('pt-BR')} torcedores (${Math.round((m.att / m.cap) * 100)}%)${m.derby ? ' · <b>CLÁSSICO</b>' : ''}</div></div>
   <div class="prob"><span>${pa}%</span><div class="bar" style="height:10px;flex:1"><i style="width:${pa}%;background:${esc(ks[0].c1 === '#ffffff' ? ks[0].c2 : ks[0].c1)}"></i></div><span>${100 - pa}%</span></div>
   <p class="mut" style="font-size:12px;margin:2px 0 10px;text-align:center">Favoritismo estimado pela força dos onze em campo</p>
   <div class="tun-grid">${card(A, 0)}${card(B, 1)}</div>
   ${duel(theirStar, ourDef, 'Duelo da partida: o perigo deles contra o seu marcador')}${duel(ourStar, theirDef, 'O seu craque contra a melhor defesa deles')}
   <div class="row" style="margin-top:12px">${audioToggles()}</div>
   <div class="row" style="margin-top:12px"><button class="pri" id="go" style="font-size:18px">Entrar em campo</button><button id="back">Voltar</button></div></div>`, { locked: true });
  bindAudio(() => tunnel(m));
  /** @type {HTMLElement} */ ($('#go')).onclick = () => { closeModal(); U.view = 'match'; render(); crowdStart(m.att / m.cap); whistle(1); run(); };
  /** @type {HTMLElement} */ ($('#back')).onclick = () => { closeModal(); U.LM = null; render(); };
}

function audioToggles() {
  return `<button data-au="som" class="${AU.som ? 'on' : ''}" aria-pressed="${AU.som}" title="Som do estádio">${AU.som ? '🔊' : '🔈'}<span class="tl"> Som do estádio</span></button>${canSpeak() ? `<button data-au="voz" class="${AU.voz ? 'on' : ''}" aria-pressed="${AU.voz}" title="Narração falada">🎙<span class="tl"> Narração falada</span></button><button data-au="radio" class="${AU.radio ? 'on' : ''}" aria-pressed="${AU.radio}" title="Modo rádio">📻<span class="tl"> Modo rádio</span></button>` : ''}`;
}
/** @param {()=>void} redraw */
function bindAudio(redraw) {
  $$('[data-au]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    const k = /** @type {'som'|'voz'|'radio'} */ (/** @type {HTMLElement} */ (b).dataset.au);
    AU[k] = !AU[k];
    if (k === 'radio' && AU.radio) AU.voz = true;
    savePrefs();
    if (k === 'som') { if (AU.som && U.LM && U.view === 'match') crowdStart(U.LM.att / U.LM.cap); else crowdStop(); }
    if (k === 'voz' && !AU.voz) hush();
    redraw();
  }));
}

function run() {
  clearInterval(U.timer);
  U.timer = setInterval(tick, SPEED[U.spd] * (AU.radio ? 1.6 : 1));
}

function tick() {
  const m = U.LM;
  if (!m || m.paused || m.end) return;
  const out = step(m);
  if (pitch) pitch.minute(out);
  sound(m, out);
  if (out.some((/** @type {any} */ e) => e.k === 'ht')) { m.paused = true; whistle(2); }
  if (m.end) { clearInterval(U.timer); whistle(3); setTimeout(crowdStop, 2500); }
  updMatch();
}

/** Som e narração dos lances do minuto. @param {any} m @param {any[]} out */
function sound(m, out) {
  const v = m.mom.slice(-4).reduce((s, x) => s + x, 0) / 4;
  crowdMood(v, m.att / m.cap);
  for (const e of out) {
    const team = e.s != null ? G.teams[m.sides[e.s].tid].n : '';
    if (e.k === 'goal') {
      roar('gol', e.s === 0 && !m.fx.neutral);
      say(radioLine(e, team), { urgent: true, excited: true });
    } else if (e.k === 'save' || e.k === 'miss') {
      roar('uh');
      if (AU.radio) say(e.tx);
    } else if (['var', 'pen', 'red'].includes(e.k)) say(e.tx, { urgent: e.k !== 'red' });
    else if (AU.radio && ['yel', 'sub', 'inj', 'ht', 'end'].includes(e.k)) say(e.tx);
  }
}

export function vMatch() {
  const m = U.LM;
  if (!m) { U.view = 'home'; render(); return; }
  const [A, B] = m.sides;
  const agg = aggInfo(m.fx);
  const radio = AU.radio;
  $('#view').innerHTML = `<div class="row" style="margin-bottom:8px">${compTag(m.fx.comp)}<span class="mut">${esc(G.cal[G.d].label)}${agg ? ` · ida: ${G.teams[m.fx.a].s} ${agg[1]} x ${agg[0]} ${G.teams[m.fx.h].s}` : ''}${m.fx.neutral ? ' · campo neutro' : ''} · ${m.night ? 'noite' : 'dia'}, ${WEATHER[/** @type {'sol'} */ (m.weather)].toLowerCase()} · ${m.att.toLocaleString('pt-BR')} torcedores</span></div>
  <section class="sb ${m.night ? 'night' : ''}"><div>${badge(A.tid, 56)}<div class="nm">${esc(G.teams[A.tid].n)}</div><div id="scA" class="scl"></div></div><div><div class="sc" id="sc"></div><div class="mn" id="mn"></div></div><div>${badge(B.tid, 56)}<div class="nm">${esc(G.teams[B.tid].n)}</div><div id="scB" class="scl"></div></div></section>
  <div class="mom" id="mom" title="Linha de pressão: para cima, domínio do mandante; para baixo, do visitante"></div>
  <div class="row" style="margin-top:12px" id="mctl"></div>
  ${radio ? '<div class="radio" id="radio"><div class="radio-dial">📻 Rádio Prancheta · AM 1027</div><p id="rline"></p></div>' : ''}
  <div id="p2wrap" style="margin-top:12px;${U.show2d && !radio ? '' : 'display:none'}"><canvas id="p2" style="width:100%;border-radius:14px;display:block" aria-label="Campo com a posição dos jogadores"></canvas></div>
  <div class="mgrid"><div class="card"><h3>Lance a lance</h3><ol id="feed"></ol></div>
   <div class="card"><h3>Estatísticas</h3><div id="mst"></div><h3 style="margin-top:16px">Seu time</h3><div class="seg" id="mmen"></div><p class="mut" id="msub" style="font-size:14px"></p><div class="xi" id="mxi"></div><p class="mut" style="margin:10px 0 4px">Banco</p><div class="xi" id="mbn"></div></div></div>`;
  if (pitch) pitch.stop();
  pitch = U.show2d && !radio ? new Pitch2D(/** @type {HTMLCanvasElement} */ ($('#p2')), m) : null;
  updMatch();
}

/** Linha de pressão em SVG, a cada 3 minutos, com os gols marcados. @param {any} m */
function momentum(m) {
  const n = 32, W = 320, H = 60, bw = W / n;
  const ks = kits(G.teams[m.sides[0].tid], G.teams[m.sides[1].tid]);
  const ca = ks[0].c1 === '#ffffff' ? ks[0].c2 : ks[0].c1, cb = ks[1].c1 === '#ffffff' ? ks[1].c2 : ks[1].c1;
  let bars = '';
  for (let i = 0; i < n; i++) {
    const seg = m.mom.slice(i * 3, i * 3 + 3);
    if (!seg.length) break;
    const v = seg.reduce((s, x) => s + x, 0) / seg.length;
    const h = Math.abs(v) * (H / 2 - 4);
    bars += `<rect x="${i * bw + 1}" y="${v >= 0 ? H / 2 - h : H / 2}" width="${bw - 2}" height="${Math.max(1, h)}" fill="${esc(v >= 0 ? ca : cb)}" rx="1.5"/>`;
  }
  const goals = m.ev.filter((/** @type {any} */ e) => e.k === 'goal').map((/** @type {any} */ e) => { const x = (Math.min(e.min, 95) / 96) * W; return `<line x1="${x}" x2="${x}" y1="${e.s === 0 ? 0 : H / 2}" y2="${e.s === 0 ? H / 2 : H}" stroke="#E0A800" stroke-width="2" vector-effect="non-scaling-stroke"/>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}" aria-hidden="true"><line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="currentColor" stroke-opacity=".3"/><line x1="${W * 45 / 96}" y1="0" x2="${W * 45 / 96}" y2="${H}" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="3 3"/>${bars}${goals}</svg>`;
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
  $('#mom').innerHTML = momentum(m);
  if ($('#rline')) {
    const last = [...m.ev].reverse().find((/** @type {any} */ e) => e.k !== 'sub') || m.ev[m.ev.length - 1];
    $('#rline').innerHTML = last ? `<b>${last.min ? last.min + "' · " : ''}</b>${esc(last.k === 'goal' ? radioLine(last, G.teams[m.sides[last.s].tid].n) : last.tx)}` : '';
  }

  $('#mctl').innerHTML = (m.end
    ? '<button class="pri" id="fin">Encerrar e ver a rodada</button>'
    : `<button class="pri" id="pp">${m.paused ? 'Continuar' : 'Pausar'}</button>${[1, 2, 3].map((s) => `<button data-sp="${s}" class="${U.spd === s ? 'on' : ''}">${['', '1x', '2x', '4x'][s]}</button>`).join('')}<button id="skip">Ir para o fim</button>`)
    + (AU.radio ? '' : `<button id="t2d">${U.show2d ? 'Esconder campo' : 'Mostrar campo'}</button>`) + audioToggles();
  if ($('#t2d')) /** @type {HTMLElement} */ ($('#t2d')).onclick = () => { U.show2d = !U.show2d; vMatch(); };
  bindAudio(() => { vMatch(); if (!m.end && !m.paused) run(); });
  if (m.end) /** @type {HTMLElement} */ ($('#fin')).onclick = () => endMatch();
  else {
    /** @type {HTMLElement} */ ($('#pp')).onclick = () => { m.paused = !m.paused; updMatch(); };
    $$('[data-sp]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => { U.spd = +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.sp)); run(); updMatch(); }));
    /** @type {HTMLElement} */ ($('#skip')).onclick = () => { m.paused = false; hush(); while (!m.end) step(m); clearInterval(U.timer); crowdStop(); updMatch(); };
  }

  $('#feed').innerHTML = m.ev.slice(-60).map((/** @type {any} */ e, /** @type {number} */ i, /** @type {any[]} */ arr) => ({ e, i: m.ev.length - arr.length + i })).reverse().map(({ e, i }) => `<li class="${e.k === 'goal' ? 'goal' : ''} ${e.ann ? 'ann' : ''}"><span class="m">${e.min ? e.min + "'" : ''}</span><span>${LBL[/** @type {keyof typeof LBL} */ (e.k)] ? `<span class="k ${e.k}">${LBL[/** @type {keyof typeof LBL} */ (e.k)]}</span>` : ''}${esc(e.tx)}${e.k === 'goal' ? ` <button class="rep" data-rep="${i}" aria-label="Ver replay do gol">▶ Replay</button>` : ''}</span></li>`).join('');
  $$('[data-rep]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => replay(m, m.ev[+(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.rep))])));

  const tp = m.poss[0] + m.poss[1] || 1;
  const pa = Math.round((m.poss[0] / tp) * 100);
  const ks = kits(G.teams[A.tid], G.teams[B.tid]);
  const row = (/** @type {string} */ l, /** @type {number} */ a, /** @type {number} */ b) => { const t = a + b || 1; return `<div class="mut" style="font-size:13px;text-align:center">${l}</div><div class="st"><span>${a}</span><div class="bar"><i style="width:${(a / t) * 100}%;background:${esc(ks[0].c1 === '#ffffff' ? ks[0].c2 : ks[0].c1)}"></i></div><span>${b}</span></div>`; };
  $('#mst').innerHTML = row('Posse de bola (%)', m.min ? pa : 50, m.min ? 100 - pa : 50) + row('Finalizações', A.sh, B.sh) + row('No alvo', A.ot, B.ot) + (m.varA[0] + m.varA[1] ? row('Gols anulados pelo VAR', m.varA[0], m.varA[1]) : '');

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
    return `<button data-mx="${k}" class="${U.mSel === k ? 'on' : ''}" ${!p || m.end ? 'disabled' : ''}>${posB(p ? p.pos : '—')}<span>${p ? esc(p.n) + (me.yel[id] ? ' <span class="k yel">A</span>' : '') + (m.mark && m.mark.m === id ? ' <span class="k var">MI</span>' : '') : '<i class="mut">expulso / vazio</i>'}</span>${p ? fitB(p.fit) : ''}</button>`;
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

/** Replay de um gol, por cima da partida (que fica pausada). @param {any} m @param {any} e */
function replay(m, e) {
  if (!e) return;
  const wasPaused = m.paused;
  m.paused = true;
  modal(`<h2 style="margin-bottom:4px">Replay · ${e.min}'</h2><p class="mut" style="margin:0 0 10px;font-size:14px">${esc(e.tx)}</p><canvas id="rpc" style="width:100%;border-radius:12px;display:block"></canvas><div class="row" style="margin-top:10px"><button id="again">Ver de novo</button><button class="pri" id="rcl">Voltar ao jogo</button></div>`);
  const cv = /** @type {HTMLCanvasElement} */ ($('#rpc'));
  playReplay(cv, m, e);
  /** @type {HTMLElement} */ ($('#again')).onclick = () => playReplay(cv, m, e);
  /** @type {HTMLElement} */ ($('#rcl')).onclick = () => { closeModal(); m.paused = wasPaused; updMatch(); };
}

function endMatch() {
  clearInterval(U.timer);
  U.timer = null;
  crowdStop();
  hush();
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
  const other = c.fx.filter((f) => f.comp === m.fx.comp);
  const pq = postPress(res);
  const skipped = m.skipped && m.skipped.length ? `<p class="mut" style="font-size:14px">Antes deste jogo foram disputadas: ${m.skipped.map(esc).join('; ')}.</p>` : '';
  const goals = m.ev.map((/** @type {any} */ e, /** @type {number} */ i) => ({ e, i })).filter((/** @type {any} */ x) => x.e.k === 'goal');
  modal(`<h2>${esc(label)}</h2>${skipped}<p style="margin-top:0"><b>${res === 'W' ? 'Vitória!' : res === 'E' ? 'Empate.' : 'Derrota.'}</b> ${mm ? `Melhor em campo: ${esc(mm.n)} (${esc(G.teams[mm.t]?.s || '')}).` : ''} <span class="mut">Público: ${m.att.toLocaleString('pt-BR')}.</span></p>
   <div class="mom" style="margin:0 0 10px">${momentum(m)}</div>
   ${goals.length ? `<div class="row" style="gap:6px;margin-bottom:10px">${goals.map((/** @type {any} */ x) => `<button class="rep" data-rp2="${x.i}">▶ ${x.e.min}' ${esc(short(P(x.e.p)?.n || ''))}</button>`).join('')}</div><canvas id="rpc2" style="width:100%;border-radius:12px;display:none"></canvas>` : ''}
   ${news ? `<ul style="margin:0 0 10px;padding-left:20px">${news}</ul>` : ''}
   <div style="max-height:240px;overflow:auto"><table class="tbl">${other.map((f) => `<tr class="${f.h === G.my || f.a === G.my ? 'me' : ''}"><td style="text-align:right;white-space:normal">${esc(G.teams[f.h].n)}</td><td class="num" style="text-align:center;font-size:19px">${f.hg} x ${f.ag}</td><td style="white-space:normal">${esc(G.teams[f.a].n)}</td></tr>`).join('')}</table></div>
   <div class="card" style="margin-top:12px"><b>Coletiva pós-jogo</b><p style="margin:4px 0 8px">${esc(pq.q)}</p><div class="seg" id="pq">${pq.a.map((a, i) => `<button data-pa="${i}">${esc(a.t)}</button>`).join('')}</div><p id="pqr" class="mut" style="margin:8px 0 0"></p></div>
   <div class="row" style="margin-top:14px"><button class="pri" id="cls">Continuar</button></div>`);
  $$('[data-rp2]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    const cv = /** @type {HTMLCanvasElement} */ ($('#rpc2'));
    cv.style.display = 'block';
    playReplay(cv, m, m.ev[+(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.rp2))]);
  }));
  $$('[data-pa]').forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => {
    $('#pqr').textContent = answerPost(pq, +(/** @type {string} */ (/** @type {HTMLElement} */ (b).dataset.pa)));
    $$('[data-pa]').forEach((x) => { /** @type {HTMLButtonElement} */ (x).disabled = true; });
  }));
  /** @type {HTMLElement} */ ($('#cls')).onclick = () => { closeModal(); advanceToMyMatch(); render(); if (G.fired) showFired(); else if (seasonOver()) showSeasonEnd(); };
}
