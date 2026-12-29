const $ = (i) => document.getElementById(i),
  G = 30,
  JUMP = 12,
  SPEED = 4.5,
  R = (v) => Math.round(v * 100) / 100;
// s: trechos [comprimento,altura] (-3 = rio); l: troncos [x,y,leve]; u: polias; g: gangorras; p: pedras [x,y]
