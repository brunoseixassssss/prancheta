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
  sp: 'Paulistão', rj: 'Carioca', mg: 'Mineiro', rs: 'Gaúcho', ne: 'Copa do Nordeste', cov: 'Copa Verde', csul: 'Copa Sul', est: 'Estaduais', nt: 'Seleção',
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

/* ---------- estaduais e regionais ---------- */
export const CITY_UF = {
  'São Paulo': 'SP', Santos: 'SP', 'Bragança Paulista': 'SP', Mirassol: 'SP', 'Novo Horizonte': 'SP', Araraquara: 'SP', Limeira: 'SP',
  'São Bernardo do Campo': 'SP', 'Ribeirão Preto': 'SP', Campinas: 'SP', 'São José dos Campos': 'SP', 'Rio de Janeiro': 'RJ',
  'Belo Horizonte': 'MG', 'São João del-Rei': 'MG', 'Juiz de Fora': 'MG', 'Porto Alegre': 'RS', 'Caxias do Sul': 'RS',
  Curitiba: 'PR', 'Ponta Grossa': 'PR', Maringá: 'PR', Chapecó: 'SC', Criciúma: 'SC', Florianópolis: 'SC', Salvador: 'BA',
  Recife: 'PE', Fortaleza: 'CE', Maceió: 'AL', Natal: 'RN', 'Campina Grande': 'PB', Goiânia: 'GO', Cuiabá: 'MT', Belém: 'PA', Brasília: 'DF',
};
// Competições do início da temporada: quais estados entram, mínimo de clubes (completado com clubes do interior) e máximo.
export const REGIONS = [
  { k: 'sp', n: 'Paulistão', uf: ['SP'], min: 6, max: 8, city: 'São Paulo' },
  { k: 'rj', n: 'Campeonato Carioca', uf: ['RJ'], min: 6, max: 8, city: 'Rio de Janeiro' },
  { k: 'mg', n: 'Campeonato Mineiro', uf: ['MG'], min: 6, max: 8, city: 'Belo Horizonte' },
  { k: 'rs', n: 'Campeonato Gaúcho', uf: ['RS'], min: 6, max: 8, city: 'Porto Alegre' },
  { k: 'csul', n: 'Copa Sul', uf: ['PR', 'SC'], min: 6, max: 8, city: 'Curitiba' },
  { k: 'ne', n: 'Copa do Nordeste', uf: ['BA', 'PE', 'CE', 'AL', 'RN', 'PB'], min: 6, max: 8, city: 'Salvador' },
  { k: 'cov', n: 'Copa Verde', uf: ['GO', 'MT', 'PA', 'DF'], min: 6, max: 8, city: 'Goiânia' },
];
export const REGIONAL_ROUNDS = 7;
// Clubes do interior (fictícios) que completam os regionais
export const INTERIOR = ['Esporte Clube Serra Clara', 'Atlético Vila Serena', 'União Pedra Alta', 'Operário Lagoa Dourada', 'Comercial Bela Aurora', 'Ferroviário Morro Verde', 'América Arraial Velho', 'Associação Cachoeira Alta', 'Grêmio Campo Sereno', 'Nacional Porto das Garças', 'Esporte Clube Barra do Vento', 'Atlético Várzea Bonita'];

/* ---------- comissão técnica e foco de treino ---------- */
export const STAFF = {
  aux: { n: 'Auxiliar técnico', d: 'Organiza o time: melhora um pouco a força em campo.' },
  fis: { n: 'Preparador físico', d: 'Recupera mais a condição física entre os jogos e reduz lesões.' },
  ana: { n: 'Analista de desempenho', d: 'Relatórios mais precisos do adversário e olheiros mais rápidos.' },
};
export const staffWage = (/** @type {number} */ lvl) => 4000 * lvl * lvl;
export const FOCUS = {
  eq: { n: 'Equilibrado', a: [] },
  fin: { n: 'Finalização', a: ['fin', 'cab', 'dri'] },
  fis: { n: 'Físico', a: ['vel', 'res', 'for'] },
  bp: { n: 'Bola parada', a: ['cru', 'cab', 'fin'] },
  def: { n: 'Defensivo', a: ['mar', 'des', 'pos'] },
  tat: { n: 'Tático', a: ['vis', 'dec', 'pas'] },
};

/* ---------- Europa e seleções ---------- */
export const EURO = ['Benfica', 'Porto', 'Sporting', 'Real Madrid', 'Barcelona', 'Atlético de Madrid', 'Manchester City', 'Arsenal', 'Chelsea', 'Liverpool', 'Paris Saint-Germain', 'Juventus', 'Milan', 'Inter de Milão', 'Bayern de Munique', 'Borussia Dortmund', 'Ajax', 'PSV', 'Lyon', 'Monaco', 'Zenit', 'Al-Hilal'];
export const NATIONS = [['Argentina', 86], ['França', 87], ['Espanha', 87], ['Inglaterra', 85], ['Portugal', 84], ['Alemanha', 84], ['Uruguai', 80], ['Colômbia', 80], ['Itália', 82], ['Holanda', 82], ['Equador', 76], ['Paraguai', 75], ['Chile', 74], ['Peru', 72], ['Japão', 78], ['Marrocos', 79], ['México', 76], ['Estados Unidos', 76], ['Bolívia', 66], ['Venezuela', 70]];
export const FIFA_AFTER = [9, 21, 31];

/* ---------- conquistas e desafios ---------- */
export const ACH = {
  estreia: 'Primeira vitória',
  classico: 'Vencer um clássico',
  goleada: 'Vencer por 5 gols de diferença',
  virada: 'Vencer de virada',
  regional: 'Ganhar um estadual ou regional',
  cdb: 'Campeão da Copa do Brasil',
  lib: 'Campeão da Libertadores',
  sul: 'Campeão da Sul-Americana',
  serieA: 'Campeão brasileiro',
  acesso: 'Subir da Série B',
  europa: 'Vender um jogador à Europa por R$ 50 mi ou mais',
  copinha: 'Ganhar a Copinha',
  selecao: 'Assumir a Seleção Brasileira',
  invicto: 'Terminar o Brasileirão sem derrotas',
  triplice: 'Série A, Copa do Brasil e Libertadores na mesma temporada',
  fenix: 'Escapar do rebaixamento estando no Z4 depois da 30ª rodada',
};
export const CHALLENGES = [
  { id: 'salvacao', club: 'Vila Nova', t: 'Missão salvação', d: 'Assuma o Vila Nova, o elenco mais modesto da Série A, com pouco dinheiro, e termine fora do Z4.', seasons: 1, cash: 1500000 },
  { id: 'interior', club: 'Novorizontino', t: 'Do interior à América', d: 'Leve o Novorizontino ao top 6 da Série A, a zona da Libertadores, em até 3 temporadas.', seasons: 3 },
  { id: 'reconstrucao', club: 'Botafogo', t: 'Reconstrução', d: 'O Botafogo caiu e está endividado. Volte à Série A logo na primeira temporada.', seasons: 1, cash: -15000000 },
  { id: 'triplice', club: 'Flamengo', t: 'Tríplice coroa', d: 'Vença Série A, Copa do Brasil e Libertadores na mesma temporada, em até 3 temporadas.', seasons: 3 },
  { id: 'bavi', club: 'Bahia', t: 'Dono do Ba-Vi', d: 'Não perca nenhum clássico contra o Vitória na temporada e termine no top 6.', seasons: 1 },
  { id: 'joia', club: 'Athletic-MG', t: 'Fábrica de joias', d: 'Venda um jogador para a Europa por R$ 30 mi ou mais em até 2 temporadas.', seasons: 2 },
];
