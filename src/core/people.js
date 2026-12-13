// Gestão de pessoas: conversas, promessas, insatisfação e entrevistas coletivas.
import { G, P, squad, msg, fxOf } from './state.js';
import { PERS } from './constants.js';
import { clamp, rnd } from './util.js';
import { avgR } from './players.js';
/** @typedef {import('./types.js').Player} Player */

/** @param {Player} p */
const rating = (p) => (p.ap ? p.rs / p.ap : 6.5);
/** @param {number} tid */
const teamMor = (tid, /** @type {number} */ d) => squad(tid).forEach((p) => { p.mor = clamp(p.mor + d, 0, 100); });

export const TALKS = {
  praise: 'Elogiar o desempenho',
  demand: 'Cobrar mais empenho',
  promise: 'Prometer mais minutos',
  ask: 'Perguntar como ele está',
};

/** @param {Player} p */
export const canTalk = (p) => p.talk !== G.d;

/** Conversa individual. Devolve a resposta do jogador. @param {Player} p @param {keyof typeof TALKS} kind */
export function talk(p, kind) {
  p.talk = G.d;
  const r = rating(p);
  const nm = p.n.split(' ')[0];
  if (kind === 'praise') {
    if (p.ap >= 2 && r >= 6.8) { p.mor = clamp(p.mor + 8, 0, 100); return `${nm} ficou contente com o reconhecimento. Moral em alta.`; }
    if (p.per === 'amb') { p.mor = clamp(p.mor - 2, 0, 100); return `${nm} achou o elogio vazio: "Quero jogar mais para merecer isso."`; }
    p.mor = clamp(p.mor + 2, 0, 100); return `${nm} agradeceu, mas sabe que pode render mais.`;
  }
  if (kind === 'demand') {
    if (p.per === 'tem') { p.mor = clamp(p.mor - 10, 0, 100); return `${nm} reagiu mal à cobrança e saiu irritado da conversa.`; }
    if (p.per === 'pro' || p.per === 'lid') { p.mor = clamp(p.mor + (r < 6.6 ? 4 : -1), 0, 100); return r < 6.6 ? `${nm} aceitou a cobrança: "Pode deixar, vou dar mais."` : `${nm} não entendeu a cobrança, já que vem jogando bem.`; }
    p.mor = clamp(p.mor - 3, 0, 100); return `${nm} ouviu calado. A cobrança não caiu bem.`;
  }
  if (kind === 'promise') {
    if (p.pr) return `${nm} lembra que você já prometeu mais minutos a ele.`;
    p.pr = { n: 0, s: 0, until: 6 };
    p.mor = clamp(p.mor + 12, 0, 100); p.unh = 0;
    return `${nm} ficou animado. Ele espera ser titular em pelo menos 3 dos próximos 6 jogos.`;
  }
  // ask
  const issues = [];
  if (p.mor < 45) issues.push('anda desanimado');
  if (p.ap < 3 && G.lp > 5) issues.push('quer mais minutos');
  if (p.c <= 1) issues.push('quer saber sobre a renovação do contrato');
  if (p.per === 'amb' && G.teams[G.my].rep < 70 && p.ovr >= 72) issues.push('sonha em jogar num clube maior');
  p.mor = clamp(p.mor + 2, 0, 100);
  return `${nm} (${PERS[/** @type {keyof typeof PERS} */ (p.per)]}): ` + (issues.length ? `${issues.join(', ')}.` : 'está bem e focado.') + ` Nota média: ${avgR(p)}.`;
}

/** Depois de cada jogo do usuário: promessas e insatisfação. @param {any} m */
export function afterMyMatch(m) {
  const me = m.sides.find((/** @type {any} */ s) => s.tid === G.my);
  if (!me) return;
  for (const p of squad(G.my)) {
    if (!p.pr) continue;
    p.pr.n++;
    if (me.start.includes(p.id)) p.pr.s++;
    if (p.pr.s >= 3) { msg('Promessa cumprida', `${p.n} ganhou a sequência prometida e está satisfeito com a confiança.`); p.mor = clamp(p.mor + 6, 0, 100); delete p.pr; }
    else if (p.pr.n >= p.pr.until) {
      p.mor = clamp(p.mor - 25, 0, 100);
      msg('Promessa quebrada', `${p.n} não teve os minutos prometidos e está muito insatisfeito.` + (p.per === 'tem' || p.per === 'amb' ? ' Ele pediu para ser negociado.' : ''));
      if (p.per === 'tem' || p.per === 'amb') p.lst = 1;
      delete p.pr;
    }
  }
}

