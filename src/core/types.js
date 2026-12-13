// Tipos usados pela checagem do TypeScript (npm run typecheck). Este arquivo não gera código.

/**
 * @typedef {Record<string, number>} Attrs  fin, cab, dri, pas, cru, vis, mar, des, pos, vel, res, for, dec, ref (1–99)
 *
 * @typedef {object} Player
 * @property {number} id
 * @property {string} n         nome
 * @property {string} pos       GOL | ZAG | LAT | VOL | MEI | ATA
 * @property {number} age
 * @property {number} ovr       geral (calculado dos atributos)
 * @property {number} pot       potencial
 * @property {Attrs} a          atributos
 * @property {number} t         clube (-1 = livre)
 * @property {number} c         temporadas de contrato
 * @property {number} w         salário semanal
 * @property {number} fit       condição física 0–100
 * @property {number} mor       moral 0–100
 * @property {number} inj       rodadas de lesão
 * @property {number} sus       jogos de suspensão
 * @property {number} yc        amarelos na temporada
 * @property {number} g         gols no campeonato
 * @property {number} gc        gols em copas
 * @property {number} as        assistências
 * @property {number} ap        jogos
 * @property {number} rs        soma das notas
 * @property {number} lst       à venda (0/1)
 * @property {string} per       personalidade
 * @property {string} nat       nacionalidade (BRA, ARG...)
 * @property {number} [cl]      cláusula de rescisão
 * @property {{from:number, w:number}} [loan] emprestado (clube dono e salário original)
 * @property {number} [talk]    data da última conversa
 * @property {{n:number, s:number, until:number}} [pr] promessa de minutos
 * @property {number} [unh]     insatisfação (rodadas)
 *
 * @typedef {object} Team
 * @property {string} n
 * @property {string} c         cidade ou país
 * @property {string} s         sigla
 * @property {string} c1
 * @property {string} c2
 * @property {number} rep
 * @property {string} div       A | B | F (estrangeiro)
 * @property {string} [cc]      país (clubes estrangeiros)
 * @property {string} form
 * @property {string} ment
 * @property {(number|null)[]|null} xi
 * @property {string[]} [roles]
 *
 * @typedef {object} Fixture
 * @property {number} h
 * @property {number} a
 * @property {string} comp      A | B | cdb | lib | sul
 * @property {number} [hg]
 * @property {number} [ag]
 * @property {number} [done]
 * @property {number[][]} [e]   gols: [lado, jogador, minuto]
 * @property {number|null} [mm] melhor em campo
 * @property {number} [neutral]
 * @property {number[]} [pen]   pênaltis [mandante, visitante]
 *
 * @typedef {object} CalDate
 * @property {string} t         L (campeonato) | C (copa)
 * @property {number} [lr]      rodada do campeonato
 * @property {string} label
 * @property {Fixture[]} fx
 *
 * @typedef {object} Game
 * @property {number} v
 * @property {string} league
 * @property {string} mgr
 * @property {number} my
 * @property {number} season
 * @property {number} nid
 * @property {number} mid
 * @property {Team[]} teams
 * @property {Record<string, Player>} pl
 * @property {CalDate[]} cal
 * @property {number} d         próxima data do calendário
 * @property {number} lp        rodadas do campeonato já disputadas
 * @property {any} cups
 * @property {{lib:number[], sul:number[]}} qual
 * @property {number} cash
 * @property {number} wcap
 * @property {number} conf
 * @property {number} tgt
 * @property {string} train
 * @property {any[]} inbox
 * @property {any[]} offers
 * @property {any[]} fin
 * @property {any[]} hist
 * @property {Record<string, number>} gains
 * @property {Record<string, number>} known
 * @property {number[]} scout
 * @property {number} scoutLvl
 * @property {string[]} news
 * @property {{pre:number, post:number, risk?:number}} press
 * @property {number} fired
 * @property {string|null} [fireReason]
 * @property {any} [se]
 * @property {number} [wk]
 * @property {number} [t]
 */

export {};
