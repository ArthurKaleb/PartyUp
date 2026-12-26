# PARTY CLUB! 🎉

Jogo de festa multiplayer no navegador, para **no máximo 4 jogadores** (host jogando + até 3 celulares): um aparelho cria a sala (host/TV) e a galera entra pelo celular como controle, escaneando o QR Code ou digitando o código da sala — sem instalar nada, cada um com a própria internet. Com a sala cheia, o próximo celular vê "Sala cheia! Máximo de 4 jogadores" e pode tentar de novo se alguém sair; quem já estava dentro e reconecta volta com o mesmo herói, sem contar como jogador novo.

Irmão bagunceiro do SUPER DUPER: mesma família visual pixel art retrô, paleta festa neon (roxo, rosa-choque, turquesa e amarelo-limão).

## Como jogar

1. Abra o `index.html` (ou a página publicada) no notebook/TV e clique em **CRIAR SALA NA TV**.
2. Escolha os minijogos no grid, na ordem que quiser jogar.
3. A galera escaneia o QR Code com o celular, entra só com o nome e joga com joystick + botão de ombrada. O herói é personalizado na tela inicial e já entra pronto.
4. Faltou gente? Na sala de espera dá pra colocar **bots** (− BOTS +) antes de começar — eles só completam a sala até 4 jogadores (host sozinho: até 3 bots; 2 humanos: até 2), e um bot sai sozinho se um humano entrar e lotar a sala. O lobby mostra a contagem `x/4 jogadores`.

## Minijogos (12)

Todos têm **dificuldade progressiva**: FASE 2 aos 20s e FASE 3 aos 38s, com aviso na tela — arena encolhe, perigos aceleram e entram elementos novos.

- 🥊 **Sumô Maluco** — plataforma encolhe e um braço giratório varre a arena
- 🌋 **O Chão É Lava** — blocos despencam e renascem da lava, onda acelera
- 💣 **Pega-Pega Explosivo** — pavio generoso com 4 vivos (~10s) que encurta a cada explosão; sobraram 2, duelo final em arena menor
- 🪖 **Guerra de Tanques** — tiro ricocheteia na parede, blocos orbitam, 4 vidas
- 🏐 **Queimada Maluca** — 2 bolas com 2 heróis, 3 com 3–4 (mais uma por fase, teto de jogadores+1); agarrar no instante certo atordoa quem lançou
- 🐔 **Pega as Galinhas!** — 4 cercados grandes nos cantos da fazenda (um por jogador, com plaquinha e contador) e o bando no terreiro de terra no centro: pegue galinhas (até 3 na cabeça) e leve pro seu cercado; ombrada derruba, dá pra roubar do cercado alheio (1 por entrada) e a dourada vale 3
- 🎳 **Fuja do Bolão** — na FASE 2 entra um segundo bolão menor e mais rápido
- 🧟 **Pega-Pega Zumbi** — zumbis aceleram, névoa fecha, infecção alcança mais longe
- 🎨 **Cor Certa** — tempo encurta a cada rodada e uma casa isca pisca pra enganar
- 🌈 **Rastro Mortal** — velocidade sobe, arena encolhe, rastro dura menos
- ⚙️ **Serras Malucas** — serras mudam de direção do nada e multiplicam
- 🖌️ **Pinte o Chão** — grade 10x6, a tinta apaga com o tempo, casa dourada pinta 3x3 e casa pintada nos 10s finais vale o dobro de verdade

Eventos malucos mudam a rodada (chão de gelo, ventania, apagão — menos no Cor Certa e no Zumbi, que já têm o próprio caos), dá pra mandar emotes pelo celular que aparecem na TV, e quem cai vira fantasminha tomateiro. Placar entre rodadas, títulos engraçados pra todo mundo na tela final TODOS OS HERÓIS.

**Balanceamento pra 2–4 heróis (26/12/2026):** spawns nos cantos/lados em todos os jogos (nunca enfileirados), plataforma do Sumô maior e encolhendo mais devagar, Lava com aviso mais longo e bots que fogem pro bloco vizinho, Zumbi inicial mais lento com névoa mais leve e pontuação que premia infectar, Serras com teto de jogadores+2, Rastro com vida de rastro menor e placar de rounds grande, e desempates por tempo sobrevivido/tempo na casa certa/KOs. Rodadas de eliminação duram em média 25–50s com 4 heróis.

## Tecnologia

`index.html` + `estilo.css` + `jogo.js` (lógica) + `rede.js` (transporte) + `peerjs.js`/`qrcode.js`. Conexão host↔celulares via WebRTC (PeerJS) com fallback automático por relay MQTT. O host precisa manter a aba aberta durante a partida. O teto de 4 jogadores é a constante `MAX_PLAYERS` em `jogo.js`, usada no lobby, nos bots e na recusa de entrada (a rede pergunta ao jogo antes de aceitar um celular novo).

## Assets trocáveis (pastas do projeto)

Tudo que é imagem mora em pasta própria, separado por jogo. Para trocar
qualquer visual, basta **substituir o arquivo mantendo o mesmo nome** no
repositório — sem mexer em código. Se um arquivo não existir, o jogo desenha
a versão em código automaticamente (fallback), então nada quebra.

```
capas/<jogo>.webp            capa do cartão no grid (640x360)
caras/                       rostos dos heróis (PNG, entram dinâmicos)
chapeus/                     chapéus dos heróis (PNG, entram dinâmicos)
assets/logo.png              logo do jogo
cenarios/<jogo>/fundo.webp   cenário completo da arena (1280x720)
cenarios/<jogo>/objetos/     objetos daquele jogo (PNG transparente)
```

Jogos: `sumo`, `lava`, `bomba`, `tanque`, `queimada`, `bolao`,
`zumbi`, `cores`, `rastro`, `serras`, `pintor`, `galinhas`.

Objetos ligados ao gameplay (trocar muda o jogo na hora):
`queimada/objetos/bola.png`, `bolao/objetos/bolao.png` e `bolao-pequeno.png`,
`serras/objetos/serra.png`, `bomba/objetos/bomba.png`,
`lava/objetos/bloco.png`.
Os demais objetos (árvore, barril, caixa, TNT, cacto, lápide, lanterna,
engrenagem, troncos, baldes de tinta etc.) são a biblioteca de props de cada
cenário, já desenhados dentro do `fundo.webp` — servem para montar um fundo
novo ou trocar junto com ele.

Tamanhos recomendados: fundo 1280x720 (WebP); objetos PNG com transparência
no dobro do tamanho de uso (ex.: bola 160x160, serra/bolão 320x320).
Efeitos (glow, partículas, névoa, rastro) continuam em código.

> Cache: os links de CSS/JS no `index.html` levam `?v=AAAAMMDDx` — a cada publicação nova, subir essa versão (ex.: `20261226b` → `20261226c`) pra ninguém ficar preso em arquivo velho no navegador.
