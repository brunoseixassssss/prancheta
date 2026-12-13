// Regras e tabelas fixas do jogo.

export const NCLUBS = 20;          // clubes por divisão
export const ROUNDS = 38;          // rodadas por divisão
export const SAVE_KEY = 'prancheta-carreira-v3';

// Calibragem do motor de partida: base de gols esperados e sensibilidade à diferença de força.
export const XB = 1.15;
export const XD = 32;

export const POS = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'];
export const PN = { GOL: 'Goleiro', ZAG: 'Zagueiro', LAT: 'Lateral', VOL: 'Volante', MEI: 'Meia', ATA: 'Atacante' };

/* ---------- atributos ---------- */
export const ATTRS = ['fin', 'cab', 'dri', 'pas', 'cru', 'vis', 'mar', 'des', 'pos', 'vel', 'res', 'for', 'dec', 'ref'];
export const AN = {
  fin: 'Finalização', cab: 'Cabeceio', dri: 'Drible', pas: 'Passe', cru: 'Cruzamento', vis: 'Visão',
  mar: 'Marcação', des: 'Desarme', pos: 'Posicionamento', vel: 'Velocidade', res: 'Resistência', for: 'Força',
  dec: 'Decisão', ref: 'Reflexos',
};
export const AGROUPS = [
  ['Técnicos', ['fin', 'cab', 'dri', 'pas', 'cru']],
  ['Defensivos', ['mar', 'des', 'pos']],
  ['Físicos', ['vel', 'res', 'for']],
  ['Mentais', ['vis', 'dec']],
  ['Goleiro', ['ref']],
];
export const PHYS = ['vel', 'res', 'for'];

/* ---------- funções táticas ----------
   w: peso de cada atributo na nota da função
   c: contribuição para [ataque, meio-campo, defesa] do time */
export const ROLES = {
  gk: { n: 'Goleiro', pos: 'GOL', w: { ref: 3, pos: 2, dec: 1, for: 0.5 }, c: [0, 0, 1.5] },
  gkl: { n: 'Goleiro-líbero', pos: 'GOL', w: { ref: 2.5, pos: 1.5, pas: 1.5, vel: 1, dec: 1 }, c: [0, 0.15, 1.4] },
  zag: { n: 'Zagueiro', pos: 'ZAG', w: { mar: 3, des: 2.5, cab: 2, pos: 2, for: 1.5, vel: 1 }, c: [0.05, 0.2, 1] },
  zcon: { n: 'Zagueiro construtor', pos: 'ZAG', w: { mar: 2, des: 2, pos: 2, pas: 2, vis: 1, cab: 1 }, c: [0.08, 0.35, 0.9] },
  ldef: { n: 'Lateral defensivo', pos: 'LAT', w: { mar: 2.5, des: 2, pos: 2, vel: 1.5, res: 1.5 }, c: [0.15, 0.35, 0.8] },
  lof: { n: 'Lateral ofensivo', pos: 'LAT', w: { vel: 2.5, cru: 2.5, res: 2, dri: 1.5, des: 1, pas: 1 }, c: [0.45, 0.5, 0.4] },
  vmar: { n: 'Volante marcador', pos: 'VOL', w: { des: 3, mar: 2, pos: 2, res: 2, for: 1.5 }, c: [0.08, 0.8, 0.8] },
  vcon: { n: 'Volante construtor', pos: 'VOL', w: { pas: 3, vis: 2, dec: 2, des: 1.5, pos: 1.5 }, c: [0.2, 1.15, 0.45] },
  arm: { n: 'Meia armador', pos: 'MEI', w: { pas: 3, vis: 3, dec: 2, dri: 1.5 }, c: [0.5, 1.15, 0.12] },
  mat: { n: 'Meia atacante', pos: 'MEI', w: { fin: 2, dri: 2.5, vis: 1.5, dec: 1.5, pas: 1.5, vel: 1 }, c: [0.85, 0.75, 0.08] },
  pon: { n: 'Ponta', pos: 'MEI', w: { vel: 3, dri: 3, cru: 2, fin: 1.5 }, c: [0.9, 0.5, 0.08] },
  cen: { n: 'Centroavante', pos: 'ATA', w: { fin: 3, cab: 2.5, for: 2, pos: 2 }, c: [1.25, 0.15, 0] },
  mov: { n: 'Atacante móvel', pos: 'ATA', w: { fin: 2, dri: 2, pas: 2, vis: 1.5, vel: 1.5, dec: 1 }, c: [1, 0.5, 0] },
  pta: { n: 'Ponta-atacante', pos: 'ATA', w: { vel: 3, dri: 2.5, fin: 2, cru: 1 }, c: [1.1, 0.3, 0] },
};
/** Função "natural" de cada posição: usada para calcular o geral do jogador. */
export const BASE_ROLE = { GOL: 'gk', ZAG: 'zag', LAT: 'ldef', VOL: 'vmar', MEI: 'arm', ATA: 'cen' };
export const rolesOf = (pos) => Object.keys(ROLES).filter((k) => ROLES[k].pos === pos);

