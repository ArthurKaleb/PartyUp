/* PARTY CLUB — música do jogo: Zumbi — assustador mas engraçado */
/* Órgão em Ré menor, sino de cemitério e um theremin (senoide deslizando) */
/* gemendo por cima. Quando infecta e a fase sobe, entram bumbo e caixa. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('zumbi',{
  nome:"Zumbi — assustador mas engraçado",bpm:104,swing:0.05,vol:0.46,passos:64,
  trilhas:[
    {"inst": "sino", "vol": 0.9, "padrao": "x...............................x..............................."},
    {"inst": "bumbo", "min": 2, "padrao": "x......x..x.....x......x..x.....x......x..x.....x......x..x....."},
    {"inst": "caixa", "min": 3, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "chimbal", "min": 2, "padrao": "..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x."},
    {"inst": "baixo", "onda": "triangle", "vol": 0.13, "dur": 3, "notas": "D2 - - - - - A1 - D2 - - - - - - - Bb1 - - - - - F2 - Bb1 - - - - - - - G1 - - - - - D2 - A1 - - - - - C#2 - D2 - - - - - A1 - D2 - - - - - - -"},
    {"inst": "orgao", "onda": "triangle", "vol": 0.045, "dur": 7, "notas": "D3+F3+A3 - - - - - - - - - - - - - - - Bb2+D3+F3 - - - - - - - - - - - - - - - G2+Bb2+D3 - - - - - - - A2+C#3+E3 - - - - - - - D3+F3+A3 - - - - - - - - - - - - - - -"},
    {"inst": "theremin", "onda": "sine", "vol": 0.05, "dur": 3.6, "vibrato": true, "desliza": true, "min": 1, "notas": "A4 - - - G4 - - - F4 - - - E4 - - - F4 - - - D4 - - - Bb3 - - - - - - - D4 - - - F4 - - - E4 - - - C#4 - - - D4 - - - - - - - A3 - - - - - - -"},
  ]});
