/* PARTY CLUB — música do jogo: Pintor — marimba colorida */
/* Marimba/xilofone saltitante em Dó maior, baixo pulando e shaker. */
/* Nos 10s finais (intensidade 3) entra cowbell e a melodia dobra. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('pintor',{
  nome:"Pintor — marimba colorida",bpm:126,swing:0.07,vol:0.46,passos:64,
  trilhas:[
    {"inst": "bumbo", "padrao": "x......x..x.....x......x..x.....x......x..x.....x......x..x.x..."},
    {"inst": "palma", "min": 1, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "shaker", "min": 1, "padrao": "x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x."},
    {"inst": "cowbell", "min": 3, "padrao": "x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x..."},
    {"inst": "baixo", "onda": "triangle", "vol": 0.12, "dur": 1.5, "notas": "C2 - G1 - C2 - G1 - A1 - E1 - A1 - E1 - F1 - C2 - F1 - C2 - G1 - D2 - G1 - B1 - C2 - G1 - C2 - G1 - A1 - E1 - A1 - E1 - F1 - C2 - G1 - B1 - C2 - - - - - - -"},
    {"inst": "marimba", "onda": "sine", "vol": 0.075, "dur": 1.6, "notas": "E4 - G4 - C5 - G4 - A4 - G4 - E4 - D4 - F4 - A4 - G4 - E4 - D4 - B3 - D4 - G4 - E4 - G4 - C5 - G4 - A4 - C5 - D5 - B4 - A4 - G4 - E4 - D4 - C4 - - - - - - -"},
    {"inst": "xilo", "onda": "triangle", "vol": 0.04, "dur": 1.2, "min": 2, "notas": "- - C5 - - - E5 - - - G5 - - - E5 - - - A4 - - - F4 - - - D5 - - - B4 - - - C5 - - - E5 - - - G5 - - - A5 - - - G5 - - - E5 - - - C5 - - - - -"},
  ]});