/** Uma vez por rodada do campeonato: jogadores insatisfeitos se manifestam. */
export function moodTick() {
  const top = squad(G.my).sort((a, b) => b.ovr - a.ovr).slice(0, 16);
  for (const p of top) {
    if (p.mor >= 32) { p.unh = 0; continue; }
    p.unh = (p.unh || 0) + 1;
    if (p.unh === 1) msg(`${p.n} está insatisfeito`, `${p.n} anda desanimado e pediu uma conversa. Fale com ele pela ficha do jogador no Elenco.`);
    if (p.unh === 4 && !p.lst) { p.lst = 1; msg(`${p.n} quer sair`, `Sem resposta às queixas, ${p.n} pediu para ser negociado. Ele está na lista de vendas.`); }
  }
}

/* ---------- coletivas ---------- */
/** Pergunta da coletiva antes do próximo jogo do usuário. @param {number} d */
export function prePress(d) {
  const f = fxOf(d);
  if (!f) return null;
  const opp = G.teams[f.h === G.my ? f.a : f.h];
  const me = G.teams[G.my];
  const derby = me.c === opp.c;
  const fav = me.rep - opp.rep;
  const q = derby ? `É clássico contra o ${opp.n}. A cidade está parada. Como o time chega?`
    : fav > 8 ? `O ${me.n} é favorito contra o ${opp.n}. Existe risco de salto alto?`
    : fav < -8 ? `O ${opp.n} é favorito. Dá para surpreender?`
    : `Como você avalia o jogo contra o ${opp.n}?`;
  return {
    q, derby,
    a: [
      { t: 'Confiante: "Vamos para cima e vamos vencer."', mor: derby ? 5 : 3, conf: 0, risk: 2 },
      { t: 'Cauteloso: "Jogo difícil, respeito muito o adversário."', mor: 1, conf: 0, risk: 0 },
      { t: 'Desviar: "Só falo de futebol dentro de campo."', mor: 0, conf: -1, risk: 0 },
    ],
  };
}

/** @param {any} pq @param {number} i */
export function answerPre(pq, i) {
  const a = pq.a[i];
  teamMor(G.my, a.mor);
  G.conf = clamp(G.conf + a.conf, 0, 100);
  G.press.pre = G.d;
  G.press.risk = a.risk;
  return a.mor > 1 ? 'O elenco gostou da confiança do treinador.' : a.conf < 0 ? 'A imprensa não gostou da resposta curta.' : 'Resposta equilibrada; nada mudou no vestiário.';
}

/** Pergunta da coletiva depois do jogo. @param {string} res W | E | D */
export function postPress(res) {
  const q = res === 'W' ? 'Vitória importante. O que mais agradou?' : res === 'D' ? 'Derrota dura. O que faltou?' : 'Empate. Resultado justo?';
  const risk = G.press.risk || 0;
  return {
    q,
    a: res === 'W'
      ? [{ t: 'Elogiar o grupo: "Vitória de todos."', mor: 3, conf: 1 }, { t: 'Pedir mais: "Ainda dá para melhorar muito."', mor: -1, conf: 2 }, { t: 'Exaltar o próprio trabalho', mor: -2, conf: 0 }]
      : [{ t: 'Proteger o time: "A responsabilidade é minha."', mor: 4, conf: -1 - risk }, { t: 'Cobrar o elenco publicamente', mor: -6, conf: 1 }, { t: 'Reclamar da arbitragem', mor: 1, conf: -2 }],
  };
}

/** @param {any} pq @param {number} i */
export function answerPost(pq, i) {
  const a = pq.a[i];
  teamMor(G.my, a.mor);
  G.conf = clamp(G.conf + a.conf, 0, 100);
  G.press.post = G.d;
  G.press.risk = 0;
  if (a.mor <= -6) squad(G.my).filter((p) => p.per === 'tem').forEach((p) => { p.mor = clamp(p.mor - 6, 0, 100); });
  return a.mor >= 3 ? 'O vestiário fechou com o treinador.' : a.mor < 0 ? 'Alguns jogadores não gostaram da exposição.' : 'A declaração repercutiu pouco.';
}

/** Ao escalar: líderes no time elevam um pouco a moral dos companheiros. */
export function leaderBoost() {
  const t = G.teams[G.my];
  const leaders = (t.xi || []).filter((id) => id != null && P(/** @type {number} */ (id)).per === 'lid').length;
  if (leaders && rnd() < 0.5) squad(G.my).forEach((p) => { p.mor = clamp(p.mor + leaders * 0.5, 0, 100); });
}

