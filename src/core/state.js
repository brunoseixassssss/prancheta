// Estado da carreira (G) e consultas básicas sobre ele.
// G é um "live binding": quem importa sempre enxerga o valor atual; só setG() troca o objeto.

export let G = null;
export function setG(x) { G = x; }

export const P = (id) => G.pl[id];
export const squad = (tid) => Object.values(G.pl).filter((p) => p.t === tid);
export const avail = (p) => p && !p.inj && !p.sus;
export const wageBill = () => squad(G.my).reduce((s, p) => s + p.w, 0);

/** Janela de transferências: pré-temporada (até a rodada 3) e rodadas 18 a 22. */
export const winOpen = () => G.r < 3 || (G.r >= 17 && G.r < 22);

export function msg(t, b, o) {
  G.inbox.unshift({ id: G.mid++, r: G.r, s: G.season, t, b, o: o || null, rd: 0 });
  if (G.inbox.length > 80) G.inbox.length = 80;
}

export function myFx(r) {
  const rd = G.fx[r];
  return rd ? rd.find((f) => f.h === G.my || f.a === G.my) : null;
}

/** Classificação calculada a partir dos jogos disputados. */
export function table() {
  const rows = G.teams.map((t, i) => ({ i, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, f: [] }));
  G.fx.forEach((rd) => rd.forEach((f) => {
    if (!f.done) return;
    const h = rows[f.h], a = rows[f.a];
    h.J++; a.J++; h.GP += f.hg; h.GC += f.ag; a.GP += f.ag; a.GC += f.hg;
    if (f.hg > f.ag) { h.V++; a.D++; h.P += 3; h.f.push('W'); a.f.push('D'); }
    else if (f.hg < f.ag) { a.V++; h.D++; a.P += 3; a.f.push('W'); h.f.push('D'); }
    else { h.E++; a.E++; h.P++; a.P++; h.f.push('E'); a.f.push('E'); }
  }));
  rows.forEach((r) => (r.SG = r.GP - r.GC));
  return rows.sort((a, b) => b.P - a.P || b.V - a.V || b.SG - a.SG || b.GP - a.GP || G.teams[b.i].rep - G.teams[a.i].rep);
}
export const posOf = (tb, tid) => tb.findIndex((r) => r.i === tid) + 1;
