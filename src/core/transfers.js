// Mercado: compras, vendas, renovações e dispensas.
import { G, P, squad, wageBill, winOpen, msg } from './state.js';
import { rnd, clamp, money } from './util.js';
import { value, wageFor } from './players.js';
import { save } from './save.js';

const isKey = (p) => squad(p.t).sort((a, b) => b.ovr - a.ovr).slice(0, 11).includes(p);
const removeFromXI = (tid, pid) => { const t = G.teams[tid]; if (t.xi) t.xi = t.xi.map((x) => (x === pid ? null : x)); };

/** Quanto o clube dono pede pelo jogador (titulares custam mais). */
export const askFee = (p) => Math.round((value(p) * (isKey(p) ? 1.35 : 1.12)) / 10000) * 10000;

/** Salário mínimo que o jogador aceita (ir para clube menor custa mais caro). */
export function wantWage(p) {
  const diff = p.t >= 0 ? Math.max(0, G.teams[p.t].rep - G.teams[G.my].rep) : 0;
  return Math.round((Math.max(p.w * 1.12, wageFor(p)) * (1 + diff / 60)) / 100) * 100;
}

/**
 * Tenta contratar. Devolve { ok, m } e, quando houver contraproposta,
 * cf (valor que o clube aceita) ou cw (salário que o jogador quer).
 */
export function tryBuy(p, fee, wage, yrs) {
  const my = G.my, nm = p.n;
  if (p.t >= 0 && !winOpen()) return { m: 'A janela de transferências está fechada. Ela abre na pré-temporada (até a rodada 3) e entre as rodadas 18 e 22. Jogadores livres podem ser contratados a qualquer momento.' };
  if (fee > G.cash) return { m: 'Você não tem caixa suficiente para esse valor.' };
  if (wageBill() + wage > G.wcap) return { m: `A diretoria não aprova: a folha passaria do teto de ${money(G.wcap)} por semana.` };
  if (squad(my).length >= 32) return { m: 'O elenco já tem 32 jogadores. Venda ou dispense alguém antes.' };
  if (p.t >= 0) {
    const ask = askFee(p);
    if (fee < ask * (0.93 + rnd() * 0.07)) {
      if (fee >= ask * 0.7) return { m: `O ${G.teams[p.t].n} recusou, mas aceitaria ${money(ask)}.`, cf: ask };
      return { m: `O ${G.teams[p.t].n} recusou a proposta de imediato. O valor está muito abaixo do que esperam.` };
    }
  }
  const want = wantWage(p);
  if (wage < want) return { m: `O clube aceitou${p.t < 0 ? ' conversar' : ''}, mas ${nm} quer pelo menos ${money(want)} por semana.`, cw: want };
  if (p.t >= 0 && G.teams[p.t].rep - G.teams[my].rep > 14 && p.ovr >= 74 && wage < want * 1.4)
    return { m: `${nm} não quer trocar o ${G.teams[p.t].n} por um clube menor. Talvez com um salário bem maior.`, cw: Math.round((want * 1.4) / 100) * 100 };
  if (p.t >= 0) removeFromXI(p.t, p.id);
  G.cash -= fee;
  p.t = my; p.w = wage; p.c = yrs; p.lst = 0; p.mor = 72;
  G.fin.push({ r: G.r, s: G.season, i: 0, o: fee, tr: 1 });
  msg(`Contratação: ${nm}`, `${nm} (${p.pos}, ${p.ovr}) assinou por ${yrs} temporada(s), salário de ${money(wage)}/sem` + (fee ? `, custando ${money(fee)} ao ${G.teams[my].n}.` : '. Chegou de graça.'));
  save();
  return { ok: 1, m: `${nm} é o novo reforço do ${G.teams[my].n}!` };
}

/** Aceita uma proposta recebida. Devolve a mensagem para o usuário. */
export function acceptOffer(oid) {
  const o = G.offers.find((x) => x.id === oid);
  if (!o) return null;
  const p = P(o.pid);
  G.offers = G.offers.filter((x) => x !== o);
  if (!p || p.t !== G.my) return null;
  removeFromXI(G.my, p.id);
  p.t = o.from; p.lst = 0;
  G.cash += o.amt;
  G.fin.push({ r: G.r, s: G.season, i: o.amt, o: 0, tr: 1 });
  msg(`Venda: ${p.n}`, `${p.n} foi vendido ao ${G.teams[o.from].n} por ${money(o.amt)}.`);
  save();
  return `${p.n} vendido por ${money(o.amt)}`;
}

export function rejectOffer(oid) {
  G.offers = G.offers.filter((x) => x.id !== oid);
  save();
}

export const releaseCost = (p) => p.w * Math.max(1, p.c) * 12;

export function release(p) {
  const cost = releaseCost(p);
  if (cost > G.cash) return { m: 'Caixa insuficiente para a rescisão' };
  G.cash -= cost;
  p.t = -1; p.c = 0; p.lst = 0;
  removeFromXI(G.my, p.id);
  msg('Dispensa', `${p.n} foi dispensado. Rescisão: ${money(cost)}.`);
  save();
  return { ok: 1, m: `${p.n} foi dispensado` };
}

export const renewDemand = (p) => Math.round(Math.max(p.w * 1.1, wageFor(p) * (1 + (p.age <= 23 ? 0.1 : 0))) / 100) * 100;

export function renew(p, wage, yrs) {
  if (wageBill() - p.w + wage > G.wcap) return { m: 'Passa do teto salarial definido pela diretoria' };
  p.w = wage; p.c = yrs; p.mor = clamp(p.mor + 6, 0, 100);
  msg('Renovação', `${p.n} renovou por ${yrs} temporada(s), salário de ${money(wage)}/sem.`);
  save();
  return { ok: 1, m: 'Contrato renovado' };
}
