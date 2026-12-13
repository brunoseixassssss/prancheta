# Prancheta — Modo Carreira

Jogo de gerenciamento de futebol no navegador, no estilo Football Manager. Você assume um clube, define escalação e tática, acompanha as partidas narradas lance a lance, negocia no mercado e tenta não ser demitido pela diretoria, temporada após temporada.

**Jogue em:** https://brunoseixassssss.github.io/prancheta/

Roda 100% no navegador, sem servidor, e pode ser instalado no celular como app (PWA) para jogar offline.

## Funcionalidades

- **Carreira de treinador**: objetivo da diretoria conforme o tamanho do clube, confiança que sobe e desce com os resultados, demissão e propostas de outros clubes.
- **Tática**: 5 formações, 4 mentalidades (defensiva, equilibrada, ofensiva, pressão alta), escalação por toque no campo e intensidade de treino.
- **Partida ao vivo**: simulação minuto a minuto com narração, posse, finalizações, cartões, lesões, até 5 substituições e mudança de postura durante o jogo.
- **Liga completa**: 20 clubes, turno e returno (38 rodadas), classificação, artilharia e calendário.
- **Mercado**: janelas de transferência, propostas com contraproposta do clube e exigência salarial do jogador, propostas recebidas pelos seus jogadores, renovação e dispensa.
- **Finanças**: bilheteria, TV, patrocínio, folha salarial com teto definido pela diretoria e premiação no fim da temporada.
- **Várias temporadas**: evolução e declínio dos jogadores, aposentadorias, fim de contrato e jovens subindo da base.
- **Bases de dados trocáveis**: Série A 2027 (elencos reais), liga fictícia gerada ou um arquivo `.json` seu.
- **Save** automático no navegador, com exportação e importação em arquivo.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais recente.

```bash
npm install
npm run dev       # servidor de desenvolvimento em http://localhost:5173
npm run build     # gera a versão final em dist/
npm run preview   # testa o build localmente
npm run lint      # verifica o código com ESLint
```

## Publicar no GitHub Pages

1. Crie um repositório vazio no GitHub (por exemplo, `prancheta`).
2. Na pasta do projeto:
   ```bash
   git init
   git add .
   git commit -m "Primeira versão do Prancheta"
   git branch -M main
   git remote add origin https://github.com/brunoseixassssss/prancheta.git
   git push -u origin main
   ```
3. No repositório, vá em **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.

A cada `git push` na branch `main`, o workflow em `.github/workflows/deploy.yml` gera o build e publica em `https://brunoseixassssss.github.io/prancheta/`.

## Instalar como app

Com o jogo publicado (HTTPS), abra o endereço no celular e use **Adicionar à tela inicial** (Chrome: menu ⋮ → Instalar app; Safari: Compartilhar → Adicionar à Tela de Início). Depois do primeiro acesso, ele funciona offline.

## Estrutura

```
index.html                 casca da página
public/
  data/serie-a-2027.json   base de dados da Série A 2027
  manifest.webmanifest     configuração do app instalável
  sw.js                    service worker (modo offline)
  icons/                   ícones
src/
  main.js                  ponto de entrada
  styles.css               estilos
  core/                    regras do jogo (sem dependência da interface)
    constants.js           formações, pesos, mentalidades, objetivos
    state.js               estado da carreira e consultas (classificação, elenco)
    players.js             valor, salário, geração e escalação de jogadores
    engine.js              motor de partida
    career.js              rodadas, semana, diretoria, virada de temporada
    transfers.js           compras, vendas, renovações, dispensas
    datasets.js            bases de dados: carregar, gerar e validar
    save.js                salvar, carregar, exportar e importar
    util.js                utilitários
  ui/                      interface
    common.js              estado da tela, componentes, modal e navegação
    start.js               tela inicial
    views.js               telas da carreira
    match.js               partida ao vivo
    season.js              fim de temporada e demissão
```

A pasta `core/` não mexe no HTML (com exceção de `save.js`, que baixa o arquivo de save), então o motor pode ser testado de forma isolada.

## Formato da base de dados

Qualquer arquivo neste formato pode ser carregado na tela inicial em **Importar arquivo**:

```json
{
  "name": "Série A",
  "season": 2027,
  "source": "De onde vieram os dados",
  "clubs": [
    {
      "n": "Bahia", "c": "Salvador", "s": "BAH",
      "c1": "#0055a4", "c2": "#ffffff", "rep": 79,
      "players": [
        { "n": "Ronaldo", "pos": "GOL", "age": 30, "ovr": 74 },
        { "n": "Román Gómez", "pos": "LAT", "age": 23, "ovr": 74, "pot": 79 }
      ]
    }
  ]
}
```

| Campo | Significado |
|---|---|
| `n`, `c`, `s` | nome, cidade e sigla do clube |
| `c1`, `c2` | cores do escudo (fundo e detalhe) |
| `rep` | reputação de 1 a 100 (define força do objetivo, receitas e interesse do mercado) |
| `pos` | `GOL`, `ZAG`, `LAT`, `VOL`, `MEI` ou `ATA` |
| `ovr`, `pot` | geral e potencial (o potencial é opcional) |

Regras: exatamente 20 clubes, pelo menos 16 jogadores e 2 goleiros por clube.

## Sobre os dados reais

A base `serie-a-2027.json` usa elencos tirados da Wikipédia (setembro a dezembro de 2026; o do Fortaleza é de dezembro de 2025). As notas e idades são estimativas e os escudos são genéricos. Jogadores livres e da base são gerados pelo jogo.

Nomes de jogadores e marcas de clubes têm direitos de imagem e de marca. Para uso pessoal não há problema, mas antes de distribuir o jogo publicamente (e principalmente se houver monetização), considere publicar só com a liga fictícia e deixar a base real como arquivo opcional, como fazem jogos como o Brasfoot.

## Próximos passos

- Atributos detalhados (finalização, passe, marcação, velocidade…) e funções táticas
- Copa do Brasil, Libertadores e Série B com acesso e rebaixamento
- Visualização 2D da partida
- Olheiros e informação incompleta sobre jogadores
- Empréstimos, cláusulas e negociações entre clubes da IA
- Editor de base de dados dentro do jogo
- Migração para TypeScript e testes automatizados do motor
