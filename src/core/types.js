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
 * @property {number} [nt]      convocado para a Seleção (desfalca o clube)
 * @property {{ap:number, g:number}} [mc] jogos e gols pelo clube do usuário
 * @property {{s:number, t:string, ap:number, g:number, as:number, r:number}[]} [car] histórico por temporada
 *
 * @typedef {object} Team
 * @property {string} n
 * @property {string} c         cidade ou país
 * @property {string} s         sigla
 * @property {string} c1
 * @property {string} c2
 * @property {number} rep
 * @property {number} [base]   tamanho histórico do clube (a reputação volta para perto dele)
 * @property {string} div       A | B | F (estrangeiro)
 * @property {string} [cc]      país (clubes estrangeiros)
 * @property {string} form
 * @property {string} ment
 * @property {(number|null)[]|null} xi
 * @property {string[]} [roles]
 * @property {string} [reg]     regional do clube do interior
 * @property {string} [k]       padrão da camisa (ver core/kits.js); sem ele vale o uniforme tradicional ou o gerado
 * @property {string} [c3]      terceira cor do uniforme
 * @property {(number|null)[]} [pref] escalação escolhida pelo usuário
 * @property {(number|null)[]} [auto] última escalação ajustada pelo jogo
 * @property {number[]} [out]  titulares fora por lesão ou suspensão no último ajuste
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
 * @property {number} [att]     público
 * @property {number} [final]
 *
 * @typedef {object} CalDate
 * @property {string} t         L (campeonato) | C (copa)
 * @property {number} [lr]      rodada do campeonato
 * @property {number} [rr]      rodada dos estaduais (t = R)
 * @property {number} [fin]     finais dos estaduais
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
 * @property {number} fans      humor da torcida 0–100
 * @property {number} [rot]     rodízio automático dos cansados (1 ligado, 0 desligado)
 * @property {string[]} [rested] quem descansou no rodízio da última escalação
 * @property {string} focus     foco do treino
 * @property {{ck:number|null, fk:number|null, pk:number|null, mark:number}} setp cobradores e marcação individual
 * @property {Record<string, {n:string, lvl:number}>} staff comissão técnica
 * @property {any} [staffMk]
 * @property {string[]} ach     conquistas desta carreira
 * @property {any[]} papers     edições do Diário da Prancheta
 * @property {Record<string, any>} awards prêmios por temporada
 * @property {any[]} legends    Hall da Fama
 * @property {any[]} euSold     vendas para a Europa
 * @property {number} nt        técnico da Seleção (0/1)
 * @property {{w:number, d:number, l:number, games:any[]}} ntRec
 * @property {any} [ntPending]
 * @property {number} [ntOffer]
 * @property {number} [ntClear]
 * @property {{derbyL:number, unbeaten:number, z4at30:number}} stats
 * @property {any} copinha
 * @property {any} regional
 * @property {{id:string, end:number, done?:number}|null} [chal] desafio ativo
 */

export {};
