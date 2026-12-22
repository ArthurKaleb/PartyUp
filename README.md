# PARTY UP! 🎉

Jogo de festa multiplayer no navegador: um aparelho cria a sala (host/TV) e todo mundo entra pelo celular como controle, escaneando o QR Code ou digitando o código da sala — sem instalar nada, cada um com a própria internet.

Irmão bagunceiro do SUPER DUPER: mesma família visual pixel art retrô, paleta festa neon (roxo, rosa-choque, turquesa e amarelo-limão).

## Como jogar

1. Abra o `index.html` (ou a página publicada) no notebook/TV e clique em **CRIAR SALA NA TV**.
2. Escolha os minijogos no grid, na ordem que quiser jogar.
3. A galera escaneia o QR Code com o celular, entra só com o nome, monta o herói e joga com joystick + botão de ombrada.

## Minijogos (10)

- 🥊 **Sumô Maluco** — jogue todo mundo pra fora da plataforma
- 🌋 **O Chão É Lava** — último em pé vence
- 💣 **Pega-Pega Explosivo** — passe a bomba antes de explodir
- 👑 **Rei da Colina** — segure a coroa, derrube o rei
- ⭐ **Caça às Estrelas** — colete e roube estrelas na ombrada
- ☄️ **Chuva de Meteoros** — desvie e empurre os amigos pro perigo
- 🏎️ **Corrida Maluca** — óleo, foguete e buzina
- ⚽ **Futebol Maluco** — bola gigante, gols e empurrões
- 🗿 **Estátua Musical** — dance e congele!
- 🔦 **Desvia do Laser** — não seja pego pelo feixe

Power-ups caem na arena (turbo, escudo, ímã, gigante, mini), eventos malucos mudam a rodada (chão de gelo, ventania, apagão), dá pra mandar emotes pelo celular que aparecem na TV, e quem cai vira fantasminha tomateiro. Placar entre rodadas, títulos engraçados pra todo mundo na tela final TODOS OS HERÓIS e bots para treinar sozinho.

## Tecnologia

HTML/CSS/JS em arquivo único. Conexão host↔celulares via WebRTC (PeerJS) com fallback automático por relay MQTT. O host precisa manter a aba aberta durante a partida.
