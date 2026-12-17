// Diário da Prancheta: o jornal que sai depois de cada rodada do campeonato, com manchetes sobre o seu trabalho.
import { G, P, table, posOf, myDiv } from './state.js';
import { COMP } from './constants.js';
import { pick, money } from './util.js';
import { fansText } from './world.js';

/** @param {string} s */
const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Monta a edição da rodada que acabou de ser disputada. @param {number} d data do calendário */
export function printPaper(d) {
  const c = /** @type {any} */ (G.cal[d]);
  if (!c || c.t !== 'L') return;
  const div = myDiv();
  const tb = table(div);
  const pos = posOf(tb, G.my);
  const me = G.teams[G.my];
  const f = c.fx.find((/** @type {any} */ x) => x.h === G.my || x.a === G.my);
  /** @type {{t:string,b:string,k?:string}[]} */
  const items = [];
  let head, sub, tone = 'n';
  if (f && f.done) {
    const home = f.h === G.my;
    const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
    const opp = G.teams[home ? f.a : f.h];
    const derby = opp.c === me.c;
    const scorers = (f.e || []).filter((/** @type {number[]} */ e) => (e[0] === 0) === home).map((/** @type {number[]} */ e) => P(e[1])).filter(Boolean);
    const star = scorers[0] ? scorers[0].n : null;
    if (gf > ga) {
      tone = 'w';
      head = gf - ga >= 3 ? pick([`ATROPELO! ${me.n} passa por cima do ${opp.n}`, `${gf} a ${ga}: show do ${me.n}`])
        : derby ? `O CLÁSSICO É ${me.s}! ${me.n} vence o ${opp.n}` : star ? `${star} decide e ${me.n} vence o ${opp.n}` : `${me.n} bate o ${opp.n} e ${pos <= 4 ? 'sonha alto' : 'respira'}`;
    } else if (gf < ga) {
      tone = 'l';
      head = ga - gf >= 3 ? pick([`VEXAME: ${me.n} leva ${ga} do ${opp.n}`, `Noite para esquecer: ${opp.n} ${ga} x ${gf} ${me.n}`])
        : derby ? `Clássico é do ${opp.n}; torcida do ${me.n} cobra ${G.mgr}` : `${me.n} tropeça diante do ${opp.n}`;
    } else {
      head = gf === 0 ? `${me.n} e ${opp.n} ficam no zero` : `Empate com gosto de ${pos <= 6 ? 'derrota' : 'ponto importante'} para o ${me.n}`;
    }
    sub = `${home ? `${me.s} ${gf} x ${ga} ${opp.s}` : `${opp.s} ${ga} x ${gf} ${me.s}`}${f.att ? ` · público de ${f.att.toLocaleString('pt-BR')}` : ''} · ${pos}º lugar na ${COMP[/** @type {'A'|'B'} */ (div)]}`;
  } else {
    head = `${COMP[/** @type {'A'|'B'} */ (div)]}: ${G.teams[tb[0].i].n} segue na ponta`;
    sub = `${G.lp}ª rodada`;
  }
  const lead = tb[0], second = tb[1];
  if (lead && second) items.push({ k: 'tab', t: 'Briga pelo título', b: lead.i === G.my ? `O ${me.n} lidera com ${lead.P} pontos, ${lead.P - second.P} à frente do ${G.teams[second.i].n}.` : `${G.teams[lead.i].n} lidera com ${lead.P} pontos. O ${G.teams[second.i].n} vem ${lead.P - second.P === 0 ? 'colado, empatado em pontos' : `${lead.P - second.P} atrás`}.` });
  const z = tb[16];
  if (z && G.lp >= 10) {
    const mine = tb.slice(16).some((r) => r.i === G.my);
    items.push({ k: 'z4', t: mine ? 'Alerta vermelho' : 'Zona de rebaixamento', b: mine ? `O ${me.n} está no Z4 com ${tb[pos - 1].P} pontos. A diretoria e a torcida esperam reação imediata.` : `${G.teams[z.i].n} abre o Z4 com ${z.P} pontos; ${G.teams[tb[15].i].n} é o primeiro fora, com ${tb[15].P}.` });
  }
  const art = Object.values(G.pl).filter((p) => p.t >= 0 && G.teams[p.t].div === div).sort((a, b) => b.g - a.g)[0];
  if (art && art.g) items.push({ k: 'art', t: 'Artilharia', b: `${art.n} (${G.teams[art.t].s}) lidera com ${art.g} gols.` });
  if (G.news.length && G.news[0]) items.push({ k: 'mer', t: 'Mercado', b: up(G.news[0]) + '.' });
  const eu = G.euSold[0];
  if (eu && eu.s === G.season && !items.some((x) => x.k === 'mer')) items.push({ k: 'eu', t: 'Rumo à Europa', b: `${eu.n} trocou o futebol brasileiro pelo ${eu.club} por ${money(eu.amt)}.` });
  // coluna do torcedor
  const col = G.fans >= 80 ? `"Esse time tem a cara da torcida. ${G.mgr} já é um dos nossos."`
    : G.fans >= 60 ? `"Dá para confiar. Falta pouco para esse time engrenar de vez."`
      : G.fans >= 40 ? `"Não estou convencido. Precisamos de mais atitude dentro de campo."`
        : G.fans >= 25 ? `"Assim não dá. ${G.mgr} precisa mostrar serviço logo."` : `"FORA, ${G.mgr.toUpperCase()}! A paciência acabou."`;
  items.push({ k: 'tor', t: `Voz da arquibancada · torcida ${fansText().toLowerCase()}`, b: col });
  // bastidores: chance de rumor sobre a Seleção ou sobre o treinador
  if (G.conf <= 25) items.push({ k: 'bas', t: 'Bastidores', b: `Conselheiros do ${me.n} já discutem nomes para substituir ${G.mgr}.` });
  else if (G.ntOffer) items.push({ k: 'bas', t: 'Bastidores', b: `A CBF observa ${G.mgr} para o comando da Seleção.` });
  G.papers.unshift({ s: G.season, lp: G.lp, head, sub, tone, items, rd: 0 });
  if (G.papers.length > 8) G.papers.length = 8;
}
