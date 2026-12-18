# Prancheta — Modo Carreira

Jogo de gerenciamento de futebol no navegador, no estilo Football Manager. Você assume um clube, define escalação, funções táticas e mentalidade, acompanha as partidas num campo 2D com narração lance a lance, negocia no mercado, conversa com o elenco e tenta não ser demitido pela diretoria, temporada após temporada.

**Jogue em:** https://brunoseixassssss.github.io/prancheta/

Roda 100% no navegador, sem servidor, e pode ser instalado no celular como app (PWA) para jogar offline.

## Funcionalidades

- **Competições**: Séries A e B (turno e returno, acesso e rebaixamento de 4 clubes), Copa do Brasil (32 clubes, mata-mata de ida e volta com pênaltis), Libertadores e Sul-Americana (grupos de 4, mata-mata e final em campo neutro), num calendário único com jogos de meio de semana.
- **Atributos**: 14 atributos por jogador (finalização, cabeceio, drible, passe, cruzamento, visão, marcação, desarme, posicionamento, velocidade, resistência, força, decisão e reflexos). Cada jogador tem um estilo dentro da posição, e o geral é a nota na melhor função.
- **Funções táticas**: 14 funções (goleiro-líbero, zagueiro construtor, lateral ofensivo, volante construtor, meia armador, ponta, centroavante, atacante móvel…), 5 formações e 4 mentalidades.
- **Motor de partida**: os lances nascem de cruzamentos, passes em profundidade, dribles e chutes de longe, e cada um usa os atributos de quem cria, de quem finaliza, dos defensores e do goleiro. Cansaço, cartões, lesões e substituições também contam.
- **Partida em 2D**: os 22 jogadores e a bola se movem no campo conforme a posse e os lances, com placar, estatísticas e até 5 substituições.
- **Olheiros**: jogadores de outros clubes aparecem com o geral em faixa e atributos aproximados até serem observados. O departamento de olheiros tem 3 níveis, e os olheiros também indicam reforços por posição dentro do orçamento.
- **Gestão de pessoas**: personalidades (profissional, ambicioso, temperamental, tranquilo, líder), conversas individuais, promessas de minutos que podem ser cumpridas ou quebradas, jogadores insatisfeitos que pedem para sair e coletivas de imprensa antes e depois dos jogos.
- **Mercado**: janelas de transferência, contraproposta do clube, exigência salarial do jogador, trocas com jogador envolvido, multas rescisórias (pagando a multa, o clube não pode recusar), empréstimos nos dois sentidos e negócios entre os clubes da IA.
- **Finanças e diretoria**: bilheteria (maior em clássicos e jogos continentais), TV, patrocínio, premiação por fase nas copas, teto salarial, objetivos por divisão e demissão com propostas de outros clubes.
- **Várias temporadas**: evolução por atributo (mais rápida com treino intenso e empréstimo de jovens), declínio físico com a idade, aposentadorias, fim de contrato e jovens subindo da base.
- **Editor**: edita clubes (nome, sigla, cores, reputação) e jogadores (atributos, posição, idade, potencial, clube) da carreira atual, e exporta tudo como base de dados.
- **O futebol brasileiro de verdade**: estaduais e regionais no começo do ano (Paulistão, Carioca, Mineiro, Gaúcho, Copa Sul, Copa do Nordeste e Copa Verde, completados com clubes do interior), Copinha revelando joias do Sub-20, Datas FIFA que tiram convocados dos clubes e convite para comandar a Seleção.
- **Europa**: propostas milionárias por jovens destaques, com o dilema entre o caixa, o elenco e a torcida. Os rivais também perdem craques para o exterior.
- **Torcida como personagem**: humor de 0 a 100 que muda com resultados, clássicos, títulos e vendas; mexe no público, no patrocínio, no mando de campo e na paciência da diretoria.
- **Dia de jogo**: túnel com as escalações em cartas e o duelo da partida, noite com refletores, chuva que muda o jogo, público no estádio, VAR (gol anulado e pênalti revisado), linha de pressão ao vivo, replay dos gols, som de estádio sintetizado, narração falada e modo rádio.
- **Comissão técnica e treino**: auxiliar, preparador físico e analista de desempenho com níveis, relatório do adversário, foco de treino semanal, cobradores de bola parada e marcação individual.
- **Memória da carreira**: Diário da Prancheta a cada rodada, prêmios de fim de temporada (craque, revelação, artilheiro e seleção), histórico por jogador, Hall da Fama do clube, 16 conquistas e 6 desafios prontos.
- **Identidade visual**: escudos e uniformes gerados para cada clube, com estrelas pelos títulos conquistados na carreira e uniforme reserva quando as cores se confundem; radar de atributos e comparação de jogadores.
- **Bases de dados trocáveis**: Brasileirão 2027 (elencos reais), liga fictícia gerada ou um arquivo `.json` seu.

