// Bases de dados de ligas. Um "dataset" tem o formato:
// { name, season, source?, clubs: [{ n, c, s, c1, c2, rep, players: [{ n, pos, age, ovr, pot? }] }] }
import { NCLUBS, POS, FIRST, LAST } from './constants.js';
import { ri, clamp, pick, gauss } from './util.js';

const FICTIONAL = [
  ['Guanabara FC', 'Rio de Janeiro', 'GUA', '#c8102e', '#ffffff', 86],
  ['Ferroviária Paulista', 'São Paulo', 'FER', '#1d1d1d', '#f2f2f2', 85],
  ['Bandeirantes AC', 'São Paulo', 'BAN', '#0b3d91', '#f5c400', 83],
  ['Atlético Serrano', 'Belo Horizonte', 'ASE', '#2b2b2b', '#e0e0e0', 82],
  ['Grêmio Pampeiro', 'Porto Alegre', 'GPA', '#1565c0', '#111111', 80],
  ['Imperial do Rio', 'Rio de Janeiro', 'IMP', '#7b1f3a', '#ffffff', 79],
  ['Litoral EC', 'Salvador', 'LIT', '#0f5ea8', '#e03a3e', 76],
  ['Araucária FC', 'Curitiba', 'ARA', '#2e7d32', '#ffffff', 73],
  ['Baía de Todos', 'Salvador', 'BTS', '#d32f2f', '#111111', 71],
  ['Leões do Capibaribe', 'Recife', 'LEO', '#b71c1c', '#ffd600', 70],
  ['União Alencarina', 'Fortaleza', 'UNA', '#1e88e5', '#ffffff', 68],
  ['Tropeiros FC', 'Campinas', 'TRO', '#6d4c41', '#ffffff', 66],
  ['Cerrado EC', 'Goiânia', 'CER', '#558b2f', '#fdd835', 64],
  ['Operário Catarinense', 'Florianópolis', 'OPC', '#263238', '#4fc3f7', 63],
  ['Marajó AC', 'Belém', 'MAR', '#00897b', '#ffffff', 60],
  ['Pioneiros do Planalto', 'Brasília', 'PIO', '#f9a825', '#1a237e', 58],
  ['Vale do Paraíba EC', 'São José dos Campos', 'VAL', '#5e35b1', '#ffffff', 57],
  ['Real Potiguar', 'Natal', 'POT', '#ef6c00', '#111111', 56],
  ['Santos Dumont FC', 'Juiz de Fora', 'SDU', '#455a64', '#ffeb3b', 55],
  ['Sertão Clube', 'Campina Grande', 'SRT', '#8d6e63', '#fff3e0', 54],
];

/** Liga fictícia com elencos gerados na hora (cada carreira tem jogadores diferentes). */
export function fictionalDataset() {
  return {
    name: 'Liga Nacional',
    season: 2027,
    source: 'Clubes e jogadores fictícios gerados pelo jogo.',
    clubs: FICTIONAL.map(([n, c, s, c1, c2, rep]) => {
      const base = 50 + rep * 0.3;
      const comp = { GOL: 3, ZAG: 5, LAT: 4, VOL: 4, MEI: 5, ATA: 4 };
      const players = [];
      for (const pos in comp) {
        for (let i = 0; i < comp[pos]; i++) {
          const young = i === comp[pos] - 1;
          const age = young ? ri(17, 20) : ri(19, 34);
          const ovr = Math.round(clamp((i < 2 ? base + 3 : base - 3) + gauss() * 4.5 - (age <= 20 ? 6 : 0), 40, 90));
          players.push({ n: pick(FIRST) + ' ' + pick(LAST), pos, age, ovr });
        }
      }
      return { n, c, s, c1, c2, rep, players };
    }),
  };
}

/** Carrega a base que acompanha o jogo (pasta public/data). */
export async function loadBundled(file = 'data/serie-a-2027.json') {
  const r = await fetch(new URL(file, document.baseURI));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const d = await r.json();
  const err = validateDataset(d);
  if (err) throw new Error(err);
  return d;
}

/** Devolve uma mensagem de erro, ou null se a base for válida. */
export function validateDataset(d) {
  if (!d || !Array.isArray(d.clubs)) return 'O arquivo não tem a lista "clubs".';
  if (d.clubs.length !== NCLUBS) return `A liga precisa ter exatamente ${NCLUBS} clubes (o arquivo tem ${d.clubs.length}).`;
  const color = /^#[0-9a-fA-F]{3,8}$/;
  for (const c of d.clubs) {
    const nm = c && c.n ? `"${c.n}"` : 'sem nome';
    if (!c || typeof c.n !== 'string' || typeof c.s !== 'string') return `Clube ${nm}: faltam "n" (nome) ou "s" (sigla).`;
    if (!color.test(c.c1 || '') || !color.test(c.c2 || '')) return `Clube ${nm}: "c1" e "c2" devem ser cores como "#c8102e".`;
    if (!(c.rep >= 1 && c.rep <= 100)) return `Clube ${nm}: "rep" deve ir de 1 a 100.`;
    if (!Array.isArray(c.players) || c.players.length < 16) return `Clube ${nm}: precisa de pelo menos 16 jogadores.`;
    if (c.players.filter((p) => p.pos === 'GOL').length < 2) return `Clube ${nm}: precisa de pelo menos 2 goleiros.`;
    for (const p of c.players) {
      if (!p || typeof p.n !== 'string' || !POS.includes(p.pos)) return `Clube ${nm}: jogador com nome ou posição inválida (posições: ${POS.join(', ')}).`;
      if (!(p.age >= 15 && p.age <= 50) || !(p.ovr >= 30 && p.ovr <= 99)) return `Clube ${nm}: ${p.n} tem idade ou geral fora do intervalo.`;
      if (p.pot != null && !(p.pot >= p.ovr && p.pot <= 99)) return `Clube ${nm}: o potencial de ${p.n} deve ser entre o geral e 99.`;
    }
  }
  return null;
}
