// Mercado: compras, trocas, cláusulas, empréstimos, vendas, renovações, dispensas e negócios entre clubes da IA.
import { G, P, squad, wageBill, winOpen, msg } from './state.js';
import { rnd, ri, clamp, pick, money } from './util.js';
import { value, wageFor } from './players.js';
import { EURO } from './constants.js';
import { save } from './save.js';
import { fansAdd } from './world.js';
import { unlock, legendCheck, chalEuro } from './awards.js';
/** @typedef {import('./types.js').Player} Player */

/** @param {Player} p */
const isKey = (p) => squad(p.t).sort((a, b) => b.ovr - a.ovr).slice(0, 11).includes(p);
/** @param {Player} p */
const isReserve = (p) => !squad(p.t).sort((a, b) => b.ovr - a.ovr).slice(0, 14).includes(p);
/** @param {number} tid @param {number} pid */
const removeFromXI = (tid, pid) => { const t = G.teams[tid]; if (t && t.xi) t.xi = t.xi.map((x) => (x === pid ? null : x)); };

/** Quanto o clube dono pede pelo jogador (titulares custam mais). @param {Player} p */
export const askFee = (p) => Math.round((value(p) * (isKey(p) ? 1.35 : 1.12)) / 10000) * 10000;

/** Salário mínimo que o jogador aceita (ir para clube menor custa mais caro). @param {Player} p */
export function wantWage(p) {
  const diff = p.t >= 0 ? Math.max(0, G.teams[p.t].rep - G.teams[G.my].rep) : 0;
  return Math.round((Math.max(p.w * 1.12, wageFor(p)) * (1 + diff / 60) * (p.per === 'amb' ? 1.1 : 1)) / 100) * 100;
}

/**
 * Tenta contratar, opcionalmente oferecendo um jogador do elenco na troca.
 * Devolve { ok, m } e, quando houver contraproposta, cf (valor) ou cw (salário).
 * @param {Player} p @param {number} fee @param {number} wage @param {number} yrs @param {number} [swapId] @param {number} [clause]
 */
export function tryBuy(p, fee, wage, yrs, swapId, clause) {
  const my = G.my, nm = p.n;
  const swap = swapId ? P(swapId) : null;
  if (p.loan) return { m: `${nm} está emprestado e não pode ser negociado agora.` };
  if (p.t >= 0 && !winOpen()) return { m: 'A janela de transferências está fechada. Ela abre na pré-temporada (até a 3ª rodada) e entre a 18ª e a 22ª rodada. Jogadores livres podem ser contratados a qualquer momento.' };
  if (fee > G.cash) return { m: 'Você não tem caixa suficiente para esse valor.' };
  if (wageBill() + wage - (swap ? swap.w : 0) > G.wcap) return { m: `A diretoria não aprova: a folha passaria do teto de ${money(G.wcap)} por semana.` };
  if (squad(my).length >= 34 && !swap) return { m: 'O elenco já tem 34 jogadores. Venda ou dispense alguém antes.' };
  if (p.t >= 0) {
    const ask = askFee(p);
    const swapVal = swap ? value(swap) * (isReserve(p) ? 0.95 : 0.85) : 0;
    const offered = fee + swapVal;
    const byClause = p.cl && fee >= p.cl;
    if (!byClause && offered < ask * (0.93 + rnd() * 0.07)) {
      const cf = Math.max(0, Math.round((ask - swapVal) / 10000) * 10000);
      if (offered >= ask * 0.7) return { m: `O ${G.teams[p.t].n} recusou, mas aceitaria ${money(cf)}${swap ? ` mais ${swap.n}` : ''}.`, cf };
      return { m: `O ${G.teams[p.t].n} recusou a proposta de imediato. O valor está muito abaixo do que esperam.` };
    }
  }
  const want = wantWage(p);
  if (wage < want) return { m: `O clube aceitou${p.t < 0 ? ' conversar' : ''}, mas ${nm} quer pelo menos ${money(want)} por semana.`, cw: want };
  if (p.t >= 0 && G.teams[p.t].rep - G.teams[my].rep > 14 && p.ovr >= 74 && wage < want * 1.4)
    return { m: `${nm} não quer trocar o ${G.teams[p.t].n} por um clube menor. Talvez com um salário bem maior.`, cw: Math.round((want * 1.4) / 100) * 100 };
  const from = p.t;
  if (from >= 0) removeFromXI(from, p.id);
  if (swap && from >= 0) {
    removeFromXI(my, swap.id);
    swap.t = from; swap.lst = 0; swap.mor = clamp(swap.mor - 5, 0, 100); delete swap.pr;
  }
  G.cash -= fee;
  p.t = my; p.w = wage; p.c = yrs; p.lst = 0; p.mor = 72; p.cl = clause || 0;
  G.fin.push({ d: G.d, s: G.season, i: 0, o: fee, tr: 1 });
  msg(`Contratação: ${nm}`, `${nm} (${p.pos}, ${p.ovr}) assinou por ${yrs} temporada(s), salário de ${money(wage)}/sem` + (fee ? `, custando ${money(fee)}` : '') + (swap && from >= 0 ? `, com ${swap.n} indo para o ${G.teams[from].n} na troca` : '') + '.');
  save();
  return { ok: 1, m: `${nm} é o novo reforço do ${G.teams[my].n}!` };
}

