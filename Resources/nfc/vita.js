/* Arene vive. Ogni arena ha le sue cose che si muovono davvero: acqua, rami, panni, insegne, fuoco, fumo, cascate, fari...
   piu' un pubblico di nutrie che segue l'incontro. Solo disegno: legge lo stato e non lo cambia mai.
   Le misure sono frazioni dell'illustrazione: 0,0 in alto a sinistra e 1,1 in basso a destra. */
(function (N) {
  "use strict";
  const PI = Math.PI,
    cl = (x, a, b) => Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)),
    caso = (n) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
  // A acqua [x0,y0,x1,y1] · O ondeggia [centro x,y, largo, alto, perno t|b, gradi, ritardo] · L luce [x,y,raggio,colore,modo]
  //   modo: 0 respira, 1 fiamma, 2 neon che sfarfalla, 3 faro fermo
  // F fumo [x,y,quanto,colore] · B fuoco [x,y,largo,alto] · V cascata [x,y,largo,alto] · C nuvole [x0,y0,x1,y1]
  // U uccelli [y,quanti] · G luccichii [x0,y0,x1,y1,quanti,colore] · Z faro mobile [x,y,angolo,lungo,colore] · K galleggia [x,y,largo,alto]
  // S schermo [x,y,largo,alto,colore] · P cassa che batte [x,y,largo,alto] · R polvere nella luce [x0,y0,x1,y1] · W scintille [x,y]
  const T = {
    c0: ["A .2 .58 .9 .8", "O .112 .3 .09 .2 t 2.4", "O .247 .36 .06 .14 t 3 1", "O .9 .15 .2 .32 t 1.2", "O .94 .5 .05 .16 t 2 2", "L .353 .37 .13 ffd58a 0", "U .17 5", "K .74 .59 .3 .1"],
    c1: ["F .65 .6 .7 d8c9b0", "F .24 .45 .5 d8c9b0", "U .1 4", "C .28 .02 .62 .14", "R .3 .3 .9 .7", "O .63 .43 .2 .42 t .5"],
    c2: ["L .552 .15 .1 ffc765 1", "L .118 .14 .08 ffd98a 0", "L .33 .2 .09 ffcf7a 0", "L .69 .27 .08 fff0c0 0", "L .945 .5 .05 fff3c8 3", "O .06 .25 .14 .5 t .8", "O .68 .07 .34 .2 t .8", "F .13 .4 .3 ffffff"],
    c3: ["O .515 .33 .22 .24 t 1.1", "O .06 .13 .15 .32 t .8", "G .16 .1 .36 .5 7 fff2b8", "G .62 .36 .92 .5 9 fff2b8", "L .42 .25 .13 8a7bff 0", "R .3 .1 .9 .7"],
    c4: ["O .055 .28 .11 .5 t 1.6", "O .4 .14 .38 .24 t .7", "O .855 .17 .07 .34 t 2", "L .42 .13 .12 ffd88a 0", "A .665 .56 .9 .645", "L .25 .75 .16 ffb45a 0", "W .87 .58", "R .1 .2 .6 .8"],
    c5: ["F .73 .33 .12 e8e0f0", "O .86 .1 .34 .32 t 1.3", "O .58 .04 .3 .12 t 1.4", "F .13 .12 .6 ffffff", "F .25 .13 .5 ffffff", "G .06 .15 .4 .5 9 ffe0b0", "C .52 .02 .82 .16", "O .47 .3 .1 .4 t .6"],
    c6: ["O .49 .3 .12 .16 t 2.2", "O .775 .33 .13 .42 t 1.3", "A .8 .49 1 .64", "L .24 .3 .08 ffc56a 0", "L .36 .3 .08 ffc56a 0", "O .36 .14 .4 .2 t .5", "U .1 4", "O .05 .7 .13 .24 b .8", "F .27 .42 .25 ffffff"],
    c7: ["O .2 .06 .5 .22 t 1", "O .455 .3 .05 .08 t 4", "O .3 .29 .06 .08 t 4 2", "C .62 .03 .92 .2", "U .16 6", "O .07 .52 .1 .3 t .7", "O .95 .52 .1 .3 t .7 2"],
    c8: ["O .15 .27 .13 .4 t 1.7", "F .915 .27 .22 e8d8d8", "O .5 .06 .8 .22 t 1.1", "L .27 .3 .15 ffcf7a 0", "O .87 .68 .16 .26 b .9", "O .3 .6 .4 .2 b .5", "U .17 5", "C .5 .06 .84 .24"],
    c9: ["F .58 .42 .8 d9d0ff", "F .33 .18 .6 d9d0ff", "L .555 .35 .09 b8ffb0 0", "L .63 .35 .09 b8ffb0 0", "L .695 .35 .09 b8ffb0 0", "L .25 .4 .07 ffca70 1", "L .877 .44 .07 ffca70 1", "O .94 .3 .15 .62 t .7", "O .1 .15 .25 .32 t .6", "R .3 .2 .8 .7"],
    c10: ["A .47 .55 .8 .67", "L .05 .2 .08 ffe2a0 0", "L .222 .23 .08 ffe2a0 0", "L .905 .24 .07 ffe2a0 0", "O .27 .14 .44 .22 t .5", "O .89 .28 .24 .14 t .6", "U .13 6", "G .02 .45 .38 .6 8 ffffff", "O .8 .16 .1 .14 t .8"],
    c11: ["O .4 .2 .46 .12 t 1.2", "O .8 .3 .4 .12 t 1.2 1", "O .1 .1 .26 .3 t 1", "F .85 .4 .6 ffffff", "F .27 .45 .4 ffffff", "O .05 .82 .12 .26 b .8", "O .87 .64 .18 .16 b .8", "C .42 .03 .7 .16", "U .1 4", "L .8 .52 .08 ffd070 0"],
    c12: ["O .635 .2 .13 .2 t 1.8", "O .68 .31 .08 .12 t 1.8 1", "O .535 .33 .07 .12 t 1.8 2", "O .782 .37 .06 .1 t 1.8 3", "L .635 .25 .1 fff0a8 0", "O .15 .08 .36 .26 t 1.3", "O .82 .21 .15 .22 t .8", "A 0 .53 .24 .585", "O .07 .72 .16 .26 b .8", "R .2 .2 .9 .7"],
    c13: ["L .48 .06 .12 ff5ad0 2", "L .36 .26 .14 5ad8ff 2", "L .85 .08 .1 5ad8ff 2", "L .54 .25 .08 ff6ad0 2", "L .757 .5 .1 ffd24a 0", "S .035 .29 .07 .16 6ad0ff", "S .165 .3 .09 .15 ffb040", "S .285 .38 .06 .09 6ad0ff", "S .955 .35 .08 .14 b070ff", "S .43 .46 .04 .06 6ad0ff", "Z .66 .12 100 .8 ff7ae0", "Z .66 .12 60 .8 7ad8ff"],
    c14: ["A .22 .48 .52 .6", "O .27 .13 .16 .2 t 1.4", "O .82 .12 .1 .24 t 1.2", "U .18 5", "R .15 .2 .9 .8", "O .7 .52 .2 .12 b .4", "C .25 .13 .6 .22"],
    c15: ["L .92 .13 .12 eef4ff 3", "L .3 .38 .07 eef4ff 0", "L .803 .43 .06 eef4ff 0", "W .43 .5", "O .37 .22 .2 .08 t .8", "F .2 .45 .5 c9bfb0", "L .655 .56 .06 ffe0a0 0", "A .03 .8 .2 .84"],
    c16: ["O .42 .07 .64 .26 t 1.2", "O .47 .6 .56 .18 b 1.1", "O .85 .2 .2 .2 t .6", "U .23 7", "O .95 .6 .1 .36 b 1", "R .1 .3 .8 .8", "O .25 .3 .14 .3 b .5"],
    c17: ["O .31 .07 .4 .22 t 1.1", "O .69 .54 .26 .22 b 1.6", "C .3 .06 .6 .34", "C .6 .04 .94 .3", "F .895 .3 .4 8a8a90", "O .95 .28 .08 .4 b .7", "U .22 5"],
    c18: ["O .533 .16 .055 .15 t 5", "O .61 .2 .09 .2 t 4 1", "O .683 .19 .055 .16 t 5 2", "O .745 .2 .065 .16 t 5 .5", "O .818 .19 .07 .17 t 4 1.5", "O .89 .18 .07 .18 t 5 2.5", "O .955 .16 .06 .18 t 5 3", "O .14 .48 .2 .22 b .9", "O .78 .4 .16 .3 t 1", "O .93 .42 .05 .2 t 2", "O .57 .34 .16 .4 t .5"],
    c19: ["L .385 .28 .13 ff6ad8 2", "L .57 .28 .13 ff6ad8 0", "L .757 .28 .13 ff6ad8 0", "L .58 .1 .2 ff8ae4 2", "L .298 .24 .05 fff0c8 0", "L .468 .2 .05 fff0c8 0", "L .66 .2 .05 fff0c8 0", "O .05 .42 .14 .42 b .9", "O .25 .09 .2 .18 t .8", "O .84 .34 .1 .2 b .8", "F .1 .33 .3 ffffff"],
    c20: ["O .08 .13 .22 .3 t 1.6", "O .93 .2 .2 .42 t 1.5", "A .62 .54 1 .69", "O .42 .08 .5 .2 t .9", "O .34 .3 .4 .1 t .6", "O .6 .3 .2 .18 t .8", "U .1 4", "O .36 .5 .1 .3 b .5"],
    c21: ["O .54 .54 .26 .44 t .35", "O .8 .52 .2 .44 t .35 2", "O .06 .36 .16 .7 t .7", "O .27 .65 .22 .24 t .6", "G .4 .05 .52 .35 6 fff0c0", "R .5 .1 1 .8", "O .12 .33 .12 .18 b .7"],
    c22: ["V .392 .5 .06 .3", "V .71 .56 .14 .22", "V .885 .64 .1 .12", "A .4 .66 .96 .735", "F .22 .33 1 ffffff", "B .2 .7 .16 .09", "L .2 .68 .12 ff9a3a 1", "O .82 .08 .3 .24 t 1", "O .03 .12 .08 .3 t 1.2", "O .84 .32 .16 .24 t .7"],
    c23: ["G .72 .4 .94 .64 16 fff0a0", "O .07 .36 .15 .7 t .8", "O .2 .14 .22 .3 t 1.1", "U .3 5", "C .27 .1 .42 .3", "L .82 .47 .12 ffd860 0"],
    c24: ["L .17 .74 .2 b04aff 2", "L .9 .72 .18 c05aff 2", "L .21 .13 .08 ffd060 0", "L .853 .13 .1 ffd060 0", "O .302 .35 .05 .3 b 2.6", "O .94 .28 .05 .26 b 2.6 1", "O .12 .3 .26 .2 t .5", "O .4 .06 .7 .2 t .9", "L .06 .62 .05 ffffff 3"],
    c25: ["L .15 .04 .04 ffd98a 0", "L .392 .1 .045 ffd98a 0", "L .48 .115 .045 ffd98a 0", "L .57 .1 .045 ffd98a 0", "L .656 .06 .045 ffd98a 0", "L .745 .025 .045 ffd98a 0", "P .105 .27 .09 .24", "P .89 .33 .07 .2", "L .34 .46 .14 a24aff 2", "O .1 .07 .26 .2 t 1.1", "O .05 .55 .12 .2 b .8", "O .83 .56 .12 .2 b .8", "Z .2 .02 80 .7 ff5ad0", "Z .8 .02 100 .7 5ad0ff", "L .912 .68 .05 ffb050 1"],
    c26: ["O .9 .32 .24 .34 t 1.3", "A .7 .44 1 .63", "C .42 .03 .74 .18", "O .92 .05 .2 .16 t 1.2", "U .12 5", "O .57 .28 .12 .2 t .7", "O .6 .57 .24 .14 b .7"],
    c27: ["R .1 .1 .95 .85", "O .37 .2 .14 .22 b .7", "O .06 .25 .1 .4 t .7", "C .58 .13 .82 .26", "L .33 .17 .06 fff0c0 0", "L .43 .3 .05 fff0c0 0", "L .985 .22 .05 fff0c0 0"],
    c28: ["O .235 .3 .34 .66 t 1.3 0 200", "C .52 .06 .88 .26", "U .3 9", "L .82 .33 .1 ffc060 0", "O .6 .7 .2 .14 t .7", "O .9 .68 .1 .2 t .7"],
    c29: ["F .716 .15 1.7 6a6070", "F .59 .34 .6 b0a8b8", "L .222 .27 .09 ffd27a 0", "L .43 .73 .04 fff0c0 3", "L .19 .5 .08 ffe0a0 0", "W .16 .5", "O .97 .7 .1 .4 b .7", "C .45 .05 .68 .2"],
    c30: ["L .735 .1 .1 fff0c0 0", "L .833 .19 .08 fff0c0 0", "L .925 .3 .07 fff0c0 0", "S .645 .42 .03 .05 6affc0", "S .905 .46 .025 .04 6affc0", "O .1 .16 .26 .34 t 1", "L .343 .125 .06 dfe6ff 0", "O .55 .64 .2 .24 t .4", "L .52 .43 .1 8ad0ff 0", "O .02 .7 .08 .5 t .8"],
    c31: ["A .08 .6 .8 .76", "O .27 .2 .5 .52 t 1.2", "C .5 .06 .74 .3", "O .04 .82 .1 .26 b .9", "O .9 .5 .06 .12 t 2", "U .16 5", "O .84 .22 .1 .3 t .5"],
    c32: ["A .06 .58 .84 .77", "O .79 .33 .24 .5 t 1.4", "L .9 .17 .1 ffc060 1", "K .72 .635 .18 .08", "L .7 .1 .13 e8ecff 0", "L .16 .5 .07 ffb050 0", "F .3 .62 1.4 c8c4f0", "F .6 .62 1.4 c8c4f0", "O .38 .06 .44 .22 t 1", "G .1 .3 .4 .55 6 ffcf80"],
    c33: ["G .6 .06 .86 .62 26 ffe08a", "G .12 .3 .28 .6 12 ffe08a", "G .22 .34 .56 .46 14 ffd060", "G .82 .04 .98 .34 12 ffd060", "L .115 .65 .08 ffb040 1", "L .545 .6 .07 ffb040 1", "L .908 .66 .1 ffb040 1", "L .73 .4 .22 ffd890 0", "O .3 .14 .3 .3 t .6"],
    c34: ["V .262 .55 .15 .12", "V .462 .55 .11 .1", "V .62 .52 .08 .08", "A .14 .61 .98 .745", "O .93 .2 .16 .4 t 1.4", "O .05 .5 .18 .3 b .8", "O .36 .5 .08 .28 b .6", "O .55 .5 .08 .28 b .6 1", "O .2 .05 .4 .16 t 1", "O .97 .62 .1 .2 b .8", "F .26 .64 .5 ffffff"],
    c35: ["R .02 .05 .6 .8", "L .467 .16 .09 ffe6b0 0", "O .467 .12 .08 .22 t 1.4", "L .53 .45 .07 e8f0ff 0", "O .06 .2 .06 .3 t 1.2", "O .1 .62 .16 .12 b .5"],
    c36: ["L .19 .56 .1 ffe6b0 0", "L .4 .56 .13 fff0d0 0", "L .6 .56 .1 fff0d0 0", "L .83 .54 .05 ffe6b0 0", "L .955 .54 .05 ffe6b0 0", "S .46 .57 .03 .03 a0d0ff", "S .335 .58 .03 .03 a0d0ff", "O .93 .7 .16 .24 b 1.4", "O .35 .1 .56 .3 t 1", "O .05 .85 .16 .3 b 1", "G .1 .62 .95 .9 16 d8ff70", "C .5 .1 .8 .25"],
    c37: ["G .42 .42 .54 .66 22 4a9aff", "G .6 .42 .72 .66 22 4a9aff", "G .04 .4 .16 .5 8 4a9aff", "S .17 .535 .12 .1 9ad0ff", "S .312 .54 .09 .08 9ad0ff", "S .787 .53 .09 .08 9ad0ff", "S .902 .53 .09 .08 9ad0ff", "O .27 .07 .5 .24 t 1", "O .95 .35 .1 .5 t .7", "O .04 .86 .16 .3 b 1", "L .565 .6 .13 3a7aff 0"],
    c38: ["F .325 .4 .8 ffffff", "F .845 .3 .8 ffffff", "L .28 .25 .16 ffc060 0", "L .1 .58 .08 ffb040 1", "L .612 .55 .05 ffb040 1", "L .655 .55 .05 ffb040 1", "O .56 .06 .76 .2 t 1.2", "O .08 .22 .2 .4 b .8", "O .93 .25 .14 .5 t .8", "U .17 4", "L .45 .06 .04 ffc060 1"],
    c39: ["O .735 .14 .05 .2 t 2.6", "O .07 .08 .22 .24 t 1.1", "C .24 .14 .46 .32", "L .927 .18 .04 ff3a2a 2", "F .3 .6 .6 d8c0a0", "W .52 .4", "U .22 4", "R .2 .2 .9 .7"],
    c40: ["L .674 .1 .08 fff0c8 0", "L .773 .155 .08 fff0c8 0", "L .824 .18 .07 fff0c8 0", "O .1 .26 .34 .54 b .9", "O .93 .06 .2 .2 t .8", "A .335 .57 .505 .665", "G .74 .1 1 .38 12 fff0c0", "O .635 .34 .12 .24 b .6", "C .33 .05 .5 .16"],
    c41: ["O .585 .42 .07 .38 t 1.4", "O .8 .36 .09 .36 t 1.4 1", "O .93 .34 .06 .32 t 1.4 2", "O .225 .28 .17 .42 t 1.2", "F .07 .36 .5 ffffff", "F .735 .46 .3 ffffff", "O .1 .15 .22 .3 t 1", "O .3 .58 .26 .24 b .7", "O .67 .06 .5 .14 t .8", "A .34 .51 .47 .56", "U .16 3"],
    c42: ["B .235 .42 .23 .24", "L .235 .4 .3 ff8a2a 1", "L .885 .11 .08 ffc060 1", "O .885 .1 .07 .2 t 1.6", "A .695 .5 .84 .58", "O .75 .1 .2 .2 t .9", "W .455 .43", "F .235 .1 .5 6a5a50"],
    c43: ["Z .278 .03 62 1 b8a8ff", "Z .345 .06 74 1 b8a8ff", "Z .73 .03 118 1 b8a8ff", "Z .665 .06 106 1 b8a8ff", "L .505 .11 .13 e8ecff 0", "L .145 .55 .07 ffffff 3", "L .855 .55 .07 ffffff 3", "G .2 .48 .8 .66 24 ffe0a0", "O .1 .3 .2 .56 t .4", "O .9 .3 .2 .56 t .4 1", "A .4 .5 .6 .6"],
    c44: ["O .085 .32 .13 .22 t 1.8", "C .54 .1 .94 .34", "O .32 .06 .56 .18 t 1.1", "O .93 .32 .12 .4 b .6", "U .2 5", "O .45 .4 .3 .12 b .4", "L .432 .16 .05 ffffff 0"],
    c45: ["Z .145 .05 78 .8 a860ff", "Z .195 .06 66 .8 c070ff", "Z .265 .1 100 .8 8a60ff", "A .52 .53 .93 .665", "O .79 .17 .24 .38 t 1.3", "O .4 .35 .2 .4 t .8", "P .165 .56 .1 .3", "P .3 .64 .1 .12", "O .93 .06 .16 .2 t 1", "L .16 .03 .06 e0c0ff 3", "U .14 4"],
    c46: ["O .383 .14 .14 .32 t 2", "O .935 .08 .16 .32 t 1.8 1", "O .297 .36 .08 .16 t 2.4 2", "O .75 .3 .09 .18 t 2.4 3", "O .43 .43 .05 .1 t 2.6 1", "O .57 .4 .05 .1 t 2.6 2", "L .383 .13 .12 ff7a3a 0", "L .935 .06 .13 ff7a3a 0", "L .297 .35 .06 ff8a3a 0", "L .75 .28 .07 ff8a3a 0", "O .09 .45 .13 .52 t .6", "O .215 .42 .06 .42 t .7", "O .25 .1 .5 .2 t .9", "O .04 .6 .1 .16 b .8"],
    c47: ["K .895 .5 .15 .18", "K .685 .53 .1 .1", "C .52 .27 .98 .4", "O .06 .6 .12 .3 b 1", "O .92 .72 .12 .16 b 1.2", "U .1 4", "O .5 .66 .5 .1 b .9", "O .09 .22 .1 .3 t .8", "F .68 .2 .5 ffffff"],
    "01-restera": ["O .27 .18 .56 .5 t 1.2", "A .07 .53 .92 .79", "V .885 .59 .05 .1", "K .24 .7 .24 .18", "F .772 .22 .35 e0d4d8", "L .35 .4 .14 ffc870 0", "O .5 .8 .8 .1 b 1.2", "O .955 .68 .12 .22 b .8", "U .2 6"],
    "02-notte": ["L .167 .11 .12 ffcf70 1", "L .272 .42 .06 ffcf70 0", "L .34 .43 .04 ffcf70 0", "A .56 .57 1 .79", "L .7 .1 .13 e8f0ff 0", "G .5 .02 1 .2 18 ffffff", "O .35 .1 .6 .26 t .9", "O .6 .77 .4 .12 b 1.1", "G .6 .4 1 .5 8 ffd070"],
    "03-tempesta": ["L .87 .12 .1 ffc060 1", "L .792 .36 .06 ffc060 0", "A 0 .56 .44 .76", "O .1 .08 .28 .24 t 3", "O .93 .4 .12 .5 t 1.6", "O .67 .4 .2 .24 b 1.6", "O .28 .44 .14 .2 b 1.6 1", "O .9 .6 .1 .2 b 1.8"],
    "00-palestra": ["O .222 .28 .11 .66 t 1.6", "O .36 .28 .08 .54 t 1.4 1", "O .45 .28 .06 .46 t 1.2 2", "O .928 .28 .06 .16 t 2.6", "L .67 .07 .1 ffe0a0 0", "O .97 .58 .06 .22 t 1", "R .02 .05 .7 .85", "O .03 .22 .06 .3 t .8"]
  };
  const LAR = 2050, ALT = 1104;                        // misure dello sfondo pronto in fondali.js
  const tinta = (h, a) => { const v = parseInt(h, 16); return "rgba(" + (v >> 16) + "," + ((v >> 8) & 255) + "," + (v & 255) + "," + a + ")"; };
  const macchie = {};
  function alone(h) {                                    // macchia di luce sfumata, una per colore
    let o = macchie[h];
    if (o) return o;
    o = macchie[h] = document.createElement("canvas");
    o.width = o.height = 128;
    const c = o.getContext("2d"), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, tinta(h, 1));
    g.addColorStop(0.22, tinta(h, 0.55));
    g.addColorStop(0.55, tinta(h, 0.16));
    g.addColorStop(1, tinta(h, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return o;
  }
  function toppa(base, x, y, w, h, sfuma) {              // ritaglio dello sfondo con i bordi che svaniscono
    const o = document.createElement("canvas");
    o.width = Math.max(8, Math.round(w));
    o.height = Math.max(8, Math.round(h));
    const c = o.getContext("2d");
    c.drawImage(base, -Math.round(x), -Math.round(y));
    c.globalCompositeOperation = "destination-in";
    const f = (x0, y0, x1, y1, a, b) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(0,0,0," + (a ? 0 : 1) + ")");
      g.addColorStop(sfuma, "#000");
      g.addColorStop(1 - sfuma, "#000");
      g.addColorStop(1, "rgba(0,0,0," + (b ? 0 : 1) + ")");
      c.fillStyle = g;
      c.fillRect(0, 0, o.width, o.height);
    };
    f(0, 0, o.width, 0, x > 2, x + w < LAR - 2);
    f(0, 0, 0, o.height, y > 2, y + h < ALT - 2);
    return o;
  }
  let pronta = "", voci = [];
  function prepara(id, base) {
    if (pronta === id) return;
    pronta = id;
    voci = (T[id] || []).map((r, j) => {
      const p = r.split(" "), k = p[0], n = p.slice(1).map((w) => (/^-?[.\d]+$/.test(w) && w.length < 6 ? +w : w)), v = { k, n, j };
      if (k === "O" || k === "K" || k === "P") {
        const w = n[2] * LAR, h = n[3] * ALT, x = cl(n[0] * LAR - w / 2, 0, LAR - 9), y = cl(n[1] * ALT - h / 2, 0, ALT - 9);
        v.w = Math.min(w, LAR - x);
        v.h = Math.min(h, ALT - y);
        v.x = x;
        v.y = y;
        v.o = toppa(base, x, y, v.w, v.h, k === "P" ? 0.12 : 0.26);
      }
      if (k === "C") {
        v.x = n[0] * LAR; v.y = n[1] * ALT; v.w = (n[2] - n[0]) * LAR; v.h = (n[3] - n[1]) * ALT;
        v.o = toppa(base, v.x, v.y, v.w, v.h, 0.3);
      }
      return v;
    });
    // i vapori vanno sopra a tutto, l'acqua sotto
    const ordine = "CAKOPVLSGZBWRFU";
    voci.sort((a, b) => ordine.indexOf(a.k) - ordine.indexOf(b.k));
  }
  const luce = (c, h, x, y, r, a) => { if (a > 0.01) { c.globalAlpha = Math.min(1, a); c.drawImage(alone(h), x - r, y - r, r * 2, r * 2); } };
  const DISEGNI = {
    A(c, v, t, base, X, Y) {
      // l'acqua si rifa' a strisce: ogni riga scivola di lato per conto suo, piu' larga verso chi guarda
      const n = v.n, x0 = n[0] * LAR, w = (n[2] - n[0]) * LAR, y0 = n[1] * ALT, h = (n[3] - n[1]) * ALT, m = 14;
      c.globalAlpha = 0.72;
      let y = 0, j = 0;
      while (y < h) {
        const q = y / h, a = 3 + 7 * q, d = (1.2 + 6 * q) * (Math.sin(t * 0.045 + y * 0.16) + 0.6 * Math.sin(t * 0.071 - y * 0.09)), sx = Math.max(0, x0 + m + d);
        c.drawImage(base, sx, y0 + y + Math.sin(t * 0.05 + y * 0.3) * 1.4, w - m * 2, a, X(x0 + m), Y(y0 + y), w - m * 2, a + 0.6);
        y += a;
        j++;
      }
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "#fff4d0";
      for (let k = 0; k < 26; k++) {
        const u = caso(k + v.j * 31), z = caso(k * 3 + 7), f = Math.sin(t * (0.03 + 0.04 * caso(k * 5)) + k * 2.1);
        if (f < 0.2) continue;
        c.globalAlpha = 0.34 * (f - 0.2);
        c.fillRect(X(x0 + w * (0.05 + 0.9 * u) + 14 * Math.sin(t * 0.02 + k)), Y(y0 + h * z), (14 + 46 * z) * f, 1.5 + 2 * z);
      }
    },
    O(c, v, t, base, X, Y) {
      const n = v.n, alto = n[4] === "t", px = v.x + v.w / 2, py = alto ? v.y : v.y + v.h, vel = n[7] ? (2 * PI) / n[7] : 0.026 + 0.012 * caso(v.j),
        f = (n[6] || 0) + v.j * 1.7, vento = 0.7 + 0.5 * Math.sin(t * 0.0071 + v.j * 0.4),
        a = ((n[5] * PI) / 180) * vento * (Math.sin(t * vel + f) + 0.35 * Math.sin(t * vel * 2.3 + f * 2));
      c.translate(X(px), Y(py));
      if (n[7] || v.w < 90) c.rotate(a);
      else c.transform(1, 0, alto ? -a : a, 1, 0, 0);          // rami e tende: si piegano, non ruotano rigidi
      c.drawImage(v.o, -v.w / 2, alto ? 0 : -v.h);
    },
    K(c, v, t, base, X, Y) {
      c.translate(X(v.x + v.w / 2), Y(v.y + v.h));
      c.rotate(0.008 * Math.sin(t * 0.03 + v.j));
      c.drawImage(v.o, -v.w / 2, -v.h + 2.6 * Math.sin(t * 0.036 + v.j * 2));
    },
    P(c, v, t, base, X, Y) {
      const b = Math.exp(-((t % 26) / 26) * 5), k = 1 + 0.045 * b;
      c.translate(X(v.x + v.w / 2), Y(v.y + v.h / 2));
      c.scale(k, k);
      c.drawImage(v.o, -v.w / 2, -v.h / 2);
    },
    C(c, v, t, base, X, Y) {
      // due copie delle nuvole che scorrono e si danno il cambio: il cielo si muove senza salti
      for (let k = 0; k < 2; k++) {
        const u = (t * 0.0011 + k * 0.5) % 1;
        c.globalAlpha = 0.62 * Math.sin(PI * u);
        c.drawImage(v.o, X(v.x + (u - 0.5) * 74), Y(v.y));
      }
    },
    L(c, v, t, base, X, Y) {
      const n = v.n, m = n[4], f = v.j * 2.3;
      const a = m === 1 ? 0.5 + 0.16 * Math.sin(t * 0.31 + f) + 0.14 * Math.sin(t * 0.47 + f * 3) + 0.1 * Math.sin(t * 0.83)
        : m === 2 ? (caso(Math.floor(t / 5) + v.j * 17) < 0.07 ? 0.12 : 0.52 + 0.12 * Math.sin(t * 0.09 + f))
          : m === 3 ? 0.55 : 0.4 + 0.2 * Math.sin(t * 0.03 + f);
      c.globalCompositeOperation = "lighter";
      luce(c, n[3], X(n[0] * LAR), Y(n[1] * ALT), n[2] * LAR * (0.92 + 0.12 * a), a * 0.75);
    },
    S(c, v, t, base, X, Y) {
      const n = v.n, w = n[2] * LAR, h = n[3] * ALT, x = X(n[0] * LAR) - w / 2, y = Y(n[1] * ALT) - h / 2;
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "#" + n[4];
      c.globalAlpha = 0.07 + 0.09 * caso(Math.floor(t / 9) + v.j);
      c.fillRect(x, y, w, h);
      c.globalAlpha = 0.18;
      c.fillRect(x, y + ((t * 0.9 + v.j * 40) % h), w, 3);
      luce(c, n[4], x + w / 2, y + h / 2, w * 1.3, 0.12 + 0.08 * caso(Math.floor(t / 14) + v.j * 3));
    },
    G(c, v, t, base, X, Y) {
      const n = v.n;
      c.globalCompositeOperation = "lighter";
      for (let k = 0; k < n[4]; k++) {
        const f = Math.sin(t * (0.03 + 0.05 * caso(k * 7 + v.j)) + k * 1.9);
        if (f < 0.1) continue;
        luce(c, n[5], X((n[0] + (n[2] - n[0]) * caso(k * 3 + v.j)) * LAR), Y((n[1] + (n[3] - n[1]) * caso(k * 5 + 1 + v.j)) * ALT), 9 + 15 * f, f);
      }
    },
    Z(c, v, t, base, X, Y) {
      const n = v.n, a = (n[2] * PI) / 180 + 0.2 * Math.sin(t * 0.016 + v.j * 1.9), l = n[3] * 1150, x = X(n[0] * LAR), y = Y(n[1] * ALT);
      c.globalCompositeOperation = "lighter";
      c.translate(x, y);
      c.rotate(a);
      const g = c.createLinearGradient(0, 0, l, 0);
      g.addColorStop(0, tinta(n[4], 0.34));
      g.addColorStop(1, tinta(n[4], 0));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -7);
      c.lineTo(l, -l * 0.13);
      c.lineTo(l, l * 0.13);
      c.lineTo(0, 7);
      c.fill();
    },
    F(c, v, t, base, X, Y) {
      const n = v.n, q = n[2], x = X(n[0] * LAR), y = Y(n[1] * ALT);
      for (let k = 0; k < 9; k++) {
        const u = (t * 0.0042 + k / 9 + v.j * 0.13) % 1, r = (22 + 120 * u) * (0.6 + 0.5 * q);
        luce(c, n[3], x + (40 * u + 24 * Math.sin(u * 5 + k + t * 0.008)) * (0.5 + q), y - u * 230 * (0.6 + 0.5 * q), r, 0.3 * Math.sin(PI * Math.min(1, u * 1.05)) * (0.6 + 0.4 * q));
      }
    },
    B(c, v, t, base, X, Y) {
      const n = v.n, w = n[2] * LAR, h = n[3] * ALT, x = X(n[0] * LAR), y = Y(n[1] * ALT) + h / 2;
      c.globalCompositeOperation = "lighter";
      for (let k = 0; k < 24; k++) {
        const u = (t * (0.018 + 0.012 * caso(k)) + caso(k * 9)) % 1, l = (caso(k * 3) - 0.5) * w * (1 - 0.6 * u);
        luce(c, u < 0.35 ? "ffd060" : "ff6a1a", x + l + 8 * Math.sin(t * 0.2 + k), y - u * h * 1.05, (w * 0.17) * (1 - 0.72 * u), 0.62 * (1 - u));
      }
      for (let k = 0; k < 9; k++) {                      // faville
        const u = (t * 0.007 + caso(k * 5)) % 1;
        luce(c, "ffb040", x + (caso(k * 7) - 0.5) * w + 50 * Math.sin(u * 6 + k), y - h * 0.5 - u * 330, 7 * (1 - u) + 2, 1 - u);
      }
    },
    V(c, v, t, base, X, Y) {
      const n = v.n, w = n[2] * LAR, h = n[3] * ALT, x = X(n[0] * LAR) - w / 2, y = Y(n[1] * ALT) - h / 2;
      c.fillStyle = "#f2fbff";
      for (let k = 0; k < 46; k++) {
        const u = (t * (0.022 + 0.014 * caso(k)) + caso(k * 3)) % 1, l = h * (0.12 + 0.2 * caso(k * 5));
        c.globalAlpha = 0.42 * Math.sin(PI * u);
        c.fillRect(x + w * caso(k * 7 + v.j), y + u * (h - l), 1.6 + 3 * caso(k * 11), l);
      }
      // schiuma che ribolle ai piedi della cascata e onde che si allargano
      for (let k = 0; k < 16; k++) {
        const u = (t * 0.02 + caso(k * 3)) % 1;
        luce(c, "ffffff", x + w * (caso(k * 13) * 1.2 - 0.1) + 14 * Math.sin(t * 0.03 + k), y + h + 6 - 22 * Math.sin(PI * u), 12 + 20 * caso(k) * (0.5 + u), 0.5 * Math.sin(PI * u));
      }
      c.strokeStyle = "#ffffff";
      c.lineWidth = 1.8;
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.008 + k / 3) % 1;
        c.globalAlpha = 0.34 * (1 - u);
        c.beginPath();
        c.ellipse(x + w / 2, y + h + 9, w * (0.35 + 0.5 * u), 4 + 13 * u, 0, 0.15, PI - 0.15);
        c.stroke();
      }
    },
    W(c, v, t, base, X, Y) {
      // saldatore: lampi a raffica, poi pausa
      const g = (t + v.j * 60) % 260;
      if (g > 84) return;
      const n = v.n, x = X(n[0] * LAR), y = Y(n[1] * ALT), f = 0.5 + 0.5 * caso(t >> 1);
      c.globalCompositeOperation = "lighter";
      luce(c, "bfe0ff", x, y, 60 + 50 * f, f);
      c.fillStyle = "#ffd890";
      for (let k = 0; k < 9; k++) {
        const u = (t * 0.05 + caso(k * 3 + (g >> 4))) % 1, a = caso(k + (g >> 4) * 5) * PI * 2;
        c.globalAlpha = 1 - u;
        c.fillRect(x + Math.cos(a) * 70 * u, y + Math.sin(a) * 40 * u + 90 * u * u, 3.5, 3.5);
      }
    },
    R(c, v, t, base, X, Y) {
      const n = v.n;
      c.globalCompositeOperation = "lighter";
      for (let k = 0; k < 26; k++) {
        const u = (caso(k) + t * 0.0004 * (1 + caso(k * 3))) % 1, z = (caso(k * 5) + t * 0.0003) % 1;
        luce(c, "ffe9b8", X((n[0] + (n[2] - n[0]) * u) * LAR), Y((n[1] + (n[3] - n[1]) * z) * ALT + 16 * Math.sin(t * 0.014 + k)), 4 + 5 * caso(k * 7), 0.4 + 0.3 * Math.sin(t * 0.04 + k));
      }
    },
    U(c, v, t, base, X, Y) {
      // uno stormo ogni tanto attraversa il cielo
      const n = v.n, giro = 1500, u = ((t + v.j * 211) % giro) / 620;
      if (u > 1) return;
      const verso = Math.floor((t + v.j * 211) / giro) % 2 ? -1 : 1;
      c.strokeStyle = "#1c1630";
      c.lineCap = "round";
      c.globalAlpha = 0.72;
      for (let k = 0; k < n[1]; k++) {
        const x = (verso > 0 ? -80 : 2000) + verso * (u * 2160 - k * 46 - 20 * caso(k)), y = Y(n[0] * ALT) + Math.abs(k - n[1] / 2) * 17 + 16 * Math.sin(t * 0.02 + k), a = 9 * Math.sin(t * 0.3 + k * 1.3), l = 13;
        c.lineWidth = 3.4;
        c.beginPath();
        c.moveTo(x - l, y - a);
        c.quadraticCurveTo(x - l * 0.4, y - a * 0.3 - 3, x, y);
        c.quadraticCurveTo(x + l * 0.4, y - a * 0.3 - 3, x + l, y - a);
        c.stroke();
      }
    }
  };
  N.vita = function (c, s, base, spostaX) {
    const liv = N.regia ? N.regia.dettaglio : 3;
    if (liv < 1 || !T[s.scena]) return;
    prepara(s.scena, base);
    const t = s.tick, X = (x) => x - 65 - spostaX, Y = (y) => y - 12;
    if (N.cielo && liv > 1) {
      const x0 = -65 - spostaX;
      N.cielo(c, s.scena, t, x0, -12, LAR, ALT);
      N.fronde(c, s.scena, t, base, x0, -12, LAR, ALT);
      N.ruota(c, s.scena, t, base, x0, -12, LAR, ALT);
      N.bagnato(c, s.scena, t, base, x0, -12, LAR, ALT);
    }
    voci.forEach((v) => {
      if (v.k === "C" && N.haCielo && N.haCielo(s.scena)) return;
      if (liv < 2 && "CRGAP".indexOf(v.k) >= 0) return;
      c.save();
      DISEGNI[v.k](c, v, t, base, X, Y);
      c.restore();
    });
  };
  N.vita.tabella = T;

  // ------------------------------------------------------------------ il pubblico
  // dove poggiano i piedi: in riva all'acqua il terreno comincia piu' in basso, e stanno appena dietro a chi combatte
  const PIEDI = { c0: 884, c4: 846, c6: 852, c8: 868, c10: 866, c14: 850, c16: 872, c17: 866, c20: 858, c22: 850, c23: 850, c24: 858, c26: 858, c28: 872, c31: 880, c32: 882, c34: 880, c40: 850, c47: 872, "01-restera": 884, "02-notte": 880, "03-tempesta": 884 };
  // dove da una parte c'e' solo acqua, il pubblico sta tutto dall'altra
  const RIVA = { "03-tempesta": 1, "02-notte": -1 };
  // posti gia' occupati da un oggetto in primo piano (0 e 1 a sinistra, 2 e 3 a destra; 1 e 3 sono i piu' esterni)
  const OCCUPATI = { c0: [1], c3: [1], c5: [1], c9: [1], c39: [3], tv4: [1], "00-palestra": [1] };
  // gridano modi di dire veri, corti: uno alla volta e solo quando succede qualcosa
  const GRIDA = {
    colpo: ["Te si mojo come un arnato!", "Va nuar co a toea!", "Te ga ciapà un sgorlon!", "Parla co pissa e gaine!", "Te si restà come capeo falà!", "Movite, che el sol magna e ore!", "To mare magnea erba?", "Testa da batipai!"],
    combo: ["Daghe!", "Ancora!", "Core come un fuin!", "Te go visto anca mi!", "Mama mia che bote!"],
    ko: ["Te ga tirà i sgarleti!", "Te si restà in braghe de tea!", "Te si 'ndà co a mona sui copi!", "Finia a festa, finie e candee!", "Ciapa sù e porta a casa!"]
  };
  // la nonna spunta dall'angolo quando meno te lo aspetti
  const NONNA = ["MAGNA, CHE TE SI SECO!", "METITE A MAJETA!", "A TOEA, CHE XE PRONTO!", "CHE BEI TOSI!", "VARDA CHE TE SUI!"];
  // Nutrie che non combattono stanno in fondo e tifano: si dondolano, saltano ai colpi, esultano al K.O.
  const sagome = {};
  function sagoma(id) {
    let o = sagome[id];
    if (o) return o;
    o = sagome[id] = document.createElement("canvas");
    o.width = 480;
    o.height = 530;
    const c = o.getContext("2d"), g = {
      id, x: 0, y: 0, vy: 0, vx: 0, azione: -1, t: 0, pose: 0, stordito: 0, colpito: 0, guardia: 0, difesa: 0, basso: false, inv: 0, slow: 0, rete: 0, nodo: 0, collante: 0, cotone: 0, te: 0, mirino: 0,
      atterra: 0, connesso: null, passi: 0, passoDir: 1, andatura: 0, piega: 0, verso: 1, scatto: 0, rialzo: 0, tenta: 0, senzaOmbra: true, senzaScia: true, vita: 1000, super: 0
    };
    c.save();
    c.translate(225, 512);
    c.scale(0.8, 0.8);
    c.translate(0, -N.terra);
    try {
      N.figura(c, { fase: "lotta", tick: 40, giocatori: [g, { id: "" }], proiettili: [], effetti: [], lancio: null, round: [] }, g, 0);
    } catch (e) { /* senza spettatore */ }
    c.restore();
    // un velo d'ombra: stanno dietro e non devono confondersi con chi combatte
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = 0.34;
    c.fillStyle = "#1a1036";
    c.fillRect(0, 0, 480, 530);
    return o;
  }
  let platea = { k: "", l: [], ecc: 0, tick: -1, vita: [0, 0], voce: null, nonna: null, muti: 0 };
  N.pubblico = function (c, s, spostaX) {
    if ((N.regia && N.regia.dettaglio < 1) || !N.caricato) return;
    const k = s.partita + s.scena + s.giocatori[0].id + s.giocatori[1].id;
    if (platea.k !== k || s.tick < platea.tick) {
      const ids = Object.keys(N.dati).filter((id) => !s.giocatori.some((g) => g.id === id) && !N.dati[id].segreto && id !== "02-bepi"), l = [];
      let q = s.partita >>> 0;
      for (let j = 0; j < 4; j++) {
        q = (Math.imul(q, 1664525) + 1013904223) >>> 0;
        l.push(ids.splice(q % ids.length, 1)[0]);
      }
      platea = { k, l, ecc: 0, tick: s.tick, vita: s.giocatori.map((g) => g.vita), voce: null, nonna: null, muti: 0, fase: s.fase, combo: 0 };
    }
    const n = cl(s.tick - platea.tick, 0, 20), persa = platea.vita[0] + platea.vita[1] - s.giocatori[0].vita - s.giocatori[1].vita;
    platea.tick = s.tick;
    platea.vita = s.giocatori.map((g) => g.vita);
    if (persa > 0) platea.ecc = Math.min(1.5, platea.ecc + persa / 130);
    platea.ecc *= Math.pow(0.985, n);
    // chi grida: si decide sul tempo dell'incontro, cosi' i due Mac vedono la stessa cosa
    const combo = Math.max(s.giocatori[0].combo, s.giocatori[1].combo), dado = caso((s.tick >> 2) + s.partita % 997);
    let genere = "";
    if (s.fase !== platea.fase && (s.fase === "esito" || s.fase === "chiudi")) genere = "ko";
    else if (s.tick > platea.muti && persa >= 60 && dado < 0.55) genere = "colpo";
    else if (s.tick > platea.muti && combo >= 3 && combo > platea.combo) genere = "combo";
    if (genere) {
      const liberi = [0, 1, 2, 3].filter((j) => !(OCCUPATI[s.scena] && OCCUPATI[s.scena].indexOf(j) >= 0) && (!RIVA[s.scena] || RIVA[s.scena] === (j < 2 ? -1 : 1)));
      platea.voce = { j: liberi[Math.floor(dado * 97) % liberi.length], t: s.tick, f: GRIDA[genere][Math.floor(caso(s.tick + 3) * GRIDA[genere].length)] };
      platea.muti = s.tick + 420;
    }
    if ((persa >= 110 || (combo >= 5 && combo > platea.combo)) && s.fase === "lotta" && !platea.nonna && dado < 0.5) platea.nonna = { t: s.tick, f: NONNA[Math.floor(caso(s.tick + 9) * NONNA.length)] };
    platea.fase = s.fase;
    platea.combo = combo;
    const festa = s.fase === "esito" || s.fase === "gioia" ? 1.2 : 0, e = Math.max(platea.ecc, festa);
    platea.l.forEach((id, j) => {
      if (OCCUPATI[s.scena] && OCCUPATI[s.scena].indexOf(j) >= 0) return;
      if (RIVA[s.scena] && RIVA[s.scena] !== (j < 2 ? -1 : 1)) return;
      const o = sagoma(id), lato = j < 2 ? -1 : 1, i = j % 2, x = 960 + lato * (470 + i * 270) - spostaX * 1.4 + 24 * caso(j * 7 + 1), y = (PIEDI[s.scena] || 838) + 14 - i * ((PIEDI[s.scena] || 0) > 860 ? 3 : 10),
        f = s.tick * (0.1 + 0.03 * caso(j)) + j * 1.7, salto = Math.abs(Math.sin(f * (1 + 0.5 * e))) * (3 + 15 * e * (0.6 + 0.6 * caso(j * 3))), giu = 1 - 0.05 * Math.cos(f * 2) * (0.4 + e), h = 0.9 - 0.04 * i;
      c.save();
      c.globalAlpha = 0.6 - 0.3 * Math.min(1, salto / 26);
      c.fillStyle = "#0a0614";
      c.beginPath();
      c.ellipse(x, y - 4, 112 * h, 15 * h, 0, 0, 7);
      c.fill();
      c.globalAlpha = 1;
      c.translate(x, y - salto);
      c.scale(-lato * h * (2 - giu), h * giu);
      c.drawImage(o, -225, -512);
      c.restore();
    });
  };
  N.pubblico.stato = () => platea;
  // sopra a tutto: il fumetto di chi grida e la nonna nell'angolo
  N.pubblico.voci = function (c, s) {
    if (platea.k !== s.partita + s.scena + s.giocatori[0].id + s.giocatori[1].id) return;
    const v = platea.voce, q = v ? s.tick - v.t : 999;
    if (v && q >= 0 && q < 110 && s.fase !== "fine" && s.fase !== "round") {
      const lato = v.j < 2 ? 0 : 1, e = cl(q / 7), k = (0.4 + 0.6 * e + 0.16 * Math.sin(e * PI)) * cl((110 - q) / 8);
      c.save();
      c.font = "italic 900 30px Arial, Helvetica, sans-serif";
      const w = c.measureText(v.f).width + 44, x = lato ? 1886 - w : 34, px = [150, 400, 1520, 1770][v.j];
      c.translate(px, 480);
      c.scale(k, k);
      c.translate(-px, -330);
      c.beginPath();
      c.moveTo(x, 262);
      c.lineTo(x + w, 252);
      c.lineTo(x + w - 8, 312);
      const b = cl(px, x + 40, x + w - 40);
      c.lineTo(b + 18, 314);
      c.lineTo(b, 346);
      c.lineTo(b - 12, 315);
      c.lineTo(x + 8, 316);
      c.closePath();
      c.fillStyle = "#fffaf0";
      c.fill();
      c.lineWidth = 5;
      c.lineJoin = "round";
      c.strokeStyle = "#17102a";
      c.stroke();
      c.fillStyle = "#17102a";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(v.f, x + w / 2, 285);
      c.restore();
    }
    const m = platea.nonna, z = m ? s.tick - m.t - 14 : -1;
    if (z >= 0 && z < 74 && (s.fase === "lotta" || s.fase === "esito") && N.immagini.nfc21 && !s.giocatori.some((g) => g.id === "nfc21")) {
      const e = cl(z / 8), u = 1 - Math.pow(1 - e, 3) - Math.pow(cl((z - 58) / 14), 2), dir = Math.floor(m.t) % 2 ? 1 : -1, x = 960 + dir * 960 - dir * 236 * u;
      c.save();
      c.translate(x, 1118 - 14 * Math.abs(Math.sin(z * 0.24)));
      c.rotate(-dir * 0.24 * u);
      c.scale(dir > 0 ? -1 : 1, 1);
      c.drawImage(N.immagini.nfc21.parti[1], -190, -372, 380, 356);
      c.restore();
      c.save();
      c.globalAlpha = cl((z - 5) / 5) * cl((72 - z) / 8);
      c.translate(960 + dir * 400, 940);
      c.rotate(-0.05 * dir);
      c.font = "italic 900 54px NFC, Impact, Arial, sans-serif";
      c.textAlign = "center";
      c.lineJoin = "round";
      c.lineWidth = 14;
      c.strokeStyle = "#17102a";
      c.strokeText(m.f, 0, 0, 640);
      c.fillStyle = "#ffe25a";
      c.fillText(m.f, 0, 0, 640);
      c.restore();
    }
  };
})(window.NFC);
