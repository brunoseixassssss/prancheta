// Telas e componentes novos: Diário da Prancheta, Carreira (histórico, prêmios, conquistas, Hall da Fama, Seleção),
// relatório do adversário, convocação da Seleção, radar de atributos e comparação de jogadores,
// comissão técnica, instruções de bola parada e foco de treino.
import { G, P, squad } from '../core/state.js';
import { ACH, COMP, STAFF, FOCUS, AN, staffWage } from '../core/constants.js';
import { $, $$, esc, money, short, toast } from '../core/util.js';
import { oppReport } from '../core/scouting.js';
import { ntMatch, acceptNT, staffMarket, hireStaff, fansText } from '../core/world.js';
import { globalAch, challengeOf, challengeStatus } from '../core/awards.js';
import { save } from '../core/save.js';
import { avgR, ROT_FIT } from '../core/players.js';
import { U, badge, tname, posB, ovrB, ovrCol, modal, closeModal, render, shell } from './common.js';

/** @param {string} sel @param {(el:HTMLElement)=>void} fn */
const on = (sel, fn) => $$(sel).forEach((b) => (/** @type {HTMLElement} */ (b).onclick = () => fn(/** @type {HTMLElement} */ (b))));

/* ---------- Diário da Prancheta ---------- */
export function vPaper() {
  const papers = G.papers;
  if (U.paper == null || U.paper >= papers.length) U.paper = 0;
  const p = papers[U.paper];
  if (!p) {
    $('#view').innerHTML = '<h2>Diário da Prancheta</h2><div class="card"><p class="mut">A primeira edição sai depois da 1ª rodada do Brasileirão.</p></div>';
    return;
  }
  p.rd = 1;
  const [lead, ...rest] = p.items;
  $('#view').innerHTML = `<article class="paper ${p.tone}">
   <header><div class="pp-top"><span>Salvador · Rio · São Paulo · BH · Porto Alegre</span><span>Temporada ${p.s} · ${p.lp}ª rodada</span></div>
    <h1 class="pp-name">Diário da Prancheta</h1><div class="pp-sub">O jornal que acompanha o seu trabalho · edição ${p.s}-${String(p.lp).padStart(2, '0')}</div></header>
   <h2 class="pp-head">${esc(p.head)}</h2><p class="pp-deck">${esc(p.sub)}</p>
   <div class="pp-cols">${lead ? `<section class="pp-lead"><h3>${esc(lead.t)}</h3><p>${esc(lead.b)}</p></section>` : ''}${rest.map((x) => `<section class="${x.k === 'tor' ? 'pp-quote' : ''}"><h3>${esc(x.t)}</h3><p>${esc(x.b)}</p></section>`).join('')}</div>
  </article>
  <div class="row" style="margin-top:12px;justify-content:center">${papers.map((x, i) => `<button data-pp="${i}" class="${i === U.paper ? 'on' : ''}">${x.lp}ª</button>`).join('')}</div>`;
  on('[data-pp]', (b) => { U.paper = +(/** @type {string} */ (b.dataset.pp)); vPaper(); });
  save();
  shell();
}

