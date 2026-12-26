/* PARTY CLUB — música do jogo: Rastro — synthwave acelerado */
/* Synthwave em Lá menor: bumbo em todo tempo, baixo em colcheia e */
/* arpejo de semicolcheia subindo. FASE 3 abre o filtro e entra palma. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('rastro',{
  nome:"Rastro — synthwave acelerado",bpm:142,swing:0,vol:0.44,passos:64,
  trilhas:[
    {"inst": "bumbo", "padrao": "x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x..."},
    {"inst": "caixa", "min": 1, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "palma", "min": 3, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "chimbal", "min": 1, "padrao": "..x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x."},
    {"inst": "baixo", "onda": "sawtooth", "vol": 0.075, "dur": 0.95, "filtro": 900, "notas": "A1 - A1 - A1 - A1 - A1 - A1 - A1 - A1 - F1 - F1 - F1 - F1 - F1 - F1 - F1 - F1 - C2 - C2 - C2 - C2 - C2 - C2 - C2 - C2 - G1 - G1 - G1 - G1 - E1 - E1 - E1 - E1 -"},
    {"inst": "arpejo", "onda": "square", "vol": 0.026, "dur": 0.8, "filtro": 3200, "min": 1, "notas": "A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 C5 A4 E4 C4 A3 C4 F3 A3 C4 F4 C4 A3 F3 A3 C4 F4 A4 F4 C4 A3 F3 A3 C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 E5 C5 G4 E4 C4 E4 G3 B3 D4 G4 D4 B3 G3 B3 E3 G3 B3 E4 B3 G3 E3 G3"},
    {"inst": "pad", "onda": "sawtooth", "vol": 0.02, "dur": 7, "filtro": 1100, "min": 2, "notas": "A2+E3 - - - - - - - - - - - - - - - F2+C3 - - - - - - - - - - - - - - - C3+G3 - - - - - - - - - - - - - - - G2+D3 - - - - - - E2+B2 - - - - - - - -"},
  ]});
