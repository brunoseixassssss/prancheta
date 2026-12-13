// Carreira: criação, rodadas, semana, diretoria e virada de temporada.
import { G, setG, P, squad, wageBill, winOpen, msg, table, posOf } from './state.js';
import { F, POS, TR, TGT, ROUNDS } from './constants.js';
import { rnd, ri, clamp, pick, money } from './util.js';
import { value, addPlayer, genPlayer, bestXI, fixXI } from './players.js';
import { simulate, finalize } from './engine.js';
import { save } from './save.js';

export function newGame(mgr, my, ds) {
  setG({ v: 2, league: ds.name || 'Liga', mgr, my, season: ds.season || 2027, r: 0, nid: 1, teams: [], pl: {}, fx: [], cash: 0, wcap: 0, conf: 60, tgt: 10, train: 'normal', inbox: [], offers: [], fin: [], hist: [], gains: {}, mid: 1, fired: 0 });
  ds.clubs.forEach((c, i) => {
    G.teams.push({ n: c.n, c: c.c || '', s: c.s, c1: c.c1, c2: c.c2, rep: c.rep, form: pick(Object.keys(F)), ment: 'eq', xi: null });
    c.players.forEach((p) => addPlayer(p, i));
  });
  for (let i = 0; i < 45; i++) genPlayer(pick(POS), ri(52, 68), -1, ri(19, 33)).c = 0;
  G.teams.forEach((t, i) => { if (i !== my) t.xi = bestXI(i, t.form); });
  const t = G.teams[my];
  t.form = '4-3-3';
  t.xi = bestXI(my, t.form);
  G.cash = Math.round((t.rep * t.rep * 2200) / 100000) * 100000;
  G.wcap = Math.round((wageBill() * 1.12) / 1000) * 1000;
  genFixtures();
  setTarget();
  msg('Bem-vindo ao ' + t.n, `A diretoria do ${t.n} dá as boas-vindas a ${G.mgr}. O objetivo para a temporada é: ${TGT[G.tgt].toLowerCase()}. Você tem ${money(G.cash)} em caixa e teto salarial de ${money(G.wcap)} por semana. A janela de transferências está aberta até a rodada 3.`);
  const star = squad(my).sort((a, b) => b.ovr - a.ovr)[0];
  const kid = squad(my).filter((p) => p.age <= 20).sort((a, b) => b.pot - a.pot)[0];
  msg('Relatório do auxiliar técnico', `O destaque do elenco é ${star.n} (${star.pos}, ${star.ovr}).` + (kid ? ` Fique de olho em ${kid.n}, de ${kid.age} anos: tem potencial para chegar a ${kid.pot}.` : '') + ' Revise a escalação na aba Tática antes da estreia.');
  save();
}