// Posições "vizinhas": jogar nelas rende 90%; fora delas, 78%; goleiro na linha (ou o contrário), 35%.
const REL = { GOL: [], ZAG: ['LAT', 'VOL'], LAT: ['ZAG', 'MEI'], VOL: ['ZAG', 'MEI'], MEI: ['VOL', 'ATA', 'LAT'], ATA: ['MEI'] };
export function fitPos(pp, slot) {
  if (pp === slot) return 1;
  if (pp === 'GOL' || slot === 'GOL') return 0.35;
  return REL[pp].includes(slot) ? 0.9 : 0.78;
}

// Formações: [posição, x%, y%] de cada vaga (y = 0 no ataque, 100 no próprio gol).
export const F = {
  '4-4-2': [['GOL', 50, 91], ['LAT', 86, 70], ['ZAG', 62, 76], ['ZAG', 38, 76], ['LAT', 14, 70], ['MEI', 86, 45], ['VOL', 61, 52], ['VOL', 39, 52], ['MEI', 14, 45], ['ATA', 62, 19], ['ATA', 38, 19]],
  '4-3-3': [['GOL', 50, 91], ['LAT', 86, 70], ['ZAG', 62, 76], ['ZAG', 38, 76], ['LAT', 14, 70], ['VOL', 50, 57], ['MEI', 72, 43], ['MEI', 28, 43], ['ATA', 83, 21], ['ATA', 50, 15], ['ATA', 17, 21]],
  '4-2-3-1': [['GOL', 50, 91], ['LAT', 86, 70], ['ZAG', 62, 76], ['ZAG', 38, 76], ['LAT', 14, 70], ['VOL', 62, 57], ['VOL', 38, 57], ['MEI', 84, 36], ['MEI', 50, 35], ['MEI', 16, 36], ['ATA', 50, 14]],
  '3-5-2': [['GOL', 50, 91], ['ZAG', 74, 75], ['ZAG', 50, 78], ['ZAG', 26, 75], ['LAT', 89, 48], ['VOL', 50, 58], ['MEI', 67, 42], ['MEI', 33, 42], ['LAT', 11, 48], ['ATA', 62, 17], ['ATA', 38, 17]],
  '5-3-2': [['GOL', 50, 91], ['LAT', 90, 63], ['ZAG', 70, 76], ['ZAG', 50, 79], ['ZAG', 30, 76], ['LAT', 10, 63], ['VOL', 50, 54], ['MEI', 72, 44], ['MEI', 28, 44], ['ATA', 62, 19], ['ATA', 38, 19]],
};

/** Funções padrão de cada vaga da formação, conforme a posição e o lado do campo. */
export function defaultRoles(form) {
  const slots = F[form];
  const nAta = slots.filter((s) => s[0] === 'ATA').length;
  let vol = 0, ata = 0;
  return slots.map(([pos, x, y]) => {
    const wide = x >= 78 || x <= 22;
    if (pos === 'GOL') return 'gk';
    if (pos === 'ZAG') return 'zag';
    if (pos === 'LAT') return y < 60 ? 'lof' : 'ldef';
    if (pos === 'VOL') return vol++ === 0 ? 'vmar' : 'vcon';
    if (pos === 'MEI') return wide ? 'pon' : y < 40 ? 'mat' : 'arm';
    if (wide) return 'pta';
    return nAta === 2 && ata++ === 1 ? 'mov' : 'cen';
  });
}

// Mentalidade: bônus em [ataque, meio, defesa].
export const MENT = { def: [-4, 0, 4], eq: [0, 0, 0], of: [4, 0, -4], pres: [2, 3, -2] };
export const MN = { def: 'Defensiva', eq: 'Equilibrada', of: 'Ofensiva', pres: 'Pressão alta' };

// Treino: recuperação física por rodada e multiplicador de evolução.
export const TR = { leve: { rec: 26, g: 0.6, n: 'Leve' }, normal: { rec: 20, g: 1, n: 'Normal' }, intensa: { rec: 14, g: 1.5, n: 'Intensa' } };

// Objetivos da diretoria por divisão: posição máxima aceitável -> texto.
export const TGT = {
  A: { 3: 'Brigar pelo título (terminar no top 3)', 6: 'Vaga na Libertadores (top 6)', 10: 'Campanha segura (top 10)', 14: 'Meio de tabela (top 14)', 16: 'Evitar o rebaixamento (fora do Z4)' },
  B: { 4: 'Conquistar o acesso (top 4)', 8: 'Brigar pelo acesso (top 8)', 12: 'Meio de tabela (top 12)', 16: 'Evitar a zona de rebaixamento (fora do Z4)' },
};