/* ---------- empréstimos ---------- */
/** Pedir um jogador emprestado até o fim da temporada. @param {Player} p @param {number} share fração do salário paga pelo usuário */
export function loanIn(p, share) {
  if (p.t < 0 || p.loan) return { m: 'Esse jogador não está disponível para empréstimo.' };
  if (!winOpen()) return { m: 'Empréstimos só durante a janela de transferências.' };
  const wage = Math.round(p.w * share);
  if (wageBill() + wage > G.wcap) return { m: 'A diretoria não aprova: passaria do teto salarial.' };
  const ok = (isReserve(p) || p.age <= 21) && (share >= 0.75 || rnd() < 0.5);
  if (!ok) return { m: isReserve(p) || p.age <= 21 ? `O ${G.teams[p.t].n} quer que você pague mais do salário.` : `O ${G.teams[p.t].n} não empresta jogadores do time titular.` };
  const from = p.t;
  removeFromXI(from, p.id);
  p.loan = { from, w: p.w };
  p.t = G.my; p.w = wage; p.mor = clamp(p.mor + 8, 0, 100);
  msg(`Empréstimo: ${p.n}`, `${p.n} chega emprestado pelo ${G.teams[from].n} até o fim da temporada. Você paga ${money(wage)}/sem.`);
  save();
  return { ok: 1, m: `${p.n} chegou por empréstimo` };
}

/** Emprestar um jogador do elenco a outro clube. @param {Player} p */
export function loanOut(p) {
  if (!winOpen()) return { m: 'Empréstimos só durante a janela de transferências.' };
  if (p.loan) return { m: 'Ele já está emprestado.' };
  const cands = G.teams.map((t, i) => i).filter((i) => i !== G.my && G.teams[i].div !== 'F' && G.teams[i].div !== 'E' && G.teams[i].rep < G.teams[G.my].rep + 5);
  if (!cands.length) return { m: 'Nenhum clube se interessou.' };
  const to = pick(cands);
  removeFromXI(G.my, p.id);
  p.loan = { from: G.my, w: p.w };
  p.t = to; p.lst = 0; delete p.pr;
  msg(`Empréstimo: ${p.n}`, `${p.n} foi emprestado ao ${G.teams[to].n} até o fim da temporada. O clube dele paga o salário.`);
  save();
  return { ok: 1, m: `${p.n} emprestado ao ${G.teams[to].n}` };
}

/** No fim da temporada, emprestados voltam aos clubes de origem. */
export function returnLoans() {
  /** @type {string[]} */
  const back = [];
  for (const p of Object.values(G.pl)) {
    if (!p.loan) continue;
    const { from, w } = p.loan;
    if (from === G.my || p.t === G.my) back.push(p.n);
    removeFromXI(p.t, p.id);
    p.t = from; p.w = w; delete p.loan;
  }
  return back;
}