/* ---------- Carreira ---------- */
export function vCareer() {
  const mine = new Set(G.ach);
  const all = new Set(globalAch());
  const ch = challengeOf();
  const titles = G.hist.flatMap((h) => (h.cups || []).map((/** @type {string} */ c) => `${c} ${h.s}`)).concat(G.hist.filter((h) => h.pos === 1).map((h) => `${COMP[/** @type {'A'|'B'} */ (h.div)]} ${h.s}`));
  const aw = Object.entries(G.awards).sort((a, b) => +b[0] - +a[0]);
  const card = (/** @type {any} */ x, /** @type {string} */ l) => x ? `<div class="aw"><span class="mut">${l}</span><b>${esc(x.n)}</b><small>${esc(x.t)} · ${x.pos} · nota ${x.r}${l === 'Artilheiro' ? ` · ${x.g} gols` : ''}</small></div>` : '';
  $('#view').innerHTML = `<h2>Carreira de ${esc(G.mgr)}</h2>
  <div class="grid">
   <div class="card"><h3>Resumo</h3><div class="kv" style="margin-top:0"><div>Temporadas<b>${G.hist.length}</b></div><div>Títulos<b>${titles.length}</b></div><div>Conquistas<b>${mine.size}/${Object.keys(ACH).length}</b></div><div>Torcida<b>${fansText()}</b></div></div>
    ${titles.length ? `<p style="margin:0"><b>Galeria:</b> ${titles.map(esc).join(' · ')}</p>` : '<p class="mut" style="margin:0">Nenhum título ainda. Os estaduais são uma boa porta de entrada.</p>'}
    ${ch ? `<div class="chal" style="margin-top:12px"><b>Desafio: ${esc(ch.t)}</b><p style="margin:4px 0">${esc(ch.d)}</p><span class="mut">${esc(challengeStatus())}</span></div>` : ''}</div>
   <div class="card"><h3>Seleção Brasileira</h3>${G.nt ? `<p style="margin-top:0">Você acumula o comando da Seleção. Retrospecto: <b>${G.ntRec.w}V ${G.ntRec.d}E ${G.ntRec.l}D</b>.</p>${G.ntRec.games.slice(0, 5).map((g) => `<div class="row" style="padding:3px 0"><span class="mut">${g.s}</span><span>Brasil <b>${g.ga} x ${g.gb}</b> ${esc(g.opp)}</span></div>`).join('')}`
     : G.ntOffer ? '<p style="margin-top:0">A CBF fez um convite. Veja no Início.</p>' : '<p class="mut" style="margin-top:0">Títulos e campanhas fortes chamam a atenção da CBF. Nas Datas FIFA (depois das rodadas 9, 21 e 31) os convocados desfalcam os clubes.</p>'}</div>
   <div class="card"><h3>Histórico</h3>${G.hist.length ? `<table class="tbl">${G.hist.slice().reverse().map((h) => `<tr><td>${h.s}</td><td>${badge(h.club, 18)} ${esc(G.teams[h.club]?.s || '')}</td><td>${h.pos}º ${COMP[/** @type {'A'|'B'} */ (h.div)] || ''}</td><td class="mut" style="white-space:normal">${h.cups && h.cups.length ? esc(h.cups.join(', ')) : ''}</td></tr>`).join('')}</table>` : '<p class="mut">Primeira temporada no cargo.</p>'}</div>
  </div>
  <h3 style="margin-top:18px">Conquistas</h3>
  <div class="achs">${Object.entries(ACH).map(([k, t]) => `<div class="ach ${mine.has(k) ? 'got' : all.has(k) ? 'old' : ''}"><span>${mine.has(k) ? '🏆' : all.has(k) ? '🥈' : '🔒'}</span><b>${esc(t)}</b>${!mine.has(k) && all.has(k) ? '<small>em outra carreira</small>' : ''}</div>`).join('')}</div>
  <h3 style="margin-top:18px">Prêmios de fim de temporada</h3>
  ${aw.length ? aw.map(([s, a]) => `<div class="card" style="margin-bottom:10px"><b class="num" style="font-size:20px">${s} · ${COMP[/** @type {'A'|'B'} */ (a.div)]}</b><div class="aws">${card(a.craque, 'Craque')}${card(a.rev, 'Revelação')}${card(a.art, 'Artilheiro')}</div>
    <p class="mut" style="margin:8px 0 4px;font-size:13px">Seleção do campeonato</p><div class="row" style="gap:6px">${a.team.filter(Boolean).map((/** @type {any} */ x) => `<span class="chip">${posB(x.pos)} ${esc(short(x.n))} <small class="mut">${esc(x.t)}</small></span>`).join('')}</div></div>`).join('') : '<p class="mut">Os prêmios são entregues no fim de cada temporada.</p>'}
  <div class="grid" style="margin-top:6px">
   <div class="card"><h3>Hall da Fama</h3>${G.legends.length ? G.legends.map((l) => `<div class="row" style="padding:4px 0">${badge(l.club, 20)} <b>${esc(l.n)}</b> <span class="mut">${l.pos} · ${l.ap} jogos, ${l.g} gols · ${esc(l.why)} (${l.s})</span></div>`).join('') : '<p class="mut">Quem passar de 80 jogos ou 30 gols pelo seu clube vira ídolo quando sair. Ídolos aposentados podem voltar como auxiliares.</p>'}</div>
   <div class="card"><h3>Rumo à Europa</h3>${G.euSold.length ? G.euSold.slice(0, 10).map((x) => `<div class="row" style="padding:3px 0"><span class="mut">${x.s}</span><b>${esc(x.n)}</b><span class="mut">${x.from >= 0 ? esc(G.teams[x.from]?.s || '') : ''} → ${esc(x.club)} · ${money(x.amt)}</span></div>`).join('') : '<p class="mut">Nenhuma venda para o exterior ainda.</p>'}</div>
  </div>`;
}