/* ---------- personalidade ---------- */
export const PERS = {
  pro: 'Profissional',
  amb: 'Ambicioso',
  tem: 'Temperamental',
  tra: 'Tranquilo',
  lid: 'Líder',
};

/* ---------- competições ---------- */
export const COMP = {
  A: 'Série A', B: 'Série B', cdb: 'Copa do Brasil', lib: 'Libertadores', sul: 'Sul-Americana',
};
// Datas de meio de semana: depois de quantas rodadas do campeonato cada jogo acontece.
export const CDB_AFTER = [3, 5, 9, 11, 16, 18, 24, 26, 31, 33];          // 5 fases de ida e volta
export const CONT_AFTER = [4, 6, 8, 10, 12, 14, 17, 19, 23, 25, 28, 30, 34]; // 6 de grupos + 3 fases ida/volta + final
export const CDB_STAGES = ['1ª fase', 'Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
export const CONT_STAGES = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
// Premiação por fase alcançada (índice = fases vencidas)
export const PRIZE = {
  cdb: [1500000, 2500000, 4000000, 7000000, 12000000, 20000000],
  lib: [3000000, 2000000, 3000000, 5000000, 9000000, 25000000],
  sul: [1500000, 1000000, 1500000, 2500000, 4500000, 12000000],
};

/* ---------- nomes para jogadores gerados ---------- */
export const FIRST = ['Lucas', 'Gabriel', 'Matheus', 'Pedro', 'Rafael', 'Felipe', 'Bruno', 'Thiago', 'Diego', 'Caio', 'Vinícius', 'Gustavo', 'João', 'André', 'Leandro', 'Rodrigo', 'Eduardo', 'Igor', 'Danilo', 'Renan', 'Wesley', 'Everton', 'Alisson', 'Murilo', 'Davi', 'Samuel', 'Henrique', 'Victor', 'Luan', 'Kauã', 'Arthur', 'Enzo', 'Yago', 'Marcos', 'Fábio', 'Cauê', 'Ítalo', 'Jefferson', 'Wellington', 'Ramon', 'Douglas', 'Hugo', 'Otávio', 'Rian', 'Patrick', 'Nathan', 'Lorran', 'Breno', 'Jonathan', 'Erick', 'Anderson', 'Ruan', 'Wallace', 'Talles', 'Heitor', 'Paulo', 'Raul', 'Lázaro', 'Emerson', 'Cristian'];
export const LAST = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Araújo', 'Rocha', 'Barbosa', 'Moura', 'Cardoso', 'Teixeira', 'Nunes', 'Mendes', 'Freitas', 'Batista', 'Vieira', 'Dias', 'Moreira', 'Campos', 'Cunha', 'Pinto', 'Ramos', 'Reis', 'Farias', 'Monteiro', 'Andrade', 'Xavier', 'Brito', 'Sampaio', 'Queiroz', 'Macedo', 'Siqueira', 'Tavares', 'Prado', 'Valente', 'Bastos', 'Leite', 'Paiva', 'Assis', 'Matos', 'Fontes', 'Correia', 'Galvão', 'Peixoto', 'Bezerra', 'Coelho', 'Aragão'];
export const FIRST_ES = ['Juan', 'Matías', 'Santiago', 'Nicolás', 'Facundo', 'Agustín', 'Lucas', 'Joaquín', 'Franco', 'Tomás', 'Diego', 'Sebastián', 'Gonzalo', 'Federico', 'Ignacio', 'Rodrigo', 'Martín', 'Lautaro', 'Ezequiel', 'Brian', 'Cristian', 'Andrés', 'Felipe', 'Camilo', 'Jhon', 'Kevin', 'Luis', 'Carlos', 'Jorge', 'Miguel', 'Alexis', 'Bryan', 'Jefferson', 'Yeferson', 'Renato', 'Paolo', 'Héctor', 'Óscar', 'Raúl', 'Emiliano'];
export const LAST_ES = ['González', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Pérez', 'García', 'Sánchez', 'Romero', 'Díaz', 'Álvarez', 'Torres', 'Ruiz', 'Ramírez', 'Flores', 'Benítez', 'Acosta', 'Medina', 'Herrera', 'Suárez', 'Aguirre', 'Giménez', 'Molina', 'Castro', 'Ortiz', 'Silva', 'Rojas', 'Núñez', 'Morales', 'Vargas', 'Cabrera', 'Ríos', 'Sosa', 'Cáceres', 'Paredes', 'Quintero', 'Mosquera', 'Valencia', 'Cuero', 'Vera'];
