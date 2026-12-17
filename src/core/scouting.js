// Olheiros: o quanto o usuário conhece cada jogador de fora do clube (0–100).
import { G, P, msg, myDiv } from './state.js';
import { ROLES, PN } from './constants.js';
import { money } from './util.js';
import { value, bestXI, teamRoles, eff } from './players.js';
/** @typedef {import('./types.js').Player} Player */

export const SCOUT_SLOTS = [2, 3, 5];          // jogadores observados ao mesmo tempo, por nível do departamento
export const SCOUT_GAIN = [30, 40, 55];        // conhecimento ganho por rodada
export const SCOUT_COST = [0, 3000000, 8000000]; // custo para subir de nível

/** Conhecimento inicial conforme onde o jogador atua. @param {Player} p */
function baseKnow(p) {
  if (p.t === G.my) return 100;
  if (p.t < 0) return 20;
  const d = G.teams[p.t].div;
  return d === myDiv() ? 40 : d === 'F' ? 10 : d === 'E' ? 30 : 25;
}
/** @param {Player} p */
export const know = (p) => (p.t === G.my ? 100 : Math.max(G.known[p.id] || 0, baseKnow(p)));
/** @param {number} id @param {number} v */
export const addKnow = (id, v) => { G.known[id] = Math.min(100, (G.known[id] || 0) + v); };

/** Faixa de geral que o usuário enxerga (fixa por jogador, sem revelar o valor no meio). @param {Player} p */
export function ovrRange(p) {
  const k = know(p);
  if (k >= 75) return [p.ovr, p.ovr];
  const w = k >= 50 ? 4 : k >= 25 ? 8 : 12;
  const off = (p.id * 7) % (w + 1);
  return [p.ovr - off, p.ovr - off + w];
}
/** @param {Player} p */
export function ovrTxt(p) { const [a, b] = ovrRange(p); return a === b ? String(a) : `${a}–${b}`; }
/** Número para colorir o selo do geral. @param {Player} p */
export function ovrMid(p) { const [a, b] = ovrRange(p); return Math.round((a + b) / 2); }

/** Atributo como o usuário enxerga. @param {Player} p @param {string} k */
export function attrTxt(p, k) {
  const kn = know(p);
  if (kn >= 75) return String(p.a[k]);
  if (kn >= 40) return '~' + Math.round(p.a[k] / 5) * 5;
  return '?';
}
/** @param {Player} p */
export function potTxt(p) {
  const k = know(p);
  if (p.t === G.my) return String(p.pot);
  if (k >= 100) return String(p.pot);
  if (k >= 60) return p.pot - 2 - (p.id % 3) + '–' + Math.min(99, p.pot + 2 + (p.id % 2));
  return '?';
}

export const scoutSlots = () => SCOUT_SLOTS[G.scoutLvl];

/** @param {number} id */
export function toggleScout(id) {
  if (G.scout.includes(id)) { G.scout = G.scout.filter((x) => x !== id); return { ok: 1, m: 'Observação cancelada' }; }
  if (G.scout.length >= scoutSlots()) return { m: `Seus olheiros já observam ${scoutSlots()} jogadores. Melhore o departamento na aba Clube ou cancele uma observação.` };
  G.scout.push(id);
  return { ok: 1, m: 'Olheiro designado. O relatório chega em algumas rodadas.' };
}

/** Avança as observações (uma vez por rodada do campeonato). */
export function scoutTick() {
  const gain = Math.round(SCOUT_GAIN[G.scoutLvl] * (1 + 0.1 * ((G.staff && G.staff.ana.lvl) || 1) - 0.1));
  for (const id of [...G.scout]) {
    const p = P(id);
    if (!p || p.t === G.my) { G.scout = G.scout.filter((x) => x !== id); continue; }
    addKnow(id, gain);
    if ((G.known[id] || 0) >= 100) {
      G.scout = G.scout.filter((x) => x !== id);
      msg(`Relatório do olheiro: ${p.n}`, report(p));
    }
  }
}

/** Texto do relatório com recomendação. @param {Player} p */
export function report(p) {
  const v = value(p);
  const r = p.ovr;
  const club = p.t >= 0 ? G.teams[p.t].n : 'sem clube';
  const fit = r >= 78 ? 'seria titular na maioria dos clubes da Série A' : r >= 70 ? 'tem nível para brigar por vaga num time da Série A' : r >= 62 ? 'é um bom nome para compor elenco' : 'ainda não tem nível para o seu time';
  const pot = p.pot - p.ovr >= 8 ? ` Tem margem grande de evolução (potencial ${p.pot}).` : '';
  const best = Object.keys(ROLES).filter((k) => ROLES[k].pos === p.pos).map((k) => ROLES[k].n).join(' ou ');
  return `${p.n} (${PN[p.pos]}, ${p.age} anos, ${club}): geral ${r}. ${fit[0].toUpperCase() + fit.slice(1)}.${pot} Rende melhor como ${best}. Valor estimado: ${money(v)}.`;
}