/* ---------- relatório do adversário ---------- */
/** @param {number} tid */
export function oppModal(tid) {
  const r = oppReport(tid);
  modal(`<div class="row">${badge(tid, 40)}<div><h2 style="margin:0">Relatório: ${tname(tid)}</h2><div class="mut">Analista de desempenho nível ${r.lvl} · força estimada ${r.strength}</div></div></div>
   ${r.items.map((x) => `<div class="rep-it"><b>${esc(x.t)}</b><p style="margin:2px 0 0">${esc(x.b)}</p></div>`).join('')}
   ${r.lvl < 3 ? '<p class="mut" style="font-size:13px">Um analista melhor (aba Clube) traz relatórios mais completos.</p>' : ''}
   <div class="row" style="margin-top:12px"><button class="pri" id="tac2">Ajustar a tática</button><button id="cls">Fechar</button></div>`);
  /** @type {HTMLElement} */ ($('#cls')).onclick = closeModal;
  /** @type {HTMLElement} */ ($('#tac2')).onclick = () => { closeModal(); U.view = 'tactics'; render(); };
}

/* ---------- Seleção ---------- */
export function ntOfferModal() {
  modal(`<h2>Convite da CBF</h2><p>A CBF quer você no comando da Seleção Brasileira, acumulando o cargo no clube. Nas Datas FIFA você escolhe os convocados e comanda um amistoso. Três derrotas seguidas e o cargo acaba.</p>
   <div class="row"><button class="pri" id="acc">Aceitar o desafio</button><button id="rej">Recusar</button></div>`);
  /** @type {HTMLElement} */ ($('#acc')).onclick = () => { acceptNT(); save(); closeModal(); render(); toast('Você é o técnico da Seleção!'); };
  /** @type {HTMLElement} */ ($('#rej')).onclick = () => { G.ntOffer = 0; save(); closeModal(); render(); };
}

