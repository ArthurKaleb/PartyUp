# PARTY CLUB

Jogo de festa multiplayer no navegador, para **no máximo 4 jogadores**.
Um aparelho cria a sala (host/TV) e os outros entram pelo celular como
controle, pelo QR Code ou pelo código da sala — sem instalar nada, cada
um com a própria internet. Com a sala cheia, o próximo celular vê
"Sala cheia! Máximo de 4 jogadores"; quem já estava dentro e reconecta
volta com o mesmo herói.

## Como jogar

1. Abra a página no notebook/TV e clique em **CRIAR SALA NA TV**.
2. Escolha os minijogos no grid, na ordem que quiser jogar.
3. A galera entra pelo celular com o nome e joga com joystick + botão.
   O herói é personalizado na tela inicial e já entra pronto.
4. Faltou gente? Na sala de espera dá pra colocar **bots** (− BOTS +);
   eles só completam a sala até 4 jogadores e saem se um humano lotar.

## Minijogos (19)

- **Pega-Pega Explosivo** — passe a bomba antes do pavio acabar
- **Guerra de Tanques** — tiro ricocheteia na parede, blocos orbitam
- **Pega-Pega Zumbi** — um bot zumbi surge da terra no meio e sai caçando;
  quem é pego vira zumbi também e o último humano vivo vence (o bot não
  ocupa vaga dos 4 jogadores)
- **Fuja do Dinossauro!** — corra pra direita desviando dos obstáculos;
  quanto mais tempo vivo, mais coisa aparece pra desviar
- **Pinte o Chão** — pinte mais casas que todo mundo; a tinta apaga
- **Pega as Galinhas!** — pegue galinhas e leve pro seu cercado; a
  dourada vale 3 e dá pra roubar do cercado alheio
- **Assalto ao Banco** — pegue o saque no banco, atravesse a rua
  fugindo do trânsito e deposite na sua van
- **Corrida de Carros** — circuito de kart, 5 voltas, botão é turbo
- **Futebol** — times, bola com física e chute carregável
- **Basquete** — quadra de rua, 3 bolas, arremesso carregável valendo
  x1/x2/x3 conforme a faixa; ombrada rouba a bola
- **Fuga da Prisão** — uma única chave dourada por vez no labirinto:
  pegue, leve até a sua porta e coloque duas chaves nela pra escapar,
  fugindo dos guardas robôs e dos lasers
- **Corrida de Obstáculos** — 4 trilhas de caverna, botão inverte a
  gravidade (chão ↔ teto) pra desviar das caixas; último vivo vence
- **Hora da Pizza** — monte o pedido do chef, asse no forno e entregue
  na sua bancada
- **Entrega nas Nuvens** — o avião nunca para: curve e solte a caixa
  de paraquedas calculando velocidade e vento pra pousar na ilha-alvo
- **Tênis 2 contra 2** — duplas, cada time no seu lado da rede;
  joystick mira e o botão rebate na hora certa
- **Caça ao Tesouro** — cave seguindo a dica (frio/morno/quente/
  fervendo), ache o baú e leve pro seu navio sem ser derrubado
- **Batalha de Katanas** ⭐ destaque — luta no dojô: corte, giro no
  3º golpe e power-ups (bomba, shuriken, katana flamejante, escudo, cura)
- **Rei do Castelo** — quebre o portão do rival, roube a coroa e leve
  pro seu castelo; catapulta, óleo fervendo e escada de cerco
- **Guerra dos Patos** — arena de plataformas estilo Duck Game: um
  tiro mata, pegue armas, atire e jogue a arma vazia no rival

Quem cai vira fantasminha tomateiro. No fim de cada jogo só o vencedor
aparece, grande e centralizado.

## Arquivos

- `index.html` + `estilo.css` — telas e visual
- `js/` — lógica dos 19 jogos em módulos numerados, bots, HUD e efeitos
- `rede.js` — conexão host ↔ celulares (WebRTC com fallback MQTT)
- `peerjs.js` / `qrcode.js` — bibliotecas de conexão e QR Code
- `Sons/` — trilhas de áudio + `Sons/trilhas.js` (mapa trilha → tela/jogo)

## Imagens (pastas do repositório)

Cenário, objeto, veículo e criatura são **imagem cartoon vista de cima**,
não desenho em código. Pra trocar um visual, substitua o arquivo mantendo
o mesmo nome — sem mexer em código. Se um arquivo faltar, o jogo usa um
desenho de reserva e nada quebra.

```
jogos/<jogo>.webp            capa do cartão no grid
cenas/<jogo>/fundo.webp      cenário da arena (1280×720)
cenas/<jogo>/objetos/*.png   objetos do jogo (PNG transparente)
caras/                       rostos dos heróis (entram dinâmicos)
chapeus/                     chapéus dos heróis (entram dinâmicos)
assets/logo party club.png   logo da tela inicial
Sons/*.mp3                   trilhas de áudio
```

Jogos: `bomba`, `tanque`, `zumbi`, `dinossauro`, `pintor`,
`galinhas`, `banco`, `corrida`, `futebol`, `basquete`, `prisao`,
`obstaculos`, `pizza`, `avioes`, `tenis`, `pirata`, `katana`, `castelo`, `patos`.

Em código ficam só: fundo de losangos da tela inicial, personagens
personalizáveis (forma, cor, rosto e chapéu), HUD/textos/botões e
efeitos (partículas, glow, sombras).

> Cache: os links de CSS/JS no `index.html` levam `?v=AAAAMMDDx` — a cada
> publicação, suba essa versão pra ninguém ficar preso em arquivo velho.
