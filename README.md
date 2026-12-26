# PARTY CLUB! 🎉

Jogo de festa multiplayer no navegador: um aparelho cria a sala (host/TV) e todo mundo entra pelo celular como controle, escaneando o QR Code ou digitando o código da sala — sem instalar nada, cada um com a própria internet.

Irmão bagunceiro do SUPER DUPER: mesma família visual pixel art retrô, paleta festa neon (roxo, rosa-choque, turquesa e amarelo-limão).

## Como jogar

1. Abra o `index.html` (ou a página publicada) no notebook/TV e clique em **CRIAR SALA NA TV**.
2. Escolha os minijogos no grid, na ordem que quiser jogar.
3. A galera escaneia o QR Code com o celular, entra só com o nome e joga com joystick + botão de ombrada. O herói é personalizado na tela inicial e já entra pronto.
4. Faltou gente? Na sala de espera dá pra colocar **bots** (− BOTS +) antes de começar.

## Minijogos (12)

Todos têm **dificuldade progressiva**: FASE 2 aos 20s e FASE 3 aos 38s, com aviso na tela — arena encolhe, perigos aceleram e entram elementos novos.

- 🥊 **Sumô Maluco** — plataforma encolhe e um braço giratório varre a arena
- 🌋 **O Chão É Lava** — blocos despencam e renascem da lava, onda acelera
- 💣 **Pega-Pega Explosivo** — cada explosão encurta o pavio e atordoa quem tá perto
- 🪖 **Guerra de Tanques** — tiro ricocheteia na parede, blocos orbitam, 3 vidas
- 🏐 **Queimada Maluca** — mais bolas entram nas fases, arremesso acelera
- 🐔 **Pega as Galinhas!** — pegue galinhas (até 3 na cabeça) e leve pro seu cercado; ombrada derruba, dá pra roubar do cercado alheio e a dourada vale 3
- 🎳 **Fuja do Bolão** — na FASE 2 entra um segundo bolão menor e mais rápido
- 🧟 **Pega-Pega Zumbi** — zumbis aceleram, névoa fecha, infecção alcança mais longe
- 🎨 **Cor Certa** — tempo encurta a cada rodada e uma casa isca pisca pra enganar
- 🌈 **Rastro Mortal** — velocidade sobe, arena encolhe, rastro dura menos
- ⚙️ **Serras Malucas** — serras mudam de direção do nada e multiplicam
- 🖌️ **Pinte o Chão** — a tinta apaga com o tempo, casa dourada pinta 3x3

Eventos malucos mudam a rodada (chão de gelo, ventania, apagão), dá pra mandar emotes pelo celular que aparecem na TV, e quem cai vira fantasminha tomateiro. Placar entre rodadas, títulos engraçados pra todo mundo na tela final TODOS OS HERÓIS.

## Tecnologia

HTML/CSS/JS em arquivo único. Conexão host↔celulares via WebRTC (PeerJS) com fallback automático por relay MQTT. O host precisa manter a aba aberta durante a partida.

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