export function ntModal() {
  const np = G.ntPending;
  if (!np) return;
  const pool = np.pool.map(P).filter(Boolean);
  const sel = new Set(pool.slice(0, 11).map((/** @type {any} */ p) => p.id));
  const draw = () => {
    modal(`<h2>Convocação: Brasil x ${esc(np.opp)}</h2><p class="mut" style="margin-top:0">Escolha 11 jogadores (selecionados: <b id="nsel">${sel.size}</b>). A força do adversário é ${np.r}.</p>
     <div class="plist" style="max-height:50vh;overflow:auto">${pool.map((/** @type {any} */ p) => `<button data-nt="${p.id}" class="${sel.has(p.id) ? 'on' : ''}">${posB(p.pos)}<span class="nm">${esc(p.n)} <small class="mut">${esc(G.teams[p.t]?.s || '')}</small></span>${ovrB(p.ovr)}<span></span></button>`).join('')}</div>
     <div class="row" style="margin-top:12px"><button class="pri" id="ntgo" ${sel.size !== 11 ? 'disabled' : ''}>Jogar</button><button id="cls">Depois</button></div><div id="ntr"></div>`);
    on('[data-nt]', (b) => { const id = +(/** @type {string} */ (b.dataset.nt)); if (sel.has(id)) sel.delete(id); else if (sel.size < 11) sel.add(id); draw(); });
    /** @type {HTMLElement} */ ($('#cls')).onclick = closeModal;
    /** @type {HTMLElement} */ ($('#ntgo')).onclick = () => {
      const r = ntMatch([...sel]);
      save();
      if (r) $('#ntr').innerHTML = `<div class="card" style="margin-top:10px;text-align:center"><b class="num" style="font-size:30px">Brasil ${r.ga} x ${r.gb} ${esc(r.opp)}</b></div>`;
      /** @type {HTMLButtonElement} */ ($('#ntgo')).disabled = true;
      /** @type {HTMLElement} */ ($('#cls')).textContent = 'Fechar';
      /** @type {HTMLElement} */ ($('#cls')).onclick = () => { closeModal(); render(); };
    };
  };
  draw();
}

/* ---------- radar e comparação ---------- */
const RADAR = [['Finalização', ['fin', 'cab']], ['Criação', ['pas', 'vis', 'cru']], ['Drible', ['dri']], ['Defesa', ['mar', 'des', 'pos']], ['Físico', ['vel', 'res', 'for']], ['Mental', ['dec']]];
/** @param {any} p */
const radarVals = (p) => RADAR.map(([, ks]) => /** @type {string[]} */ (ks).reduce((s, k) => s + p.a[k], 0) / ks.length);

