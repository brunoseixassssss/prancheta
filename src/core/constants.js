// Regras e tabelas fixas do jogo.

export const NCLUBS = 20;          // o calendário e as zonas da tabela assumem 20 clubes
export const ROUNDS = 38;
export const SAVE_KEY = 'prancheta-carreira-v1';

// Calibragem do motor de partida: base de gols esperados e sensibilidade à diferença de força.
export const XB = 1.15;
export const XD = 28;

export const POS = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'];
export const PN = { GOL: 'Goleiro', ZAG: 'Zagueiro', LAT: 'Lateral', VOL: 'Volante', MEI: 'Meia', ATA: 'Atacante' };

// Posições "vizinhas": jogar nelas rende 84%; fora delas, 62%; goleiro na linha (ou o contrário), 35%.
const REL = { GOL: [], ZAG: ['LAT', 'VOL'], LAT: ['ZAG', 'MEI'], VOL: ['ZAG', 'MEI'], MEI: ['VOL', 'ATA', 'LAT'], ATA: ['MEI'] };
export function fitPos(pp, slot) {
  if (pp === slot) return 1;
  if (pp === 'GOL' || slot === 'GOL') return 0.35;
  return REL[pp].includes(slot) ? 0.84 : 0.62;
}

// Formações: [posição, x%, y%] de cada vaga (y = 0 no ataque, 100 no próprio gol).
export const F = {
  '4-4-2': [['GOL', 50, 91], ['LAT', 86, 70], ['ZAG', 62, 76], ['ZAG', 38, 76], ['LAT', 14, 70], ['MEI', 86, 45], ['VOL', 61, 52], ['VOL', 39, 52], ['MEI', 14, 45], ['ATA', 62, 19], ['ATA', 38, 19]],
  '4-3-3': [['GOL', 50, 91], ['LAT', 86, 70], ['ZAG', 62, 76], ['ZAG', 38, 76], ['LAT', 14, 70], ['VOL', 50, 57], ['MEI', 72, 43], ['MEI', 28, 43], ['ATA', 83, 21], ['ATA', 50, 15], ['ATA', 17, 21]],
  '4-2-3-1': [['GOL', 50, 91], ['LAT', 86, 70], ['ZAG', 62, 76], ['ZAG', 38, 76], ['LAT', 14, 70], ['VOL', 62, 57], ['VOL', 38, 57], ['MEI', 84, 36], ['MEI', 50, 35], ['MEI', 16, 36], ['ATA', 50, 14]],
  '3-5-2': [['GOL', 50, 91], ['ZAG', 74, 75], ['ZAG', 50, 78], ['ZAG', 26, 75], ['LAT', 89, 48], ['VOL', 50, 58], ['MEI', 67, 42], ['MEI', 33, 42], ['LAT', 11, 48], ['ATA', 62, 17], ['ATA', 38, 17]],
  '5-3-2': [['GOL', 50, 91], ['LAT', 90, 63], ['ZAG', 70, 76], ['ZAG', 50, 79], ['ZAG', 30, 76], ['LAT', 10, 63], ['VOL', 50, 54], ['MEI', 72, 44], ['MEI', 28, 44], ['ATA', 62, 19], ['ATA', 38, 19]],
};

// Peso de cada posição em [ataque, meio-campo, defesa].
export const W = { GOL: [0, 0, 1.5], ZAG: [0.05, 0.25, 1], LAT: [0.3, 0.45, 0.6], VOL: [0.15, 1, 0.55], MEI: [0.6, 1, 0.15], ATA: [1.2, 0.25, 0] };

// Mentalidade: bônus em [ataque, meio, defesa].
export const MENT = { def: [-4, 0, 4], eq: [0, 0, 0], of: [4, 0, -4], pres: [2, 3, -2] };
export const MN = { def: 'Defensiva', eq: 'Equilibrada', of: 'Ofensiva', pres: 'Pressão alta' };

// Treino: recuperação física por rodada e multiplicador de evolução.
export const TR = { leve: { rec: 26, g: 0.6, n: 'Leve' }, normal: { rec: 20, g: 1, n: 'Normal' }, intensa: { rec: 14, g: 1.5, n: 'Intensa' } };

export const TGT = {
  3: 'Brigar pelo título (terminar no top 3)',
  6: 'Vaga continental (top 6)',
  10: 'Campanha segura (top 10)',
  14: 'Meio de tabela (top 14)',
  16: 'Evitar o rebaixamento (fora do Z4)',
};

// Nomes para jogadores gerados (livres, base e liga fictícia).
export const FIRST = ['Lucas', 'Gabriel', 'Matheus', 'Pedro', 'Rafael', 'Felipe', 'Bruno', 'Thiago', 'Diego', 'Caio', 'Vinícius', 'Gustavo', 'João', 'André', 'Leandro', 'Rodrigo', 'Eduardo', 'Igor', 'Danilo', 'Renan', 'Wesley', 'Everton', 'Alisson', 'Murilo', 'Davi', 'Samuel', 'Henrique', 'Victor', 'Luan', 'Kauã', 'Arthur', 'Enzo', 'Yago', 'Marcos', 'Fábio', 'Cauê', 'Ítalo', 'Jefferson', 'Wellington', 'Ramon', 'Douglas', 'Hugo', 'Otávio', 'Rian', 'Patrick', 'Nathan', 'Lorran', 'Breno', 'Jonathan', 'Erick', 'Anderson', 'Ruan', 'Wallace', 'Talles', 'Heitor', 'Paulo', 'Raul', 'Lázaro', 'Emerson', 'Cristian'];
export const LAST = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Araújo', 'Rocha', 'Barbosa', 'Moura', 'Cardoso', 'Teixeira', 'Nunes', 'Mendes', 'Freitas', 'Batista', 'Vieira', 'Dias', 'Moreira', 'Campos', 'Cunha', 'Pinto', 'Ramos', 'Reis', 'Farias', 'Monteiro', 'Andrade', 'Xavier', 'Brito', 'Sampaio', 'Queiroz', 'Macedo', 'Siqueira', 'Tavares', 'Prado', 'Valente', 'Bastos', 'Leite', 'Paiva', 'Assis', 'Matos', 'Fontes', 'Correia', 'Galvão', 'Peixoto', 'Bezerra', 'Coelho', 'Aragão'];
