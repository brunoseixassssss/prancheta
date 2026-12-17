// Estado da carreira (G) e consultas básicas sobre ele.
// G é um "live binding": quem importa sempre enxerga o valor atual; só setG() troca o objeto.
/** @typedef {import('./types.js').Game} Game */
/** @typedef {import('./types.js').Player} Player */
/** @typedef {import('./types.js').Fixture} Fixture */

/** @type {Game} */
export let G = /** @type {any} */ (null);
/** @param {Game|null} x */
export function setG(x) { G = /** @type {Game} */ (x); }

/** @param {number|string} id @returns {Player} */
export const P = (id) => G.pl[id];
/** @param {number} tid @returns {Player[]} */
export const squad = (tid) => Object.values(G.pl).filter((p) => p.t === tid);
/** @param {Player|undefined|null} p */
export const avail = (p) => !!p && !p.inj && !p.sus && !p.nt;
export const wageBill = () => squad(G.my).reduce((s, p) => s + p.w, 0);
export const myDiv = () => G.teams[G.my].div;

/** Janela de transferências: pré-temporada (até a 3ª rodada) e entre a 18ª e a 22ª rodada. */
export const winOpen = () => G.lp < 3 || (G.lp >= 17 && G.lp < 22);

/** @param {string} t @param {string} b @param {any} [o] */
export function msg(t, b, o) {
  G.inbox.unshift({ id: G.mid++, d: G.d, lp: G.lp, s: G.season, t, b, o: o || null, rd: 0 });
  if (G.inbox.length > 100) G.inbox.length = 100;
}

/** Jogo do clube numa data do calendário. @param {number} d @param {number} [tid] */
export function fxOf(d, tid = G.my) {
  const c = G.cal[d];
  return c ? c.fx.find((f) => f.h === tid || f.a === tid) || null : null;
}
/** Próxima data (a partir de G.d) em que o clube do usuário joga. */
export function nextMyDate() {
  for (let d = G.d; d < G.cal.length; d++) if (fxOf(d)) return d;
  return -1;
}
export const seasonOver = () => G.d >= G.cal.length;

/** Classificação de uma divisão a partir dos jogos disputados. @param {string} div */
export function table(div) {
  const ids = G.teams.map((t, i) => (t.div === div ? i : -1)).filter((i) => i >= 0);
  /** @type {Record<number, any>} */
  const rows = {};
  ids.forEach((i) => (rows[i] = { i, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0, f: [] }));
  G.cal.forEach((c) => {
    if (c.t !== 'L') return;
    c.fx.forEach((f) => {
      if (!f.done || f.comp !== div || !rows[f.h] || !rows[f.a]) return;
      addResult(rows[f.h], rows[f.a], /** @type {number} */ (f.hg), /** @type {number} */ (f.ag));
    });
  });
  return sortRows(Object.values(rows));
}

/** @param {any} h @param {any} a @param {number} hg @param {number} ag */
export function addResult(h, a, hg, ag) {
  h.J++; a.J++; h.GP += hg; h.GC += ag; a.GP += ag; a.GC += hg;
  if (hg > ag) { h.V++; a.D++; h.P += 3; h.f.push('W'); a.f.push('D'); }
  else if (hg < ag) { a.V++; h.D++; a.P += 3; a.f.push('W'); h.f.push('D'); }
  else { h.E++; a.E++; h.P++; a.P++; h.f.push('E'); a.f.push('E'); }
  h.SG = h.GP - h.GC; a.SG = a.GP - a.GC;
}
/** @param {any[]} rows */
export const sortRows = (rows) => rows.sort((a, b) => b.P - a.P || b.V - a.V || b.SG - a.SG || b.GP - a.GP || G.teams[b.i].rep - G.teams[a.i].rep);
/** @param {any[]} tb @param {number} tid */
export const posOf = (tb, tid) => tb.findIndex((r) => r.i === tid) + 1;
