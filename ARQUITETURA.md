# ARQUITETURA — PARTY CLUB

Modularização feita em 31/12/2026 (Etapas 1–3): o antigo `jogo.js`
(10.577 linhas, versão `?v=20261231zi`, backup tag `backup-2026-12-31-zi`)
foi cortado em 32 arquivos em `js/`, **na mesma ordem em que o código
estava**. Nenhuma função, valor, nome visível, visual ou balanceamento
mudou — foi só mudança de arquivo. Bugs conhecidos continuam como estavam
(anotados no inventário da Etapa 1, fora do repo).

## Como os módulos se comunicam

- São **scripts clássicos** (sem `import`/`export`), carregados pelo
  `index.html` nesta ordem: `peerjs.js → qrcode.js → rede.js →
  Sons/trilhas.js → js/01-util.js … js/32-boot.js`, todos com o mesmo
  `?v=`. Sem `async`/`defer`.
- `const`/`let` de topo em script clássico vivem num escopo léxico
  **compartilhado entre os scripts da página**: quem define, define uma
  vez; quem usa, usa pelo nome (`Host`, `MODES`, `Sound`, `actx`,
  caches…). É o mesmo objeto pra todo mundo — nada é copiado.
- Cada arquivo começa com `'use strict';` (o arquivo único original era
  estrito inteiro; cada pedaço mantém o modo).
- **Nunca reordene os `<script>`** nem duplique um `const` de topo em
  dois arquivos: ordem errada = `ReferenceError`, nome duplicado quebra
  a página inteira. Ao publicar, suba o `?v=` de **todos** os scripts.
- Host (TV) e celular carregam a mesma página e os mesmos scripts;
  protocolo de rede, snapshot e input não mudam com a modularização.
- `rede.js` (transporte PeerJS + relay MQTT, expõe `window.io`/`SDNet`)
  e `Sons/trilhas.js` (música, expõe `window.Trilhas`, lê o global
  `Sound` do `03-som.js`) já eram módulos e não foram tocados.
  `estilo.css`, `manifest.json` e assets também não.

## O que cada arquivo faz

| Arquivo | Responsabilidade |
|---|---|
| `js/01-util.js` | Utilidades: `$ $$ clamp lerp rand irand pick dist esc`, `toast`, `show` |
| `js/02-avatar.js` | Formas/cores/rostos/chapéus dinâmicos, caches de imagem, desenho do herói (gel, EPX) |
| `js/03-som.js` | Objeto `Sound` (efeitos sintetizados) e pausa/retomada ao sair/voltar ao site |
| `js/04-fundo.js` | Fundo de losangos animado do menu/lobby |
| `js/05-estado.js` | `socket`, papel (host/pad), `Me`, skin salva no aparelho |
| `js/06-personalizar.js` | Tela PERSONALIZAR e prévia animada |
| `js/07-menu.js` | Menu inicial, `MODES=[]` (registro dos jogos), tela cheia |
| `js/08-pad.js` | Controle do celular: joystick, botão de ação, emotes, opções fixo/canhoto |
| `js/09-host.js` | Constantes, objeto `Host`, lobby/sala, bots no lobby, moldura/brilho, snapshot, teclado/toque do host |
| `js/10-fisica.js` | Partículas/textos flutuantes, dash/ombrada, física, eliminação/fantasma |
| `js/11-cenarios.js` | Base dos modos, cenários reserva desenhados, sprites, assets de cena (`drawScene`) |
| `js/12-galinhas-geo.js` | Geometria das Galinhas: tetradecágono, cercas, colisão e rota dos bots |
| `js/13-jogo-bomba.js` | Pega-Pega Explosivo |
| `js/14-jogo-tanque.js` | Guerra de Tanques |
| `js/15-jogo-zumbi.js` | Pega-Pega Zumbi |
| `js/16-jogo-dinossauro.js` | Fuja do Dinossauro! |
| `js/17-jogo-pintor.js` | Pinte o Chão |
| `js/18-jogo-galinhas.js` | Pega as Galinhas! |
| `js/19-banco-corrida-arte.js` | Arte/geometria compartilhada do Banco e da Corrida (antes dos dois jogos) |
| `js/20-jogo-banco.js` | Assalto ao Banco |
| `js/21-jogo-corrida.js` | Corrida de Carros |
| `js/22-jogo-futebol.js` | Futebol |
| `js/23-jogo-basquete.js` | Basquete |
| `js/24-jogo-prisao.js` | Fuga da Prisão (geometria, guardas, cenário reserva e modo) |
| `js/25-jogo-obstaculos.js` | Corrida de Obstáculos |
| `js/26-jogo-pizza.js` | Hora da Pizza |
| `js/34-jogo-avioes.js` | Entrega nas Nuvens (carrega depois do 26, antes do grid) |
| `js/35-jogo-tenis.js` | Tênis 2 contra 2 (idem) |
| `js/36-jogo-pirata.js` | Caça ao Tesouro (idem) |
| `js/37-jogo-katana.js` | Batalha de Katanas (idem) |
| `js/38-jogo-castelo.js` | Rei do Castelo (idem) |
| `js/39-jogo-patos.js` | Guerra dos Patos (idem; herói oculto, personagem é o pato) |
| `js/27-escolha.js` | Grid ESCOLHA OS JOGOS e miniaturas |
| `js/28-extras.js` | Eventos malucos |
| `js/29-bots.js` | Cérebro comum dos bots (`updateBots`; o `botThink` de cada jogo fica no arquivo do jogo) |
| `js/30-festa.js` | Fluxo da festa: começar/terminar jogo, vencedor, pontuação geral, final, voltar ao lobby |
| `js/31-loop.js` | Loop do host, desenho da arena/HUD/intro/banner, lobby vivo, iluminação |
| `js/32-boot.js` | Boot: monta o grid e abre o menu ou entra por `?sala=CÓDIGO`. **Sempre o último script** |

## Contrato de um jogo (modo)

Cada jogo se registra com `MODES.push({ … })` no seu arquivo — a ordem
dos pushes é a ordem do grid/maratona/aleatório. O objeto expõe, conforme
o jogo: `id`, `name`, `time`, `controls`, `init`, `update`, `draw`,
`drawTop`, `metric`, `padSub`, `onDash`, `onDashRelease`, `onHit`,
`onTouch`, `endCheck`, `detail`, `botThink`. Dentro dos métodos, `this`
é o próprio objeto do modo.

## Como adicionar um jogo novo

1. Criar `js/NN-jogo-novo.js` com o `MODES.push({ … })` (e prelúdio de
   arte/geometria, se tiver), na posição de ordem desejada.
2. Adicionar a linha `<script src="js/NN-jogo-novo.js?v=…">` no
   `index.html`, na mesma posição relativa, e subir o `?v=` de todos.
3. Capa em `jogos/<id>.webp`, cenário em `cenas/<id>/fundo.webp`
   (+ `objetos/` se precisar) e trilha em `Sons/trilhas.js`.
4. Não renumerar os arquivos existentes sem necessidade — o número é só
   a ordem de carga.

## O que não fazer

- Reordenar scripts ou mover o boot (`32-boot.js`) de último.
- Duplicar declaração de topo (`const`/`let`/`function`) entre arquivos.
- Trocar pra ES modules (`import`/`export`) sem plano: muda semântica
  (defer, escopo próprio, quebra `file://`) e exigiria reescrever as
  conexões.
- Publicar dois módulos/mudanças ao mesmo tempo no mesmo repo sem
  conferir o vivo antes (mais de uma pessoa publica aqui).
