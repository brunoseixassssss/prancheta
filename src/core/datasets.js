// Bases de dados. Formato v2:
// { name, season, source?, libertadores?: [nomes], sulamericana?: [nomes],
//   divisions: [{ name, div: 'A'|'B', clubs: [{ n, c, s, c1, c2, k?, c3?, rep, players: [{ n, pos, age?, ovr?, pot?, a? }] }] }],
//   foreign?: [{ n, c, cc, s, c1, c2, rep }] }
// O formato antigo ({ clubs: [...] }) também é aceito: vira a Série A, e o resto é gerado.
import { KIT_PATTERNS } from './kits.js';
import { NCLUBS, POS, ATTRS, FIRST, LAST } from './constants.js';
import { G } from './state.js';
import { ri, clamp, pick, gauss } from './util.js';

const FICTIONAL_A = [
  ['Guanabara FC', 'Rio de Janeiro', 'GUA', '#c8102e', '#ffffff', 86], ['Ferroviária Paulista', 'São Paulo', 'FPA', '#1d1d1d', '#f2f2f2', 85],
  ['Bandeirantes AC', 'São Paulo', 'BAN', '#0b3d91', '#f5c400', 83], ['Atlético Serrano', 'Belo Horizonte', 'ASE', '#2b2b2b', '#e0e0e0', 82],
  ['Grêmio Pampeiro', 'Porto Alegre', 'GPA', '#1565c0', '#111111', 80], ['Imperial do Rio', 'Rio de Janeiro', 'IMP', '#7b1f3a', '#ffffff', 79],
  ['Litoral EC', 'Salvador', 'LIT', '#0f5ea8', '#e03a3e', 76], ['Araucária FC', 'Curitiba', 'ARA', '#2e7d32', '#ffffff', 73],
  ['Baía de Todos', 'Salvador', 'BTS', '#d32f2f', '#111111', 71], ['Leões do Capibaribe', 'Recife', 'LEO', '#b71c1c', '#ffd600', 70],
  ['União Alencarina', 'Fortaleza', 'UNA', '#1e88e5', '#ffffff', 68], ['Tropeiros FC', 'Campinas', 'TRO', '#6d4c41', '#ffffff', 66],
  ['Cerrado EC', 'Goiânia', 'CER', '#558b2f', '#fdd835', 64], ['Operário Catarinense', 'Florianópolis', 'OPC', '#263238', '#4fc3f7', 63],
  ['Marajó AC', 'Belém', 'MRJ', '#00897b', '#ffffff', 60], ['Pioneiros do Planalto', 'Brasília', 'PIO', '#f9a825', '#1a237e', 58],
  ['Vale do Paraíba EC', 'São José dos Campos', 'VAL', '#5e35b1', '#ffffff', 57], ['Real Potiguar', 'Natal', 'POT', '#ef6c00', '#111111', 56],
  ['Santos Dumont FC', 'Juiz de Fora', 'SDU', '#455a64', '#ffeb3b', 55], ['Sertão Clube', 'Campina Grande', 'SRT', '#8d6e63', '#fff3e0', 54],
];
const PREF_BR = ['Esporte Clube', 'Atlético', 'União', 'Operário', 'América', 'Comercial', 'Ferroviário', 'Associação', 'Grêmio', 'Sociedade Esportiva'];
const PLACE_BR = ['Vila Serena', 'Pedra Alta', 'Lagoa Dourada', 'Bela Aurora', 'Ribeira Funda', 'Morro Verde', 'Palmares do Norte', 'Arraial Velho', 'Cachoeira Alta', 'Campo Sereno', 'Porto das Garças', 'Serra Clara', 'Barra do Vento', 'Pau d\'Arco', 'Riacho Fundo do Sul', 'Monte Aprazível do Norte', 'Ilha Comprida do Sul', 'Várzea Bonita', 'Jacarandá', 'Boa Vista do Sertão'];
const PREF_ES = ['Club Atlético', 'Deportivo', 'Sporting', 'Unión', 'Independiente', 'Real', 'Universitario', 'Racing de'];
const PLACE_ES = ['Puerto Viejo', 'Sierra Alta', 'Valle Hermoso', 'Río Seco', 'Monte Claro', 'Las Palmeras', 'Loma Verde', 'Cerro Azul', 'Villa Esperanza', 'Llano Grande', 'Laguna Brava', 'Piedra Negra', 'Altamira del Sur', 'San Telmo Viejo', 'Quebrada Honda'];
const COUNTRIES = [['ARG', 'Argentina'], ['URU', 'Uruguai'], ['PAR', 'Paraguai'], ['CHI', 'Chile'], ['COL', 'Colômbia'], ['ECU', 'Equador'], ['PER', 'Peru'], ['BOL', 'Bolívia']];
const COLORS = [['#c8102e', '#ffffff'], ['#0b3d91', '#ffffff'], ['#111111', '#ffffff'], ['#2e7d32', '#ffffff'], ['#f9a825', '#111111'], ['#7b1f3a', '#ffffff'], ['#1e88e5', '#ffffff'], ['#ffffff', '#c8102e'], ['#5e35b1', '#ffffff'], ['#ef6c00', '#111111']];