/** Os olheiros conhecem melhor os adversários depois de enfrentá-los. @param {number} tid */
export function sawTeam(tid) {
  for (const p of Object.values(G.pl)) if (p.t === tid) addKnow(p.id, 12);
}

/** Indicações por posição: bons jogadores em conta para o caixa do clube. @param {string} pos */
export function recommend(pos) {
  const budget = Math.max(G.cash * 0.8, 500000);
  const myBest = Object.values(G.pl).filter((p) => p.t === G.my && p.pos === pos).reduce((m, p) => Math.max(m, p.ovr), 0);
  const list = Object.values(G.pl)
    .filter((p) => p.t !== G.my && p.pos === pos && p.ovr >= myBest - 4 && value(p) <= budget)
    .sort((a, b) => (b.ovr + (b.pot - b.ovr) * 0.4) / Math.sqrt(value(b)) - (a.ovr + (a.pot - a.ovr) * 0.4) / Math.sqrt(value(a)))
    .slice(0, 4);
  list.forEach((p) => addKnow(p.id, 45));
  if (!list.length) return msg(`Indicações: ${PN[pos]}`, 'Os olheiros não encontraram nomes que caibam no orçamento e melhorem o elenco nessa posição.');
  msg(`Indicações: ${PN[pos]}`, 'Os olheiros recomendam: ' + list.map((p) => `${p.n} (${p.age} anos, ${p.t >= 0 ? G.teams[p.t].s : 'livre'}, cerca de ${money(value(p))})`).join('; ') + '. Procure os nomes no Mercado.');
}


/**
 * Relatório do adversário feito pelo analista de desempenho.
 * Quanto melhor o analista, mais itens e mais precisão.
 * @param {number} tid
 */
export function oppReport(tid) {
  const t = G.teams[tid];
  const lvl = (G.staff && G.staff.ana.lvl) || 1;
  const xi = /** @type {number[]} */ ((t.xi && t.xi.some((x) => x != null) ? t.xi : bestXI(tid)).filter((x) => x != null));
  const roles = teamRoles(tid);
  const ps = xi.map((id) => P(id)).filter(Boolean);
  const threat = ps.slice().sort((a, b) => b.a.fin + b.a.dri + b.a.vel - (a.a.fin + a.a.dri + a.a.vel))[0];
  const creator = ps.filter((p) => p !== threat).sort((a, b) => b.a.pas + b.a.vis - (a.a.pas + a.a.vis))[0];
  /** @param {string[]} pos */
  const sec = (pos) => { const l = ps.filter((p) => pos.includes(p.pos)); return l.length ? l.reduce((s, p) => s + p.ovr, 0) / l.length : 40; };
  const sectors = [['defesa', sec(['ZAG', 'LAT'])], ['meio-campo', sec(['VOL', 'MEI'])], ['ataque', sec(['ATA'])]].sort((a, b) => /** @type {number} */ (a[1]) - /** @type {number} */ (b[1]));
  const slow = ps.filter((p) => ['ZAG', 'LAT'].includes(p.pos)).sort((a, b) => a.a.vel - b.a.vel)[0];
  const air = ps.filter((p) => p.pos !== 'GOL').sort((a, b) => b.a.cab - a.a.cab)[0];
  const strength = ps.reduce((s, p, i) => s + eff(p, roles[i] || 'mat'), 0) / Math.max(1, ps.length);
  const items = [
    { t: 'Esquema provável', b: `${t.form}, mentalidade ${t.ment === 'of' ? 'ofensiva' : t.ment === 'def' ? 'defensiva' : 'equilibrada'}.` },
    { t: 'Perigo número 1', b: threat ? `${threat.n} (${threat.pos}): ${threat.a.vel >= 75 ? 'muito rápido, ' : ''}finalização ${lvl >= 2 ? threat.a.fin : '~' + Math.round(threat.a.fin / 10) * 10}. Considere marcação individual.` : '—' },
  ];
  if (lvl >= 2 && creator) items.push({ t: 'Quem organiza', b: `${creator.n} distribui o jogo. Pressionar a saída dele atrapalha o time.` });
  items.push({ t: 'Ponto fraco', b: `O setor mais frágil é ${sectors[0][0]}.` + (lvl >= 3 && slow ? ` ${slow.n} é lento: bolas em profundidade nas costas dele funcionam.` : '') });
  if (lvl >= 3 && air) items.push({ t: 'Bola aérea', b: `${air.n} é o mais forte pelo alto (cabeceio ${air.a.cab}). Cuidado nos escanteios.` });
  if (lvl >= 4) items.push({ t: 'Sugestão do analista', b: strength > 72 ? 'Time forte: jogue fechado e explore o contra-ataque.' : strength < 62 ? 'Adversário limitado: pressione desde o início.' : 'Jogo equilibrado: controle o meio-campo.' });
  return { lvl, items, strength: Math.round(strength) };
}