/** Objetivo da diretoria conforme a reputação do clube entre os demais. */
export function setTarget() {
  const order = G.teams.map((t, i) => [t.rep, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  const rk = order.indexOf(G.my) + 1;
  G.tgt = rk <= 3 ? 3 : rk <= 6 ? 6 : rk <= 12 ? 10 : rk <= 16 ? 14 : 16;
}

/** Turno e returno pelo método do círculo. */
export function genFixtures() {
  const arr = G.teams.map((_, i) => i).sort(() => rnd() - 0.5);
  const n = arr.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const rd = [];
    for (let i = 0; i < n / 2; i++) {
      let h = arr[i], a = arr[n - 1 - i];
      if ((i === 0 && r % 2) || (i > 0 && (r + i) % 2)) [h, a] = [a, h];
      rd.push({ h, a });
    }
    rounds.push(rd);
    arr.splice(1, 0, arr.pop());
  }
  G.fx = [...rounds, ...rounds.map((rd) => rd.map((f) => ({ h: f.a, a: f.h })))];
}

/**
 * Encerra a rodada depois da partida do usuário: simula os outros jogos,
 * processa a semana e a diretoria. Devolve { r, res, fired }.
 */
export function finishRound(m) {
  finalize(m);
  const me = m.sides.find((s) => s.tid === G.my), op = m.sides.find((s) => s.tid !== G.my);
  const res = me.g > op.g ? 'W' : me.g < op.g ? 'D' : 'E';
  G.fx[G.r].forEach((f) => { if (f !== m.fx) simulate(f); });
  weekly();
  const fired = boardUpdate(res);
  const r = G.r;
  G.r++;
  if (G.teams[G.my].xi) fixXI();
  save();
  return { r, res, fired };
}

export function weekly() {
  const tr = TR[G.train] || TR.normal;
  const my = G.my;
  for (const p of Object.values(G.pl)) {
    const mine = p.t === my;
    const t = mine ? tr : TR.normal;
    p.fit = Math.min(100, p.fit + t.rec);
    if (p.inj > 0) p.inj--;
    if (p.t < 0) continue;
    if (p.age <= 24 && p.ovr < p.pot && rnd() < ((p.pot - p.ovr) / 45) * t.g * (p.age <= 20 ? 1.3 : 1)) {
      p.ovr++;
      if (mine) G.gains[p.id] = (G.gains[p.id] || 0) + 1;
    }
    if (p.age >= 31 && rnd() < (p.age >= 33 ? 0.05 : 0.025)) { p.ovr--; if (p.pot > p.ovr) p.pot = Math.max(p.ovr, p.pot - 1); }
    if (mine && G.train === 'intensa' && !p.inj && rnd() < 0.006) {
      p.inj = ri(1, 3);
      msg('Lesão no treino', `${p.n} se machucou no treino intenso e desfalca o time por ${p.inj} rodada(s).`);
    }
    p.mor += (65 - p.mor) * 0.05;
  }
  // finanças: TV, patrocínio e bilheteria (já somada em G.wk) contra salários
  const t = G.teams[my];
  const wages = wageBill();
  const tv = 220000, sp = t.rep * 2500;
  G.cash += tv + sp - wages;
  G.fin.push({ r: G.r, s: G.season, i: tv + sp + (G.wk || 0), o: wages });
  if (G.fin.length > 40) G.fin.shift();
  G.wk = 0;
  if ((G.r + 1) % 6 === 0) {
    const gs = Object.entries(G.gains).map(([id, v]) => (P(id) && P(id).t === my ? `${P(id).n} (+${v})` : null)).filter(Boolean);
    msg('Relatório de treinos', gs.length ? 'Evoluíram nas últimas semanas: ' + gs.join(', ') + '.' : 'Nenhum jogador evoluiu de forma visível nas últimas semanas. Treinos mais intensos aceleram a evolução dos jovens, mas cansam o elenco.');
    G.gains = {};
  }
  // propostas pelos jogadores do usuário e contratações da IA
  G.offers = G.offers.filter((o) => o.exp > G.r && P(o.pid) && P(o.pid).t === my);
  if (winOpen()) {
    const mine = squad(my);
    mine.filter((p) => p.lst).forEach((p) => { if (rnd() < 0.4) makeAIOffer(p, 0.75 + rnd() * 0.45); });
    if (rnd() < 0.18) { const p = pick(mine.filter((x) => x.ovr >= 64 && !x.lst)); if (p) makeAIOffer(p, 1.05 + rnd() * 0.4); }
    G.teams.forEach((tm, i) => {
      if (i === my || squad(i).length >= 24 || rnd() >= 0.3) return;
      const fa = Object.values(G.pl).filter((p) => p.t < 0).sort((a, b) => b.ovr - a.ovr)[ri(0, 4)];
      if (fa) { fa.t = i; fa.c = ri(1, 3); }
    });
  }
  if (G.r === 16) msg('Janela de transferências aberta', 'A janela do meio da temporada abriu e vai até a rodada 22. Bom momento para reforçar o elenco ou fazer caixa.');
  if (G.r === 1) msg('Janela fecha em breve', 'A janela de transferências fecha depois da próxima rodada.');
  if (G.r === 29) {
    const ex = squad(my).filter((p) => p.c <= 1);
    if (ex.length) msg('Contratos terminando', `Estes jogadores ficam livres no fim da temporada se não renovarem: ${ex.map((p) => p.n).join(', ')}. Renove pela ficha do jogador no Elenco.`);
  }
}

function makeAIOffer(p, mult) {
  if (G.offers.some((o) => o.pid === p.id)) return;
  const cands = G.teams.map((t, i) => i).filter((i) => i !== G.my && Math.abs(G.teams[i].rep - G.teams[G.my].rep) < 20);
  if (!cands.length) return;
  const from = pick(cands);
  const amt = Math.round((value(p) * mult) / 10000) * 10000;
  const o = { id: G.mid, pid: p.id, from, amt, exp: G.r + 3 };
  G.offers.push(o);
  msg(`Proposta por ${p.n}`, `O ${G.teams[from].n} ofereceu ${money(amt)} por ${p.n} (valor de mercado ${money(value(p))}). Responda em até 3 rodadas, pela caixa de entrada ou pelo Mercado.`, { offer: o.id });
}

/** Atualiza a confiança da diretoria. Devolve true se o técnico foi demitido. */
function boardUpdate(res) {
  const pos = posOf(table(), G.my);
  let d = res === 'W' ? 2 : res === 'D' ? -2 : 0;
  if (G.r >= 5) d += clamp((G.tgt - pos) * 0.4, -3, 3);
  G.conf = clamp(Math.round(G.conf + d), 0, 100);
  if (G.r >= 8 && G.conf <= 5) {
    G.fired = 1;
    G.fireReason = 'A diretoria perdeu a confiança no seu trabalho depois da sequência de maus resultados.';
    msg('Você foi demitido', G.fireReason);
    return true;
  }
  if (G.conf <= 20 && G.r % 4 === 0) msg('Recado da diretoria', 'A diretoria está preocupada com a campanha. Os resultados precisam melhorar logo.');
  return false;
}

/** Fecha a temporada uma única vez (premiação, veredito) e guarda o resumo em G.se. */
export function closeSeason() {
  if (G.se) return G.se;
  const tb = table();
  const pos = posOf(tb, G.my);
  const champ = tb[0].i;
  const prize = (21 - pos) * 900000 + (pos === 1 ? 8000000 : 0);
  G.cash += prize;
  const top = Object.values(G.pl).filter((p) => p.t >= 0).sort((a, b) => b.g - a.g)[0];
  let verdict, fired = false;
  if (pos > 16) { verdict = 'O time terminou na zona de rebaixamento. A diretoria decidiu encerrar o seu trabalho.'; fired = true; }
  else if (pos > G.tgt + 5) { verdict = `Terminar em ${pos}º ficou muito abaixo do objetivo (${TGT[G.tgt].toLowerCase()}). Você foi demitido.`; fired = true; }
  else if (pos <= G.tgt) { verdict = 'Objetivo cumprido! A diretoria está satisfeita e conta com você para a próxima temporada.'; G.conf = clamp(G.conf + 20, 0, 100); }
  else { verdict = 'O objetivo não foi cumprido, mas a diretoria vai te dar mais uma chance.'; G.conf = clamp(G.conf - 15, 0, 100); }
  G.hist.push({ s: G.season, pos, ch: champ, tg: G.tgt, club: G.my });
  G.se = { pos, prize, champ, top: top ? top.n + ' · ' + top.g : '—', verdict, fired };
  msg(`Fim da temporada ${G.season}`, `${G.teams[champ].n} foi campeão. O ${G.teams[G.my].n} terminou em ${pos}º e recebeu ${money(prize)} de premiação. Artilheiro: ${top ? top.n + ' (' + top.g + ' gols)' : '—'}. ${verdict}`);
  save();
  return G.se;
}

export const seasonOver = () => G.r >= ROUNDS;

export function newSeason() {
  G.season++;
  const my = G.my;
  const tb = table();
  tb.forEach((r, k) => { const t = G.teams[r.i]; t.rep = clamp(t.rep + (k === 0 ? 4 : k < 4 ? 2 : k > 15 ? -4 : k > 11 ? -1 : 0) + ri(-1, 1), 45, 92); });
  const gone = [], ret = [];
  for (const p of Object.values(G.pl)) {
    p.age++;
    if (p.t >= 0) p.c--;
    if (p.age >= 30) p.ovr -= ri(0, 2) + (p.age >= 33 ? ri(1, 3) : 0);
    else if (p.age <= 23 && p.ovr < p.pot) p.ovr += ri(0, 3);
    p.ovr = clamp(p.ovr, 35, 95);
    if (p.age >= 27 || p.pot < p.ovr) p.pot = Math.max(p.ovr, p.age >= 27 ? p.ovr : p.pot);
    p.g = p.as = p.ap = p.rs = p.yc = p.sus = 0;
    p.fit = 100; p.mor = 65; p.lst = 0;
    if (p.age >= 34 && rnd() < (p.age - 33) * 0.3) { if (p.t === my) ret.push(p.n); delete G.pl[p.id]; continue; }
    if (p.t >= 0 && p.c <= 0) {
      if (p.t === my) { gone.push(p.n); p.t = -1; p.c = 0; }
      else if (rnd() < 0.75) p.c = ri(1, 3);
      else { p.t = -1; p.c = 0; }
    }
    if (p.t < 0 && p.age >= 34) delete G.pl[p.id];
  }
  const youth = [];
  G.teams.forEach((t, i) => {
    const n = ri(2, 3);
    for (let k = 0; k < n; k++) {
      const p = genPlayer(pick(POS), 40 + t.rep * 0.25, i, ri(16, 17));
      p.pot = clamp(p.ovr + ri(10, 30), p.ovr, 94); p.c = 3; p.w = 1500;
      if (i === my) youth.push(p);
    }
    if (i === my) return;
    let sq = squad(i);
    while (sq.length > 28) { const w = sq.sort((a, b) => value(a) - value(b))[0]; w.t = -1; w.c = 0; sq = squad(i); }
    while (sq.length < 24) {
      const fa = Object.values(G.pl).filter((p) => p.t < 0).sort((a, b) => b.ovr - a.ovr)[0];
      if (fa && fa.ovr > 40 + t.rep * 0.3) { fa.t = i; fa.c = ri(1, 3); } else genPlayer(pick(POS), 46 + t.rep * 0.3, i);
      sq = squad(i);
    }
    t.form = rnd() < 0.3 ? pick(Object.keys(F)) : t.form;
  });
  for (let k = 0; k < 18; k++) genPlayer(pick(POS), ri(52, 70), -1, ri(19, 32)).c = 0;
  G.r = 0; G.se = null; G.offers = [];
  genFixtures();
  setTarget();
  G.wcap = Math.max(G.wcap, Math.round((wageBill() * 1.08) / 1000) * 1000);
  fixXI();
  let b = `Nova temporada, novo objetivo: ${TGT[G.tgt].toLowerCase()}. Teto salarial: ${money(G.wcap)}/sem.`;
  if (gone.length) b += ` Saíram ao fim do contrato: ${gone.join(', ')}.`;
  if (ret.length) b += ` Se aposentaram: ${ret.join(', ')}.`;
  if (youth.length) b += ` Subiram da base: ${youth.map((p) => `${p.n} (${p.pos}, ${p.age} anos, potencial ${p.pot})`).join('; ')}.`;
  msg(`Pré-temporada ${G.season}`, b);
  save();
}

/** Clubes que oferecem emprego depois de uma demissão. */
export function jobOffers() {
  const cur = G.teams[G.my].rep;
  return G.teams.map((t, i) => i).filter((i) => i !== G.my)
    .sort((a, b) => Math.abs(G.teams[a].rep - cur + 6) - Math.abs(G.teams[b].rep - cur + 6))
    .slice(0, 5).sort(() => rnd() - 0.5).slice(0, 3);
}

export function takeJob(i) {
  G.my = i; G.fired = 0; G.fireReason = null; G.conf = 55;
  setTarget();
  const t = G.teams[i];
  t.ment = 'eq';
  t.xi = bestXI(i, t.form);
  G.offers = [];
  G.cash = Math.round((t.rep * t.rep * 1500) / 100000) * 100000;
  G.wcap = Math.round((wageBill() * 1.1) / 1000) * 1000;
  msg('Novo desafio', `${G.mgr} é o novo técnico do ${t.n}. Objetivo: ${TGT[G.tgt].toLowerCase()}.`);
  save();
}
