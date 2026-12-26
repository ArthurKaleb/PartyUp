/* PARTY CLUB — música do jogo: Bomba — tensão e tique-taque */
/* Pulso grave em Ré menor, cordas tensas em semicolcheia e o tique-taque */
/* entrando na FASE 2. Na FASE 3 o coração dispara junto com o pavio. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('bomba',{
  nome:"Bomba — tensão e tique-taque",bpm:128,swing:0,vol:0.46,passos:64,
  trilhas:[
    {"inst": "coracao", "min": 3, "padrao": "x.......x.......x.......x.......x.......x.......x.......x......."},
    {"inst": "bumbo", "padrao": "x.......x.......x.......x.......x.......x...x...x.......x...x..."},
    {"inst": "tique", "min": 2, "vol": 0.9, "padrao": "x...x...x...x...x...x...x...x...x.x.x.x.x.x.x.x.xxxxxxxxxxxxxxxx"},
    {"inst": "caixa", "min": 2, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "baixo", "onda": "sawtooth", "vol": 0.07, "dur": 1.4, "filtro": 700, "notas": "D2 - D2 - D2 - D2 - D2 - D2 - D2 - D2 - D2 - D2 - D2 - D2 - Bb1 - Bb1 - Bb1 - Bb1 - F2 - F2 - F2 - F2 - A1 - A1 - A1 - C#2 - D2 - D2 - D2 - D2 - D2 - D2 - A1 - C#2 -"},
    {"inst": "cordas", "onda": "sawtooth", "vol": 0.022, "dur": 0.9, "filtro": 1800, "min": 1, "notas": "D4 F4 A4 F4 D4 F4 A4 F4 D4 F4 A4 F4 D4 F4 A4 F4 Bb3 D4 F4 D4 Bb3 D4 F4 D4 Bb3 D4 F4 D4 Bb3 D4 F4 D4 F3 A3 C4 A3 F3 A3 C4 A3 A3 C#4 E4 C#4 A3 C#4 E4 C#4 D4 F4 A4 F4 D4 F4 A4 F4 A4 G4 F4 E4 D4 - - -"},
    {"inst": "melodia", "onda": "triangle", "vol": 0.05, "dur": 2.6, "min": 2, "notas": "D4 - - - F4 - - - A4 - - - G4 - F4 - E4 - - - D4 - - - Bb3 - - - - - - - F4 - - - E4 - - - C#4 - - - E4 - - - D4 - - - - - - - A3 - - - C#4 - - -"},
  ]});