## Visual

Identidade "noite de estádio": azul-noite na estrutura, luz de refletor como desenho, ouro de taça para as ações e azul elétrico para informação. Tipografia em [DM Sans](https://fonts.google.com/specimen/DM+Sans), pesada e justa nos títulos e números, embutida em `src/fonts` sob a licença SIL Open Font License para o jogo funcionar offline. Tem tema claro e escuro, que seguem o sistema.

## Escudos e uniformes

O jogo não inclui escudos oficiais: eles são marcas registradas dos clubes. Os escudos são gerados a partir do uniforme tradicional de cada clube (cores e padrão da camisa, em `src/core/kits.js`), sem copiar nenhum logotipo. Na base de dados, cada clube pode ter `k` (padrão: `plain`, `vstripes`, `hoops`, `sash`, `band`, `halves`) e `c3` (terceira cor).

No Editor, cada clube aceita uma imagem de escudo escolhida pelo jogador. Essas imagens ficam só no navegador de quem importou (não entram no save exportado, na base de dados nem neste repositório) e podem ser levadas para outro aparelho com Exportar/Importar pacote.

## Balanceamento

`npm run balance -- 20 7 4` simula 20 temporadas (semente 7, clube de índice 4) com um técnico automático e imprime, ano a ano, média de gols, mando de campo, campeões, força média dos titulares, idade, tamanho do save, torcida e caixa. Calibração atual, em 4 sementes de 20 temporadas:

- força média dos titulares da Série A estável em torno de 75 (antes subia para 84);
- 8 a 9 campeões diferentes em 20 anos, campeão com no máximo uns 95 pontos;
- idade média perto de 25,5, artilheiro médio com uns 27 gols;
- o clube do usuário termina, em média, perto da posição que o elenco permite;
- save estável em torno de 1,6 MB antes da compressão (cerca de 170 KB no navegador).

O teste `tests/balance.test.js` vigia esses limites em 4 temporadas.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais recente.

```bash
npm install
npm run dev        # servidor de desenvolvimento em http://localhost:5173
npm run build      # gera a versão final em dist/
npm run preview    # testa o build localmente
npm run check      # ESLint + checagem de tipos + testes
```

## Testes e qualidade

- `npm test`: testes automatizados com o executor nativo do Node (`node:test`), sem dependências. Eles simulam temporadas inteiras e conferem o calendário (ninguém joga duas vezes na mesma data), as tabelas (pontos somam certo, 38 jogos por clube), a média de gols, os campeões das copas, o acesso e o rebaixamento, os estaduais, a Copinha, a Data FIFA, as vendas para a Europa, a migração de saves antigos, a reprodutibilidade com semente fixa, a geração de atributos, a escalação e as regras de mercado (janela, multa rescisória, empréstimo).
- `npm run typecheck`: o TypeScript confere os tipos do código JavaScript através de anotações JSDoc (os tipos principais estão em `src/core/types.js`).
- `npm run lint`: ESLint.

O workflow do GitHub Actions roda os três antes de cada publicação. Se algum falhar, o site não é atualizado.

## Publicação

A cada `git push` na branch `main`, o workflow em `.github/workflows/deploy.yml` testa, gera o build e publica no GitHub Pages.

## Instalar como app

Abra o endereço no celular e use **Adicionar à tela inicial** (Chrome: menu ⋮ → Instalar app; Safari: Compartilhar → Adicionar à Tela de Início). Depois do primeiro acesso, ele funciona offline.

## Estrutura

```
index.html                 casca da página
public/
  data/brasil-2027.json    base de dados: Séries A e B 2027 e clubes sul-americanos
  manifest.webmanifest     configuração do app instalável
  sw.js                    service worker (modo offline)
src/
  main.js                  ponto de entrada
  styles.css               estilos
  core/                    regras do jogo (sem dependência da interface)
    constants.js           atributos, funções táticas, formações, objetivos, calendário
    types.js               tipos (JSDoc) usados pela checagem do TypeScript
    state.js               estado da carreira e consultas (classificação, elenco)
    players.js             atributos, geral, valor, salário, geração e escalação
    engine.js              motor de partida e pênaltis
    competitions.js        calendário, Copa do Brasil, Libertadores e Sul-Americana
    career.js              avanço das datas, semana, diretoria, virada de temporada
    scouting.js            olheiros e informação incompleta
    people.js              conversas, promessas, insatisfação e coletivas
    transfers.js           compras, trocas, multas, empréstimos, vendas, IA
    datasets.js            bases de dados: carregar, gerar, validar e exportar
    save.js                salvar, carregar, exportar e importar
    util.js                utilitários
  ui/                      interface
    common.js              estado da tela, componentes, modal e navegação
    start.js               tela inicial
    views.js               telas da carreira
    cups.js                chaves e grupos das copas
    match.js               partida ao vivo
    pitch2d.js             campo 2D em canvas
    editor.js              editor de dados
    season.js              fim de temporada e demissão
tests/                     testes automatizados
```

## Formato da base de dados

Qualquer arquivo neste formato pode ser carregado na tela inicial em **Importar arquivo**. A aba **Clube → Exportar base de dados** gera um arquivo assim a partir da carreira atual.

```json
{
  "name": "Brasileirão",
  "season": 2027,
  "source": "De onde vieram os dados",
  "libertadores": ["Flamengo", "Palmeiras"],
  "divisions": [
    { "name": "Série A", "div": "A", "clubs": [
      { "n": "Bahia", "c": "Salvador", "s": "BAH", "c1": "#0055a4", "c2": "#ffffff", "rep": 79,
        "players": [
          { "n": "Ronaldo", "pos": "GOL", "age": 30, "ovr": 74 },
          { "n": "Román Gómez", "pos": "LAT", "age": 23, "ovr": 74, "pot": 79 },
          { "n": "Fulano", "pos": "MEI" }
        ] }
    ] },
    { "name": "Série B", "div": "B", "clubs": [] }
  ],
  "foreign": [
    { "n": "River Plate", "c": "Argentina", "cc": "ARG", "s": "RIV", "c1": "#ffffff", "c2": "#d50000", "rep": 86 }
  ]
}
```

| Campo | Significado |
|---|---|
| `n`, `c`, `s` | nome, cidade (ou país) e sigla do clube |
| `c1`, `c2` | cores do escudo (fundo e detalhe) |
| `rep` | reputação de 1 a 100 (define objetivo, receitas e força dos jogadores gerados) |
| `pos` | `GOL`, `ZAG`, `LAT`, `VOL`, `MEI` ou `ATA` |
| `age`, `ovr`, `pot` | idade, geral e potencial (opcionais: sem eles, o jogo estima pela reputação do clube) |
| `a` | atributos (opcional): `fin`, `cab`, `dri`, `pas`, `cru`, `vis`, `mar`, `des`, `pos`, `vel`, `res`, `for`, `dec`, `ref` |
| `libertadores`, `sulamericana` | nomes dos clubes da Série A classificados (opcional) |

Regras: 20 clubes por divisão. Elencos curtos são completados pelo jogo. Se faltar a Série B ou os estrangeiros, o jogo gera clubes fictícios. O formato antigo (`{ "clubs": [...] }`) continua aceito e vira a Série A.

## Sobre os dados reais

Os elencos vêm da Wikipédia: Série A de setembro a dezembro de 2026 (Fortaleza: dezembro de 2025) e Série B de abril a outubro de 2026. As notas e idades são estimativas. Na Série B, só os destaques têm nota definida e os demais são estimados pela reputação do clube. Maringá e São Bernardo têm elencos gerados, porque as páginas deles não tinham elenco atualizado. Os clubes estrangeiros são reais, com elencos gerados, e não seguem a lista real de classificados às copas. Os escudos são genéricos.

Nomes de jogadores e marcas de clubes têm direitos de imagem e de marca. Para uso pessoal não há problema, mas antes de distribuir o jogo comercialmente, considere publicar só com a liga fictícia e deixar a base real como arquivo opcional, como fazem jogos como o Brasfoot.

## Próximos passos

- Migrar os arquivos para `.ts` (hoje a checagem de tipos roda sobre JavaScript com JSDoc)
- Série C e estaduais
- Treino por foco (finalização, físico, tático) e comissão técnica
- Histórico de jogadores entre temporadas e prêmios individuais
- Mais variedade na narração e lances de bola parada
