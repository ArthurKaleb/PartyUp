# PARTY CLUB! 🎉

Jogo de festa multiplayer no navegador: um aparelho cria a sala (host/TV) e todo mundo entra pelo celular como controle, escaneando o QR Code ou digitando o código da sala — sem instalar nada, cada um com a própria internet.

Irmão bagunceiro do SUPER DUPER: mesma família visual pixel art retrô, paleta festa neon (roxo, rosa-choque, turquesa e amarelo-limão).

## Como jogar

1. Abra o `index.html` (ou a página publicada) no notebook/TV e clique em **CRIAR SALA NA TV**.
2. Escolha os minijogos no grid, na ordem que quiser jogar.
3. A galera escaneia o QR Code com o celular, entra só com o nome e joga com joystick + botão de ombrada. O herói é personalizado na tela inicial e já entra pronto.
4. Faltou gente? Na sala de espera dá pra colocar **bots** (− BOTS +) antes de começar.

## Minijogos (22)

- 🥊 **Sumô Maluco** — jogue todo mundo pra fora da plataforma
- 🌋 **O Chão É Lava** — último em pé vence
- 💣 **Pega-Pega Explosivo** — passe a bomba antes de explodir
- 👑 **Rei da Colina** — segure a coroa, derrube o rei
- ⭐ **Caça às Estrelas** — colete e roube estrelas na ombrada
- ☄️ **Chuva de Meteoros** — desvie e empurre os amigos pro perigo
- 🗿 **Estátua Musical** — dance e congele!
- 🪖 **Guerra de Tanques** — ombrada atira, 3 vidas
- 🏐 **Queimada Maluca** — pegue a bola e arremesse nos amigos
- 🚩 **Capture a Bandeira** — pegue no centro e leve pra sua base
- 🏎️ **Carrinhos Bate-Bate** — ombrada que acerta vale ponto
- 🎳 **Fuja do Bolão** — bola gigante rolando pela arena
- 🧟 **Pega-Pega Zumbi** — quem for pego vira zumbi
- 🪑 **Dança das Cadeiras** — sentou, salvou; sobrou em pé, perdeu vida
- 🎨 **Cor Certa** — corra pra cor anunciada antes do tempo acabar
- 🚦 **Luz Verde, Luz Vermelha** — ande no verde, congele no vermelho
- 💥 **Campo Minado** — revele casas seguras, fuja das minas
- 🎯 **Estoura Alvos** — dourado vale 3, bomba atordoa
- 🌈 **Rastro Mortal** — seu rastro é arma, o dos outros é armadilha
- ⚙️ **Serras Malucas** — desvie das serras que quicam pela arena
- 🧱 **Muro que Empurra** — passe pela abertura ou seja espremido
- 🖌️ **Pinte o Chão** — pinte mais casas que todo mundo

Eventos malucos mudam a rodada (chão de gelo, ventania, apagão), dá pra mandar emotes pelo celular que aparecem na TV, e quem cai vira fantasminha tomateiro. Placar entre rodadas, títulos engraçados pra todo mundo na tela final TODOS OS HERÓIS.

## Tecnologia

HTML/CSS/JS em arquivo único. Conexão host↔celulares via WebRTC (PeerJS) com fallback automático por relay MQTT. O host precisa manter a aba aberta durante a partida.
