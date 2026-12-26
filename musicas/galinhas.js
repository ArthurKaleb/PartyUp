/* PARTY CLUB — música do jogo: Galinhas — country de fazenda */
/* Country em Sol maior: baixo bum-chique, banjo dedilhando rápido, */
/* gaita (serra suave) na melodia e um cacarejo de vez em quando. */
/* Pra ajustar: mude bpm, notas ou padrões aqui e recarregue.
   min = intensidade em que a trilha entra (0 intro, 1 jogo, 2 FASE 2, 3 final). */
Musicas.registrar('galinhas',{
  nome:"Galinhas — country de fazenda",bpm:118,swing:0.09,vol:0.47,passos:64,
  trilhas:[
    {"inst": "bumbo", "padrao": "x...x...x...x...x...x...x...x...x...x...x...x...x...x...x...x..."},
    {"inst": "caixa", "min": 1, "padrao": "....x.......x.......x.......x.......x.......x.......x.......x..."},
    {"inst": "shaker", "min": 2, "padrao": "x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x."},
    {"inst": "cacarejo", "min": 1, "vol": 0.85, "padrao": "............................x.........................x........."},
    {"inst": "baixo", "onda": "triangle", "vol": 0.13, "dur": 1.7, "notas": "G1 - - - D2 - - - G1 - - - D2 - - - C2 - - - G1 - - - D2 - - - D2 - F#2 - G1 - - - D2 - - - E1 - - - B1 - - - C2 - - - D2 - - - G1 - - - - - - -"},
    {"inst": "banjo", "onda": "square", "vol": 0.024, "dur": 0.75, "filtro": 2800, "notas": "G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 G4 D4 B3 G3 B3 C4 E4 G4 E4 C4 E4 G4 E4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 G3 B3 D4 B3 G3 B3 D4 B3 E3 G3 B3 E4 B3 G3 E3 G3 C4 E4 G4 E4 D4 F#4 A4 F#4 G3 B3 D4 B3 G3 - - -"},
    {"inst": "gaita", "onda": "sawtooth", "vol": 0.032, "dur": 2.4, "filtro": 1700, "vibrato": true, "min": 1, "notas": "D4 - - G4 B4 - - - A4 - - G4 E4 - - - C4 - - E4 D4 - - - B3 - - D4 F#4 - - - G4 - - B4 D5 - - - B4 - - A4 G4 - - - E4 - - D4 B3 - - - G3 - - - - - - -"},
  ]});