/* ---------- vendas ---------- */
/** @param {number} oid */
export function acceptOffer(oid) {
  const o = G.offers.find((x) => x.id === oid);
  if (!o) return null;
  const p = P(o.pid);
  G.offers = G.offers.filter((x) => x !== o);
  if (!p || p.t !== G.my || p.loan) return null;
  removeFromXI(G.my, p.id);
  if (o.eu) return sellToEurope(p, o.eu, o.amt);
  p.t = o.from; p.lst = 0; p.cl = 0; delete p.pr;
  G.cash += o.amt;
  G.fin.push({ d: G.d, s: G.season, i: o.amt, o: 0, tr: 1 });
  msg(`Venda: ${p.n}`, `${p.n} foi vendido ao ${G.teams[o.from].n} por ${money(o.amt)}.`);
  save();
  return `${p.n} vendido por ${money(o.amt)}`;
}

/** @param {number} oid */
export function rejectOffer(oid) {
  const o = G.offers.find((x) => x.id === oid);
  G.offers = G.offers.filter((x) => x.id !== oid);
  const p = o && P(o.pid);
  if (p && o && o.eu) {
    p.mor = clamp(p.mor - (p.per === 'amb' ? 25 : 12), 0, 100);
    if (p.per === 'amb') p.unh = (p.unh || 0) + 3;
    fansAdd(4, `por segurar ${p.n}`);
    msg(`${p.n} fica, mas sente`, `${p.n} ficou muito abalado por perder a chance de jogar no ${o.eu}. A torcida aplaude a decisão de segurá-lo.`);
  } else if (p && p.per === 'amb' && o.amt >= value(p) && G.teams[o.from].rep > G.teams[G.my].rep) {
    p.mor = clamp(p.mor - 12, 0, 100);
    msg(`${p.n} ficou chateado`, `${p.n} queria a transferência para o ${G.teams[o.from].n} e não gostou da recusa.`);
  }
  save();
}

/** Propostas da IA pelos jogadores do usuário (uma vez por rodada, com a janela aberta). @param {Player} p @param {number} mult */
export function makeAIOffer(p, mult) {
  if (G.offers.some((o) => o.pid === p.id) || p.loan) return;
  const cands = G.teams.map((t, i) => i).filter((i) => i !== G.my && G.teams[i].div !== 'E' && Math.abs(G.teams[i].rep - G.teams[G.my].rep) < 20);
  if (!cands.length) return;
  const from = pick(cands);
  // clube rico pode pagar a multa rescisória
  if (p.cl && G.teams[from].rep >= G.teams[G.my].rep + 4 && p.cl <= value(p) * 1.6 && rnd() < 0.35) {
    removeFromXI(G.my, p.id);
    p.t = from; p.lst = 0; delete p.pr;
    G.cash += p.cl;
    G.fin.push({ d: G.d, s: G.season, i: p.cl, o: 0, tr: 1 });
    msg(`Multa paga: ${p.n}`, `O ${G.teams[from].n} pagou a multa rescisória de ${money(p.cl)} e ${p.n} aceitou a proposta. Não havia como segurar.`);
    p.cl = 0;
    return;
  }
  const amt = Math.round((value(p) * mult) / 10000) * 10000;
  const o = { id: G.mid, pid: p.id, from, amt, exp: G.lp + 3 };
  G.offers.push(o);
  msg(`Proposta por ${p.n}`, `O ${G.teams[from].n} ofereceu ${money(amt)} por ${p.n} (valor de mercado ${money(value(p))}). Responda em até 3 rodadas, pela caixa de entrada ou pelo Mercado.`, { offer: o.id });
}

/** Negócios entre clubes da IA durante a janela. Devolve as manchetes. */
/** Quanto acima da média da Série A um time da IA pode estar e ainda comprar. */
const AI_GAP = 4;

