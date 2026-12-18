// Uniformes tradicionais dos clubes brasileiros: cores e padrão da camisa principal.
// Serve de base para os escudos gerados e para as camisas no campo 2D. Não reproduz nenhum logotipo.
// Padrões: plain (lisa), vstripes (listras verticais), hoops (listras horizontais), sash (faixa diagonal),
// band (faixa horizontal no peito), halves (metade de cada cor).
// c1 = cor de fundo da camisa, c2 = cor do desenho, c3 = segunda cor do desenho (tricolores).

/** @typedef {{k:string, c1:string, c2:string, c3?:string}} Kit */

export const KIT_PATTERNS = ['plain', 'vstripes', 'hoops', 'sash', 'band', 'halves'];
export const KIT_NAMES = { plain: 'Lisa', vstripes: 'Listras verticais', hoops: 'Listras horizontais', sash: 'Faixa diagonal', band: 'Faixa no peito', halves: 'Meio a meio' };

/** @type {Record<string, Kit>} */
export const KITS = {
  // Série A 2027
  Flamengo: { k: 'hoops', c1: '#c8102e', c2: '#111111' },
  Palmeiras: { k: 'plain', c1: '#006437', c2: '#ffffff' },
  Cruzeiro: { k: 'plain', c1: '#003da5', c2: '#ffffff' },
  Fluminense: { k: 'vstripes', c1: '#7a1e3c', c2: '#ffffff', c3: '#00613c' },
  Bahia: { k: 'band', c1: '#ffffff', c2: '#0055a4', c3: '#d6001c' },
  'Atlético-MG': { k: 'vstripes', c1: '#ffffff', c2: '#111111' },
  'São Paulo': { k: 'band', c1: '#ffffff', c2: '#d50000', c3: '#111111' },
  Corinthians: { k: 'plain', c1: '#ffffff', c2: '#111111' },
  Santos: { k: 'plain', c1: '#ffffff', c2: '#111111' },
  Grêmio: { k: 'vstripes', c1: '#0d80bf', c2: '#ffffff', c3: '#111111' },
  'Vasco da Gama': { k: 'sash', c1: '#111111', c2: '#ffffff' },
  'Athletico-PR': { k: 'hoops', c1: '#c8102e', c2: '#111111' },
  'Red Bull Bragantino': { k: 'plain', c1: '#ffffff', c2: '#c8102e' },
  Vitória: { k: 'hoops', c1: '#d6001c', c2: '#111111' },
  Fortaleza: { k: 'hoops', c1: '#0033a0', c2: '#d6001c', c3: '#ffffff' },
  Coritiba: { k: 'band', c1: '#ffffff', c2: '#00613c' },
  Mirassol: { k: 'plain', c1: '#ffd100', c2: '#0a7a3a' },
  Juventude: { k: 'vstripes', c1: '#00843d', c2: '#ffffff' },
  Novorizontino: { k: 'plain', c1: '#ffd100', c2: '#111111' },
  'Vila Nova': { k: 'plain', c1: '#c8102e', c2: '#ffffff' },
  // Série B 2027
  Botafogo: { k: 'vstripes', c1: '#111111', c2: '#ffffff' },
  Internacional: { k: 'plain', c1: '#d50000', c2: '#ffffff' },
  Remo: { k: 'plain', c1: '#0d1f5c', c2: '#ffffff' },
  Chapecoense: { k: 'plain', c1: '#2e7d32', c2: '#ffffff' },
  Ceará: { k: 'vstripes', c1: '#111111', c2: '#ffffff' },
  Sport: { k: 'hoops', c1: '#d50000', c2: '#111111' },
  Náutico: { k: 'vstripes', c1: '#d50000', c2: '#ffffff' },
  'Santa Cruz': { k: 'hoops', c1: '#ffffff', c2: '#d50000', c3: '#111111' },
  'Inter de Limeira': { k: 'vstripes', c1: '#111111', c2: '#ffffff' },
  Criciúma: { k: 'vstripes', c1: '#ffd100', c2: '#111111' },
  CRB: { k: 'hoops', c1: '#d50000', c2: '#ffffff' },
  'Atlético-GO': { k: 'vstripes', c1: '#d50000', c2: '#111111' },
  'Operário-PR': { k: 'vstripes', c1: '#111111', c2: '#ffffff' },
  Goiás: { k: 'plain', c1: '#00843d', c2: '#ffffff' },
  Ferroviária: { k: 'plain', c1: '#7b1f3a', c2: '#ffffff' },
};

/**
 * Uniforme de um clube: o definido no próprio clube (editor ou base de dados), senão o tradicional da tabela.
 * Devolve null quando não há informação (o jogo então gera um desenho a partir do nome).
 * @param {any} t
 * @returns {Kit|null}
 */
export function kitOf(t) {
  if (!t) return null;
  if (t.k) return { k: t.k, c1: t.c1, c2: t.c2, c3: t.c3 };
  return KITS[t.n] || null;
}