/** Radar de atributos de um ou dois jogadores. @param {any} p @param {any} [q] @param {number} [sz] */
export function radar(p, q, sz = 230) {
  const c = sz / 2, R = sz / 2 - 34, n = RADAR.length;
  const pt = (/** @type {number} */ i, /** @type {number} */ v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * R * (v / 99), c + Math.sin(a) * R * (v / 99)]; };
  const poly = (/** @type {number[]} */ vs) => vs.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
  const rings = [25, 50, 75, 99].map((v) => `<polygon points="${poly(Array(n).fill(v))}" fill="none" stroke="currentColor" stroke-opacity=".15"/>`).join('');
  const labels = RADAR.map(([l], i) => { const [x, y] = pt(i, 122); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="currentColor" opacity=".75">${l}</text>`; }).join('');
  const shape = (/** @type {any} */ x, /** @type {string} */ col) => `<polygon points="${poly(radarVals(x))}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" class="radar" aria-label="Radar de atributos">${rings}${labels}${q ? shape(q, '#1B5FA8') : ''}${shape(p, '#C23A2A')}</svg>`;
}

/** Comparação lado a lado com outro jogador. @param {any} p */
export function compareModal(p) {
  const opts = Object.values(G.pl).filter((x) => x.pos === p.pos && x.id !== p.id && (x.t === G.my || (G.known[x.id] || 0) >= 75 || x.t === p.t)).sort((a, b) => b.ovr - a.ovr).slice(0, 40);
  let q = opts[0];
  const draw = () => {
    modal(`<h2>Comparar ${esc(p.n)}</h2><label class="mut">Com <select id="cmp">${opts.map((x) => `<option value="${x.id}" ${q && x.id === q.id ? 'selected' : ''}>${esc(x.n)} (${esc(x.t >= 0 ? G.teams[x.t].s : 'livre')}, ${x.ovr})</option>`).join('')}</select></label>
     <div style="display:flex;justify-content:center;margin:8px 0">${radar(p, q, 260)}</div>
     <div class="row" style="justify-content:center;gap:18px;font-size:14px"><span><i class="lg" style="background:#C23A2A"></i>${esc(p.n)}</span>${q ? `<span><i class="lg" style="background:#1B5FA8"></i>${esc(q.n)}</span>` : ''}</div>
     ${q ? `<table class="tbl" style="margin-top:10px"><tr><th></th><th>${esc(short(p.n))}</th><th>${esc(short(q.n))}</th></tr>${['ovr', 'age'].map((k) => `<tr><td class="mut">${k === 'ovr' ? 'Geral' : 'Idade'}</td><td>${p[k]}</td><td>${q[k]}</td></tr>`).join('')}${Object.keys(AN).filter((k) => p.pos === 'GOL' || k !== 'ref').map((k) => `<tr><td class="mut">${AN[/** @type {keyof typeof AN} */ (k)]}</td><td style="color:${ovrCol(p.a[k])};font-weight:${p.a[k] > q.a[k] ? 700 : 400}">${p.a[k]}</td><td style="color:${ovrCol(q.a[k])};font-weight:${q.a[k] > p.a[k] ? 700 : 400}">${q.a[k]}</td></tr>`).join('')}<tr><td class="mut">Nota média</td><td>${avgR(p)}</td><td>${avgR(q)}</td></tr></table>` : '<p class="mut">Nenhum jogador conhecido da mesma posição para comparar. Observe jogadores no Mercado.</p>'}
     <div class="row" style="margin-top:10px"><button id="cls">Fechar</button></div>`);
    const s = /** @type {HTMLSelectElement|null} */ ($('#cmp'));
    if (s) s.onchange = () => { q = P(s.value); draw(); };
    /** @type {HTMLElement} */ ($('#cls')).onclick = closeModal;
  };
  draw();
}

/** Histórico do jogador por temporada. @param {any} p */
export const careerTable = (p) => (p.car && p.car.length ? `<details style="margin-top:10px"><summary class="mut">Histórico na carreira</summary><table class="tbl">${p.car.slice().reverse().map((/** @type {any} */ c) => `<tr><td>${c.s}</td><td>${esc(c.t)}</td><td>${c.ap} j</td><td>${c.g} g</td><td>${c.as} a</td><td>${String(c.r).replace('.', ',')}</td></tr>`).join('')}</table></details>` : '');

/* ---------- comissão técnica ---------- */
export function staffCard() {
  return `<div class="card"><h3>Comissão técnica</h3>${Object.entries(STAFF).map(([k, s]) => {
    const cur = G.staff[k];
    return `<div class="staff"><div class="row" style="justify-content:space-between"><b>${s.n}</b><span class="lvl">${'●'.repeat(cur.lvl)}${'○'.repeat(5 - cur.lvl)}</span></div><div class="mut" style="font-size:13px">${esc(cur.n)} · ${money(staffWage(cur.lvl))}/sem · ${s.d}</div><button data-stf="${k}" style="margin-top:6px;min-height:36px">Procurar substituto</button></div>`;
  }).join('')}<div id="stfx"></div></div>`;
}
export function bindStaff() {
  on('[data-stf]', (b) => {
    const role = /** @type {string} */ (b.dataset.stf);
    const list = staffMarket(role);
    $('#stfx').innerHTML = `<div class="card" style="margin-top:8px"><b>${STAFF[/** @type {keyof typeof STAFF} */ (role)].n}: candidatos</b>${list.map((c, i) => `<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${esc(c.n)}${c.idol ? ' <span class="tag" style="background:#b8860b">Ídolo</span>' : ''} <span class="lvl">${'●'.repeat(c.lvl)}${'○'.repeat(5 - c.lvl)}</span><small class="mut"> · ${money(staffWage(c.lvl))}/sem · luvas ${money(staffWage(c.lvl) * 8)}</small></span><button data-hire="${i}" style="min-height:36px">Contratar</button></div>`).join('') || '<p class="mut">Ninguém disponível nesta temporada.</p>'}</div>`;
    on('[data-hire]', (h) => { const r = hireStaff(role, +(/** @type {string} */ (h.dataset.hire))); toast(r.m); if (r.ok) { save(); render(); } });
  });
}

/* ---------- instruções: bola parada, marcação e foco ---------- */
export function instrCard() {
  const sq = squad(G.my).filter((p) => p.pos !== 'GOL').sort((a, b) => b.ovr - a.ovr);
  /** @param {'ck'|'fk'|'pk'} k @param {(p:any)=>number} val */
  const sel = (k, val) => `<select data-sp="${k}" style="width:100%"><option value="">Automático</option>${sq.slice().sort((a, b) => val(b) - val(a)).map((p) => `<option value="${p.id}" ${G.setp[k] === p.id ? 'selected' : ''}>${esc(p.n)} (${val(p)})</option>`).join('')}</select>`;
  return `<div class="card" style="margin-top:14px"><h3>Instruções</h3>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px">
    <label class="mut" style="font-size:13px">Escanteios (cruzamento)${sel('ck', (p) => p.a.cru)}</label>
    <label class="mut" style="font-size:13px">Faltas (finalização + passe)${sel('fk', (p) => Math.round((p.a.fin + p.a.pas) / 2))}</label>
    <label class="mut" style="font-size:13px">Pênaltis (finalização + decisão)${sel('pk', (p) => Math.round((p.a.fin + p.a.dec) / 2))}</label></div>
   <div class="row" style="margin-top:12px;justify-content:space-between"><span><b>Rodízio automático</b><br><span class="mut" style="font-size:13px">Antes de cada jogo, titular com menos de ${ROT_FIT}% de condição física vai para o banco se houver reserva que renda mais naquele dia.</span></span><button id="rot" class="${G.rot !== 0 ? 'pri' : ''}" aria-pressed="${G.rot !== 0}">${G.rot !== 0 ? 'Ligado' : 'Desligado'}</button></div>
   <div class="row" style="margin-top:12px;justify-content:space-between"><span><b>Marcação individual</b><br><span class="mut" style="font-size:13px">Seu melhor marcador cola no destaque do adversário: ele finaliza menos e pior, mas a defesa perde um pouco de cobertura.</span></span><button id="mark" class="${G.setp.mark ? 'pri' : ''}">${G.setp.mark ? 'Ligada' : 'Desligada'}</button></div>
   <p class="mut" style="margin:14px 0 6px">Foco do treino da semana</p><div class="seg">${Object.entries(FOCUS).map(([k, f]) => `<button data-fo="${k}" class="${G.focus === k ? 'on' : ''}">${f.n}</button>`).join('')}</div>
   <p class="mut" style="font-size:13px;margin:8px 0 0">${focusText()}</p></div>`;
}
function focusText() {
  return {
    eq: 'Sem ênfase: o elenco evolui por igual.',
    fin: 'Mais conversão nas finalizações e evolução em finalização, cabeceio e drible.',
    fis: 'O time cansa menos durante o jogo e ganha velocidade, resistência e força.',
    bp: 'Escanteios e faltas muito mais perigosos; evolução em cruzamento e cabeceio.',
    def: 'Defesa mais sólida e adversários finalizando pior; evolução em marcação e desarme.',
    tat: 'Meio-campo mais organizado; evolução em visão, decisão e passe.',
  }[G.focus] || '';
}
/** @param {()=>void} redraw */
export function bindInstr(redraw) {
  $$('[data-sp]').forEach((s) => (/** @type {HTMLSelectElement} */ (s).onchange = () => {
    const el = /** @type {HTMLSelectElement} */ (s);
    G.setp[/** @type {'ck'} */ (el.dataset.sp)] = el.value ? +el.value : null;
    save();
    toast('Cobrador definido');
  }));
  /** @type {HTMLElement} */ ($('#mark')).onclick = () => { G.setp.mark = G.setp.mark ? 0 : 1; save(); redraw(); };
  /** @type {HTMLElement} */ ($('#rot')).onclick = () => { G.rot = G.rot === 0 ? 1 : 0; save(); redraw(); };
  on('[data-fo]', (b) => { G.focus = /** @type {string} */ (b.dataset.fo); save(); redraw(); });
}
