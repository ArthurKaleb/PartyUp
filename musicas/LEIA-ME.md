# Músicas do PARTY CLUB 🎵

Uma música animada para cada jogo, com o tema dele. São **procedurais**:
tocam por código (WebAudio), sem arquivo de áudio — por isso publicam
junto com o jogo no GitHub, igual ao resto do código.

## Arquivos

| Arquivo | Jogo | Tema |
|---|---|---|
| `sumo.js` | Sumô Maluco | Taiko japonês festivo, pentatônica, gritos da torcida |
| `bomba.js` | Pega-Pega Explosivo | Tensão em Ré menor, tique-taque, coração no final |
| `tanque.js` | Guerra de Tanques | Marcha militar divertida, metais e esteira |
| `zumbi.js` | Pega-Pega Zumbi | Órgão e sino de cemitério, theremin assustador-engraçado |
| `rastro.js` | Rastro Mortal | Synthwave rápido, arpejos |
| `pintor.js` | Pinte o Chão | Marimba/xilofone colorido e saltitante |
| `galinhas.js` | Pega as Galinhas | Country de fazenda, banjo, gaita e cacarejo |
| `motor.js` | — | O tocador: lê as partituras e toca. O tema do lobby (`festa`) mora aqui. |

## Como a música é dinâmica

Cada trilha (instrumento) tem um `min`: a intensidade em que ela entra.

- **0** — intro e tela do vencedor (só a base, mais baixinha)
- **1** — partida rolando
- **2** — FASE 2 (entram percussão/melodia extras)
- **3** — FASE 3 e segundos finais (tudo junto, andamento um pouco maior)

O jogo avisa a intensidade sozinho (`Musicas.intensidade(...)` no
`jogo.js`); na bomba o tique-taque acelera com o pavio e no zumbi a
música esquenta conforme as infecções.

## Como trocar ou ajustar uma música

É só editar o arquivo do jogo e recarregar a página:

- `bpm` — velocidade. `vol` — volume geral da música.
- `notas:'A1 - C2 - ...'` — 64 passos (4 compassos). `-` é silêncio,
  `C3+E3+G3` é acorde. Nome da nota + oitava (`A#3`, `Bb2`…).
- `padrao:'x...x...'` — percussão: `x` bate, `X` bate forte, `.` silêncio.
- `onda` — timbre: `sine` (suave), `triangle`, `square`, `sawtooth` (áspero).
- `min`/`max` — em que intensidade a trilha entra/sai.

O botão **SOM ON/OFF** do host controla música e efeitos juntos.
A música toca na TV/host, igual aos efeitos.