export function aiMarket() {
  /** @type {string[]} */
  const news = [];
  const br = G.teams.map((t, i) => i).filter((i) => i !== G.my && (G.teams[i].div === 'A' || G.teams[i].div === 'B'));
  /** @param {number} i */
  const xiOf = (i) => squad(i).sort((a, b) => b.ovr - a.ovr).slice(0, 11);
  const leagueXI = br.filter((i) => G.teams[i].div === 'A').reduce((s, i) => s + xiOf(i).reduce((a, p) => a + p.ovr, 0) / 11, 0) / Math.max(1, br.filter((i) => G.teams[i].div === 'A').length);
  for (let n = 0; n < 3; n++) {
    const buyer = pick(br);
    const bt = G.teams[buyer];
    const xi = xiOf(buyer);
    const xiAvg = xi.reduce((s, p) => s + p.ovr, 0) / 11;
    // time já muito acima da liga não vai às compras (evita supertimes que ganham tudo)
    if (xiAvg > leagueXI + AI_GAP || squad(buyer).length >= 30) continue;
    // reforça a posição mais carente: a do titular mais fraco
    const need = xi.slice().sort((a, b) => a.ovr - b.ovr)[0];
    const targets = Object.values(G.pl).filter((p) => p.t >= 0 && p.t !== buyer && p.t !== G.my && !p.loan && (!need || p.pos === need.pos)
      && G.teams[p.t].rep <= bt.rep - 2 && p.ovr >= xiAvg - 1 && p.ovr <= xiAvg + 6 && p.age <= 30);
    if (!targets.length) continue;
    const p = pick(targets);
    const from = p.t;
    const fee = p.cl && rnd() < 0.3 ? p.cl : Math.round((value(p) * (1 + rnd() * 0.3)) / 10000) * 10000;
    removeFromXI(from, p.id);
    p.t = buyer; p.c = ri(2, 4); p.w = Math.round(Math.max(p.w * 1.2, wageFor(p)) / 100) * 100; p.cl = 0;
    news.push(`${p.n} (${p.pos}, ${p.age}) trocou o ${G.teams[from].n} pelo ${bt.n} por ${money(fee)}`);
  }
  // clubes com elenco curto contratam livres
  br.forEach((i) => {
    if (squad(i).length >= 24 || rnd() >= 0.3) return;
    const fa = Object.values(G.pl).filter((p) => p.t < 0).sort((a, b) => b.ovr - a.ovr)[ri(0, 4)];
    if (fa) { fa.t = i; fa.c = ri(1, 3); }
  });
  return news;
}

/* ---------- renovação e dispensa ---------- */
/** @param {Player} p */
export const releaseCost = (p) => p.w * Math.max(1, p.c) * 12;

/** @param {Player} p */
export function release(p) {
  if (p.loan) return { m: 'Jogador emprestado não pode ser dispensado.' };
  const cost = releaseCost(p);
  if (cost > G.cash) return { m: 'Caixa insuficiente para a rescisão' };
  G.cash -= cost;
  p.t = -1; p.c = 0; p.lst = 0; p.cl = 0; delete p.pr;
  removeFromXI(G.my, p.id);
  msg('Dispensa', `${p.n} foi dispensado. Rescisão: ${money(cost)}.`);
  save();
  return { ok: 1, m: `${p.n} foi dispensado` };
}

/** @param {Player} p */
export const renewDemand = (p) => Math.round(Math.max(p.w * 1.1, wageFor(p) * (1 + (p.age <= 23 ? 0.1 : 0))) / 100) * 100;

