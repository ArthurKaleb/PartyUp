/* PARTY CLUB — música do jogo: Tanques — marcha militar divertida */
/* Marcha em Dó maior: caixa de guerra, metais graves em acordes curtos */
/* e a esteira rangendo por baixo. FASE 3 ganha cowbell de quartel. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('tanque',{
  nome:"Tanques — marcha militar divertida",bpm:116,swing:0.03,vol:0.48,passos:64,
  trilhas:[
    {"inst": "bumbo", "padrao": "x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x..."},
    {"inst": "caixa", "padrao": "....x...x.x.x.......x.......x.......x...x.x.x.......x...x.xxxxxx"},
    {"inst": "esteira", "min": 1, "padrao": "x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x."},
    {"inst": "cowbell", "min": 3, "padrao": "x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x..."},
    {"inst": "baixo", "onda": "triangle", "vol": 0.13, "dur": 1.8, "notas": "C2 - - - G1 - - - C2 - - - G1 - - - F1 - - - C2 - - - G1 - - - G1 - B1 - C2 - - - G1 - - - A1 - - - E1 - - - F1 - - - G1 - - - C2 - - - - - - -"},
    {"inst": "metais", "onda": "square", "vol": 0.03, "dur": 1.6, "filtro": 1500, "notas": "C3+E3+G3 - - - - - - - C3+E3+G3 - - - - - - - F3+A3+C4 - - - - - - - G3+B3+D4 - - - - - - - C3+E3+G3 - - - - - - - A2+C3+E3 - - - - - - - F3+A3+C4 - - - G3+B3+D4 - - - C3+E3+G3 - - - - - - -"},
    {"inst": "melodia", "onda": "square", "vol": 0.04, "dur": 1.7, "filtro": 2200, "min": 1, "notas": "C4 - - E4 G4 - - - E4 - - C4 D4 - - - F4 - - A4 G4 - - - D4 - - B3 D4 - - - C4 - - E4 G4 - - - A4 - - G4 E4 - - - F4 - - D4 B3 - - - C4 - - - - - - -"},
  ]});
