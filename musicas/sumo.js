/* PARTY CLUB — música do jogo: Sumô — taiko festivo */
/* Taiko marcando o combate, shamisen (quadrada curtinha) na pentatônica */
/* de Lá menor e flauta (senoide) por cima. Na FASE 2 entram palmas e */
/* gritos da torcida; na FASE 3 o taiko agudo acelera o coração. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('sumo',{
  nome:"Sumô — taiko festivo",bpm:138,swing:0.04,vol:0.5,passos:64,
  trilhas:[
    {"inst": "taiko", "padrao": "X.......x.......X.......x...x...X.......x.......X...x...x...x..."},
    {"inst": "taikoAgudo", "min": 3, "padrao": "..x...x...x...x...x...x...x...x...x...x...x...x...x.x.x.x.x.x.x."},
    {"inst": "palma", "min": 2, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "grito", "min": 2, "vol": 0.8, "padrao": "..............................x.............................x..."},
    {"inst": "baixo", "onda": "triangle", "vol": 0.12, "dur": 2.2, "notas": "A1 - - - A1 - - - C2 - - - D2 - - - A1 - - - A1 - - - E2 - - - D2 - C2 - F1 - - - F1 - - - G1 - - - A1 - - - E1 - - - E1 - - - A1 - - - - - - -"},
    {"inst": "melodia", "onda": "square", "vol": 0.035, "dur": 1.1, "filtro": 2600, "notas": "A3 - C4 - D4 - E4 - G4 - E4 - D4 - C4 - A3 - C4 - D4 - E4 - A4 - G4 - E4 - D4 - F3 - A3 - C4 - D4 - E4 - D4 - C4 - A3 - E3 - G3 - A3 - C4 - D4 - - - - - - -"},
    {"inst": "flauta", "onda": "sine", "vol": 0.045, "dur": 3.4, "vibrato": true, "min": 2, "notas": "E4 - - - - - G4 - A4 - - - - - - - G4 - - - E4 - - - D4 - - - - - - - C4 - - - D4 - E4 - G4 - - - - - - - A4 - - - G4 - E4 - D4 - - - - - - -"},
  ]});