/** Sigla de 3 letras a partir do nome. @param {string} n */
const code = (n) => (n.split(' ').pop() || n).normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();

/** @param {number} rep */
function fictPlayers(rep) {
  const base = 50 + rep * 0.3;
  const comp = { GOL: 3, ZAG: 5, LAT: 4, VOL: 4, MEI: 5, ATA: 4 };
  const players = [];
  for (const pos of POS) {
    const n = comp[/** @type {keyof typeof comp} */ (pos)];
    for (let i = 0; i < n; i++) {
      const age = i === n - 1 ? ri(17, 20) : ri(19, 34);
      const ovr = Math.round(clamp((i < 2 ? base + 3 : base - 3) + gauss() * 4.5 - (age <= 20 ? 6 : 0), 40, 90));
      players.push({ n: pick(FIRST) + ' ' + pick(LAST), pos, age, ovr });
    }
  }
  return players;
}

function fictionalB() {
  const used = new Set();
  return Array.from({ length: NCLUBS }, (_, i) => {
    let n;
    do n = pick(PREF_BR) + ' ' + pick(PLACE_BR); while (used.has(n));
    used.add(n);
    const [c1, c2] = pick(COLORS);
    const rep = 62 - i;
    return { n, c: n.split(' ').slice(-2).join(' '), s: code(n), c1, c2, rep, players: fictPlayers(rep - 2) };
  });
}

function fictionalForeign(count = 52) {
  const used = new Set();
  return Array.from({ length: count }, (_, i) => {
    let n;
    do n = pick(PREF_ES) + ' ' + pick(PLACE_ES); while (used.has(n));
    used.add(n);
    const [cc, cn] = pick(COUNTRIES);
    const [c1, c2] = pick(COLORS);
    return { n, c: cn, cc, s: code(n), c1, c2, rep: Math.round(84 - i * 0.45 + gauss() * 2) };
  });
}

/** Liga fictícia completa (clubes e jogadores gerados na hora). */
export function fictionalDataset() {
  return {
    name: 'Liga Nacional', season: 2027, source: 'Clubes e jogadores fictícios gerados pelo jogo.',
    divisions: [
      { name: 'Série A', div: 'A', clubs: FICTIONAL_A.map(([n, c, s, c1, c2, rep]) => ({ n, c, s, c1, c2, rep, players: fictPlayers(/** @type {number} */ (rep)) })) },
      { name: 'Série B', div: 'B', clubs: fictionalB() },
    ],
    foreign: fictionalForeign(),
  };
}

/** Carrega a base que acompanha o jogo (pasta public/data). */
export async function loadBundled(file = 'data/brasil-2027.json') {
  const r = await fetch(new URL(file, document.baseURI));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const res = prepareDataset(await r.json());
  if (res.err) throw new Error(res.err);
  return res.ds;
}

/**
 * Normaliza (formato antigo, partes faltando) e valida uma base.
 * @param {any} d @returns {{ds?: any, err?: string}}
 */
export function prepareDataset(d) {
  if (!d || typeof d !== 'object') return { err: 'O arquivo não é um objeto JSON.' };
  if (!d.divisions && Array.isArray(d.clubs)) d = { ...d, divisions: [{ name: d.name || 'Série A', div: 'A', clubs: d.clubs }] };
  if (!Array.isArray(d.divisions) || !d.divisions.length) return { err: 'O arquivo não tem a lista "divisions" (nem "clubs").' };
  const notes = [];
  if (d.divisions.length < 2) { d.divisions = [d.divisions[0], { name: 'Série B', div: 'B', clubs: fictionalB() }]; notes.push('Série B gerada pelo jogo.'); }
  d.divisions = d.divisions.slice(0, 2);
  d.divisions[0].div = 'A'; d.divisions[1].div = 'B';
  for (const dv of d.divisions) {
    const err = validateClubs(dv.clubs, dv.name || dv.div);
    if (err) return { err };
  }
  const f = Array.isArray(d.foreign) ? d.foreign : [];
  if (f.length < 51) { d.foreign = [...f, ...fictionalForeign(52 - f.length)]; if (!f.length) notes.push('Clubes estrangeiros gerados pelo jogo.'); }
  if (notes.length) d.source = [d.source, ...notes].filter(Boolean).join(' ');
  return { ds: d };
}