/** @param {Player} p @param {number} wage @param {number} yrs @param {number} [clause] */
export function renew(p, wage, yrs, clause) {
  if (p.loan) return { m: 'Jogador emprestado não pode renovar com você.' };
  if (wageBill() - p.w + wage > G.wcap) return { m: 'Passa do teto salarial definido pela diretoria' };
  // multa baixa é atrativa para o jogador; multa alta exige salário maior
  if (clause && clause < value(p) * 1.2 && p.per !== 'amb') { /* aceita */ }
  else if (clause && clause > value(p) * 3 && wage < renewDemand(p) * 1.15) return { m: `${p.n} acha a multa alta demais para esse salário. Ofereça 15% a mais ou reduza a multa.` };
  p.w = wage; p.c = yrs; p.mor = clamp(p.mor + 6, 0, 100); p.cl = clause || 0;
  msg('Renovação', `${p.n} renovou por ${yrs} temporada(s), salário de ${money(wage)}/sem` + (clause ? `, multa rescisória de ${money(clause)}` : '') + '.');
  save();
  return { ok: 1, m: 'Contrato renovado' };
}

/* ---------- Europa ---------- */
/** O jogador deixa o futebol brasileiro. @param {Player} p @param {string} club @param {number} amt */
function sellToEurope(p, club, amt) {
  G.cash += amt;
  G.fin.push({ d: G.d, s: G.season, i: amt, o: 0, tr: 1 });
  G.euSold.unshift({ n: p.n, pos: p.pos, age: p.age, club, amt, s: G.season, from: G.my });
  legendCheck(p, `vendido ao ${club}`);
  delete G.pl[p.id];
  squad(G.my).forEach((q) => { q.mor = clamp(q.mor + (q.per === 'amb' ? -4 : -2), 0, 100); });
  fansAdd(amt >= 60000000 ? -6 : -3, `com a venda de ${p.n}`);
  if (amt >= 50000000) unlock('europa');
  chalEuro(amt);
  msg(`${p.n} vai para a Europa`, `${p.n} foi vendido ao ${club} por ${money(amt)}, a maior negociação do clube na temporada. O elenco sente a saída e parte da torcida reclama, mas o caixa agradece.`);
  save();
  return `${p.n} vendido ao ${club} por ${money(amt)}`;
}

/** Proposta milionária de um clube europeu: o grande dilema. Uma por janela, no máximo. */
export function europeOffer() {
  if (G.offers.some((o) => o.eu)) return;
  const cands = squad(G.my).filter((p) => !p.loan && p.age <= 25 && (p.ovr >= 71 || (p.age <= 21 && p.pot >= 79)));
  if (!cands.length) return;
  const p = cands.sort((a, b) => b.pot + b.ovr - a.pot - a.ovr)[0];
  const club = pick(EURO);
  const amt = Math.round(Math.max(value(p) * (2.2 + rnd() * 1.4), 25000000) / 500000) * 500000;
  const o = { id: G.mid, pid: p.id, from: -1, eu: club, amt, exp: G.lp + 2 };
  G.offers.push(o);
  p.mor = clamp(p.mor + 5, 0, 100);
  msg(`O ${club} quer ${p.n}!`, `O ${club} ofereceu ${money(amt)} por ${p.n} (valor de mercado ${money(value(p))}). Ele sonha em jogar na Europa: recusar pode abalar o jogador, aceitar enfraquece o time e irrita a torcida. Responda em até 2 rodadas.`, { offer: o.id });
}

/** Clubes da IA também perdem destaques para a Europa. Devolve manchetes. */
export function aiEurope() {
  /** @type {string[]} */
  const news = [];
  const stars = Object.values(G.pl).filter((p) => p.t >= 0 && p.t !== G.my && !p.loan && (G.teams[p.t].div === 'A' || G.teams[p.t].div === 'B') && p.age <= 25 && p.ovr >= 74);
  if (!stars.length || rnd() > 0.5) return news;
  const p = pick(stars);
  const club = pick(EURO);
  const amt = Math.round((value(p) * (2 + rnd())) / 500000) * 500000;
  removeFromXI(p.t, p.id);
  news.push(`${p.n} trocou o ${G.teams[p.t].n} pelo ${club} por ${money(amt)}`);
  G.euSold.unshift({ n: p.n, pos: p.pos, age: p.age, club, amt, s: G.season, from: p.t });
  if (G.euSold.length > 40) G.euSold.length = 40;
  delete G.pl[p.id];
  return news;
}