/** @param {any} clubs @param {string} name */
function validateClubs(clubs, name) {
  if (!Array.isArray(clubs) || clubs.length !== NCLUBS) return `${name}: precisa ter exatamente ${NCLUBS} clubes.`;
  const color = /^#[0-9a-fA-F]{3,8}$/;
  for (const c of clubs) {
    const nm = c && c.n ? `"${c.n}"` : 'sem nome';
    if (!c || typeof c.n !== 'string' || typeof c.s !== 'string') return `Clube ${nm}: faltam "n" (nome) ou "s" (sigla).`;
    if (!color.test(c.c1 || '') || !color.test(c.c2 || '')) return `Clube ${nm}: "c1" e "c2" devem ser cores como "#c8102e".`;
    if (!(c.rep >= 1 && c.rep <= 100)) return `Clube ${nm}: "rep" deve ir de 1 a 100.`;
    if (c.k != null && !KIT_PATTERNS.includes(c.k)) return `Clube ${nm}: "k" (uniforme) deve ser um destes: ${KIT_PATTERNS.join(', ')}.`;
    if (c.c3 != null && !color.test(c.c3)) return `Clube ${nm}: "c3" deve ser uma cor como "#c8102e".`;
    if (c.players != null && !Array.isArray(c.players)) return `Clube ${nm}: "players" deve ser uma lista.`;
    for (const p of c.players || []) {
      if (!p || typeof p.n !== 'string' || !POS.includes(p.pos)) return `Clube ${nm}: jogador com nome ou posição inválida (posições: ${POS.join(', ')}).`;
      if (p.age != null && !(p.age >= 15 && p.age <= 50)) return `Clube ${nm}: idade de ${p.n} fora do intervalo (15 a 50).`;
      if (p.ovr != null && !(p.ovr >= 30 && p.ovr <= 99)) return `Clube ${nm}: geral de ${p.n} fora do intervalo (30 a 99).`;
      if (p.pot != null && p.ovr != null && !(p.pot >= p.ovr && p.pot <= 99)) return `Clube ${nm}: o potencial de ${p.n} deve ficar entre o geral e 99.`;
      if (p.a != null && (typeof p.a !== 'object' || ATTRS.some((k) => !(p.a[k] >= 1 && p.a[k] <= 99)))) return `Clube ${nm}: atributos de ${p.n} incompletos ou fora de 1 a 99.`;
    }
  }
  return null;
}

/** Exporta a carreira atual como base de dados (para criar "patches" ou recomeçar com os dados editados). */
export function exportDataset() {
  /** @param {number} i */
  const club = (i) => {
    const t = G.teams[i];
    return {
      n: t.n, c: t.c, s: t.s, c1: t.c1, c2: t.c2, ...(t.k ? { k: t.k, ...(t.c3 ? { c3: t.c3 } : {}) } : {}), rep: t.rep,
      players: Object.values(G.pl).filter((p) => (p.t === i && !p.loan) || (p.loan && p.loan.from === i))
        .map((p) => ({ n: p.n, pos: p.pos, age: p.age, ovr: p.ovr, pot: p.pot, a: { ...p.a } })),
    };
  };
  const div = (/** @type {string} */ d) => G.teams.map((t, i) => (t.div === d ? i : -1)).filter((i) => i >= 0).map(club);
  return {
    name: G.league, season: G.season, source: `Exportado do Prancheta (temporada ${G.season}).`,
    divisions: [{ name: 'Série A', div: 'A', clubs: div('A') }, { name: 'Série B', div: 'B', clubs: div('B') }],
    foreign: G.teams.filter((t) => t.div === 'F').map((t) => ({ n: t.n, c: t.c, cc: t.cc, s: t.s, c1: t.c1, c2: t.c2, rep: t.rep })),
  };
}
