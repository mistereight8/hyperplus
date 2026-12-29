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
  // A acqua [x0,y0,x1,y1, forza] · D cose ferme davanti all'acqua, contorno di punti "x,y" (pali, pilastri, rive) · O ondeggia [centro x,y, largo, alto, perno t|b, gradi, ritardo, periodo]: col periodo dondola rigido attorno al perno, senza si piega · L luce [x,y,raggio,colore,modo]
  //   modo: 0 respira, 1 fiamma, 2 neon che sfarfalla, 3 faro fermo, 4 lampeggiante da cantiere
  // F fumo [x,y,quanto,colore] · B fuoco [x,y,largo,alto, quanto salgono le faville] · C bolle di sapone [x,y,quante] · V cascata [x,y,largo,alto]
  // U uccelli [y,quanti, da x, a x] · G luccichii [x0,y0,x1,y1,quanti,colore] · Z faro mobile [x,y,angolo,lungo,colore] · K galleggia [x,y,largo,alto]
  // S schermo [x,y,largo,alto,colore] · P cassa che batte [x,y,largo,alto] · R polvere nella luce [x0,y0,x1,y1] · W scintille [x,y]
  const T = {
    c0: ["A .34 .56 .58 .8", "A .58 .655 .885 .8", "D .405,.584 .439,.584 .443,.76 .441,.812 .404,.812 .402,.76", "D .797,.53 .811,.53 .812,.812 .796,.812", "D .848,.584 .88,.584 .884,.812 .846,.812", "O .115 .29 .11 .24 t 1.6 0 230", "O .247 .345 .07 .19 t 2 1 210", "L .353 .37 .13 ffd58a 0", "U .17 5 .24 .95", "K .775 .595 .15 .1"],
    c1: ["F .65 .6 .7 d8c9b0", "F .24 .45 .5 d8c9b0", "U .1 4", "R .3 .3 .9 .7"],
    c2: ["L .552 .15 .1 ffc765 1", "L .118 .15 .08 ffd98a 0", "L .316 .28 .07 ffcf7a 0", "L .72 .272 .07 fff0c0 0", "L .962 .505 .04 fff3c8 3", "F .13 .4 .3 ffffff"],
    c3: ["O .05 .12 .13 .28 t .6", "G .16 .1 .36 .5 7 fff2b8", "G .62 .36 .92 .5 9 fff2b8", "L .42 .25 .13 8a7bff 0", "R .3 .1 .9 .7"],
    c4: ["O .05 .24 .13 .5 t .8 0 300", "O .85 .17 .1 .36 t .8 1 260", "L .425 .145 .12 ffd88a 0", "A .66 .575 .83 .64 .5", "L .25 .75 .16 ffb45a 0", "W .87 .58", "R .1 .2 .6 .8"],
    c5: ["F .73 .33 .12 e8e0f0", "F .13 .12 .6 ffffff", "F .25 .13 .5 ffffff", "G .06 .15 .4 .5 9 ffe0b0"],
    c6: ["O .489 .3 .13 .18 t 1.1", "A .77 .565 .97 .645 .3", "D .848,.5 .879,.5 .882,.66 .846,.66", "D .933,.53 .944,.53 .944,.66 .933,.66", "D .908,.53 .915,.53 .915,.66 .908,.66", "D .8,.53 .806,.53 .806,.65 .8,.65", "D .82,.53 .826,.53 .826,.65 .82,.65", "D .782,.53 .788,.53 .788,.65 .782,.65", "L .24 .3 .08 ffc56a 0", "L .36 .3 .08 ffc56a 0", "U .1 4", "O .05 .56 .13 .17 b .9"],
    c7: ["O .493 .35 .035 .07 t 3", "O .055 .5 .08 .2 t .7", "O .965 .5 .07 .2 t .7 2", "U .16 6"],
    c8: ["O .148 .27 .16 .42 t .9 0 280", "L .27 .3 .15 ffcf7a 0", "O .865 .68 .15 .26 b .8", "U .17 5"],
    c9: ["F .58 .42 .8 d9d0ff", "F .33 .18 .6 d9d0ff", "L .555 .37 .09 b8ffb0 0", "L .63 .37 .09 b8ffb0 0", "L .695 .37 .09 b8ffb0 0", "L .25 .4 .07 ffca70 1", "L .877 .44 .07 ffca70 1", "O .95 .11 .12 .24 t .8", "O .1 .15 .25 .32 t .5", "R .3 .2 .8 .7"],
    c10: ["A .47 .52 .76 .665 .8", "L .04 .23 .08 ffe2a0 0", "L .222 .275 .07 ffe2a0 0", "L .943 .31 .06 ffe2a0 0", "O .222 .21 .08 .18 t 1.4 0 240", "O .943 .27 .075 .15 t 1.4 2 230", "U .13 6", "G .02 .45 .38 .6 8 ffffff"],
    c11: ["O .3 .2 .26 .1 t 1.4", "O .555 .09 .2 .17 t 1.4 1", "F .85 .4 .6 ffffff", "F .27 .45 .4 ffffff", "O .9 .62 .13 .13 b .8", "U .1 4", "L .925 .42 .05 ffd070 0"],
    c12: ["O .635 .19 .14 .22 t 1.1 0 270", "O .677 .305 .095 .13 t 1.2 1 240", "O .535 .33 .085 .13 t 1.2 2 230", "O .782 .37 .07 .11 t 1.2 3 220", "L .635 .25 .1 fff0a8 0", "O .82 .21 .15 .22 t .7", "O .065 .6 .14 .2 b .8", "R .2 .2 .9 .7"],
    c13: ["L .48 .06 .12 ff5ad0 2", "L .36 .26 .14 5ad8ff 2", "L .85 .08 .1 5ad8ff 2", "L .54 .25 .08 ff6ad0 2", "L .757 .5 .1 ffd24a 0", "S .018 .42 .035 .09 6ad0ff", "S .19 .41 .035 .08 6ad0ff", "S .267 .415 .02 .07 6ad0ff", "S .936 .46 .03 .08 b070ff", "S .425 .47 .02 .05 6ad0ff", "Z .66 .12 100 .8 ff7ae0", "Z .66 .12 60 .8 7ad8ff"],
    c14: ["A .44 .495 .52 .53 .3", "U .18 5 .2 .73", "R .15 .2 .9 .8"],
    c15: ["L .92 .13 .12 eef4ff 3", "L .3 .38 .07 eef4ff 0", "L .803 .43 .06 eef4ff 0", "W .43 .5", "F .2 .45 .5 c9bfb0", "L .655 .56 .06 ffe0a0 0"],
    c16: ["O .53 .6 .42 .16 b .8", "U .23 7", "O .955 .6 .09 .3 b .9", "R .1 .3 .8 .8"],
    c17: ["O .67 .54 .2 .22 b 1.2", "F .895 .3 .4 8a8a90", "U .22 5"],
    c18: ["O .533 .16 .062 .16 t 3", "O .61 .2 .098 .21 t 2.4 1", "O .685 .19 .06 .17 t 3 2", "O .745 .2 .068 .17 t 3 .5", "O .818 .19 .076 .18 t 2.6 1.5", "O .89 .18 .07 .18 t 3 2.5", "O .955 .16 .068 .2 t 3 3", "O .14 .51 .2 .18 b .9", "O .928 .44 .05 .2 t 1.6 0 240"],
    c19: ["L .385 .28 .13 ff6ad8 2", "L .57 .28 .13 ff6ad8 0", "L .757 .28 .13 ff6ad8 0", "L .58 .1 .2 ff8ae4 2", "L .298 .24 .05 fff0c8 0", "L .468 .2 .05 fff0c8 0", "L .66 .2 .05 fff0c8 0", "O .035 .4 .09 .38 b .8", "O .275 .1 .11 .19 t .7", "O .84 .33 .1 .18 b .8", "F .1 .33 .3 ffffff"],
    c20: ["A .67 .56 .955 .66 .6", "D .68,.5 .706,.5 .708,.7 .678,.7", "D .842,.49 .88,.49 .882,.7 .84,.7", "D .813,.53 .819,.53 .819,.68 .813,.68", "U .1 4"],
    c21: ["O .57 .57 .22 .4 t .35", "O .8 .52 .2 .44 t .35 2", "O .05 .17 .15 .34 t .7", "O .27 .65 .22 .24 t .6", "G .4 .05 .52 .35 6 fff0c0", "R .5 .1 1 .8", "O .12 .33 .12 .18 b .7"],
    c22: ["V .384 .49 .045 .28", "V .72 .56 .1 .2", "V .885 .62 .1 .1", "A .4 .66 .96 .73 .8", "F .22 .33 1 ffffff", "B .198 .625 .08 .07", "L .198 .62 .11 ff9a3a 1", "O .045 .1 .1 .23 t 1"],
    c23: ["G .72 .4 .94 .64 16 fff0a0", "O .07 .17 .14 .36 t .7", "L .82 .47 .12 ffd860 0"],
    c24: ["L .17 .74 .2 b04aff 2", "L .9 .72 .18 c05aff 2", "L .21 .13 .08 ffd060 0", "L .853 .13 .1 ffd060 0", "O .305 .35 .06 .3 b 1.5", "O .84 .38 .028 .2 b 1.5 1"],
    c25: ["L .15 .04 .04 ffd98a 0", "L .392 .1 .045 ffd98a 0", "L .48 .115 .045 ffd98a 0", "L .57 .1 .045 ffd98a 0", "L .656 .06 .045 ffd98a 0", "L .745 .025 .045 ffd98a 0", "P .103 .275 .1 .26", "P .892 .33 .078 .22", "L .34 .46 .14 a24aff 2", "O .05 .5 .12 .16 b .9", "O .83 .52 .12 .12 b .9", "Z .2 .02 80 .7 ff5ad0", "Z .8 .02 100 .7 5ad0ff", "L .912 .68 .05 ffb050 1"],
    c26: ["A .71 .445 1 .49 .3", "A .81 .52 1 .6 .25", "D .886,.5 .901,.5 .901,.68 .886,.68", "U .12 5"],
    c27: ["R .1 .1 .95 .85", "O .065 .17 .09 .34 t .5", "L .32 .17 .06 fff0c0 0", "L .43 .29 .05 fff0c0 0", "L .98 .23 .05 fff0c0 0"],
    c28: ["O .235 .34 .34 .7 t 1 0 200", "U .3 9 .48 .92", "L .82 .33 .1 ffc060 0"],
    c29: ["F .716 .15 1.7 6a6070", "F .59 .34 .6 b0a8b8", "L .222 .27 .09 ffd27a 0", "L .19 .5 .08 ffe0a0 0", "W .16 .5", "O .965 .64 .07 .26 b .8"],
    c30: ["L .735 .12 .1 fff0c0 0", "L .833 .2 .08 fff0c0 0", "L .925 .3 .07 fff0c0 0", "S .635 .43 .02 .035 6affc0", "L .343 .125 .06 50547a 0", "L .52 .43 .1 8ad0ff 0"],
    c31: ["A .11 .6 .79 .745", "U .16 5"],
    c32: ["A .125 .585 .835 .765", "D .627,.57 .635,.57 .635,.7 .627,.7", "D .8,.57 .808,.57 .808,.69 .8,.69", "L .9 .17 .1 ffc060 1", "K .722 .638 .168 .075", "L .7 .1 .13 50547a 0", "L .16 .5 .07 ffb050 0", "F .3 .62 1.4 c8c4f0", "F .6 .62 1.4 c8c4f0", "G .09 .4 .31 .53 6 ffcf80"],
    c33: ["G .6 .06 .86 .62 26 ffe08a", "G .12 .3 .28 .6 12 ffe08a", "G .22 .34 .56 .46 14 ffd060", "G .82 .04 .98 .34 12 ffd060", "L .115 .65 .08 ffb040 1", "L .545 .6 .07 ffb040 1", "L .908 .66 .1 ffb040 1", "L .73 .4 .22 ffd890 0"],
    c34: ["V .262 .55 .15 .12", "V .462 .55 .11 .1", "V .62 .52 .08 .08", "A .15 .615 .92 .74", "O .07 .52 .16 .24 b .8", "F .26 .64 .5 ffffff"],
    c35: ["R .02 .05 .6 .8", "L .467 .16 .09 ffe6b0 0", "O .467 .12 .085 .23 t 1.2 0 250", "L .53 .45 .07 e8f0ff 0"],
    c36: ["L .19 .56 .1 ffe6b0 0", "L .4 .56 .13 fff0d0 0", "L .6 .56 .1 fff0d0 0", "L .83 .54 .05 ffe6b0 0", "L .955 .54 .05 ffe6b0 0", "S .46 .57 .03 .03 a0d0ff", "S .335 .58 .03 .03 a0d0ff", "O .93 .66 .15 .17 b 1.6", "G .1 .62 .95 .9 16 d8ff70"],
    c37: ["G .42 .42 .54 .66 22 4a9aff", "G .6 .42 .72 .66 22 4a9aff", "G .04 .4 .16 .5 8 4a9aff", "S .166 .54 .1 .08 9ad0ff", "S .312 .54 .08 .07 9ad0ff", "S .783 .545 .08 .08 9ad0ff", "S .911 .545 .075 .08 9ad0ff", "L .565 .6 .13 3a7aff 0"],
    c38: ["F .325 .4 .8 ffffff", "F .845 .3 .8 ffffff", "L .28 .25 .16 ffc060 0", "L .1 .58 .08 ffb040 1", "L .612 .55 .05 ffb040 1", "L .655 .55 .05 ffb040 1", "U .17 4", "L .45 .06 .04 ffc060 1"],
    c39: ["L .927 .18 .04 ff3a2a 2", "F .3 .6 .6 d8c0a0", "W .52 .4", "U .22 4 .01 .9", "R .2 .2 .9 .7"],
    c40: ["L .674 .1 .08 fff0c8 0", "L .773 .155 .08 fff0c8 0", "L .824 .18 .07 fff0c8 0", "A .34 .575 .502 .665 .6", "G .74 .1 1 .38 12 fff0c0", "O .627 .31 .13 .19 b .8"],
    c41: ["O .6 .36 .075 .36 t .8", "O .8 .36 .09 .36 t .8 1", "O .928 .33 .065 .32 t .8 2", "F .07 .36 .5 ffffff", "F .735 .46 .3 ffffff", "A .35 .535 .44 .575 .3", "U .16 3"],
    c42: ["B .235 .37 .2 .22", "L .235 .4 .3 ff8a2a 1", "L .885 .11 .08 ffc060 1", "O .885 .1 .075 .22 t 1.3 0 250", "A .71 .51 .82 .58 .6", "W .455 .43"],
    c43: ["Z .278 .03 62 .75 b8a8ff", "Z .345 .06 74 .75 b8a8ff", "Z .73 .03 118 .75 b8a8ff", "Z .665 .06 106 .75 b8a8ff", "L .505 .11 .13 e8ecff 0", "L .145 .55 .07 ffffff 3", "L .855 .55 .07 ffffff 3", "G .2 .48 .8 .66 24 ffe0a0", "O .1 .3 .13 .56 t .5", "O .9 .3 .13 .56 t .5 1"],
    c44: ["O .1 .33 .115 .21 t 1.4", "U .2 5", "L .432 .16 .05 ffffff 0"],
    c45: ["Z .145 .05 78 .8 a860ff", "Z .195 .06 66 .8 c070ff", "Z .265 .1 100 .8 8a60ff", "A .535 .535 .845 .66 .7", "P .16 .53 .11 .36", "P .334 .53 .075 .13", "L .16 .03 .06 e0c0ff 3", "U .14 4 .32 .95"],
    c46: ["O .385 .21 .16 .44 t 1 0 280", "O .297 .36 .085 .18 t 1.4 2 240", "O .752 .3 .1 .2 t 1.4 3 250", "O .43 .43 .05 .1 t 1.8 1 210", "O .57 .4 .05 .1 t 1.8 2 220", "L .383 .13 .12 ff7a3a 0", "L .935 .06 .13 ff7a3a 0", "L .297 .35 .06 ff8a3a 0", "L .75 .28 .07 ff8a3a 0", "O .088 .46 .14 .54 t .6", "O .215 .42 .065 .44 t .7"],
    c47: ["O .895 .5 .15 .18 b .5", "O .045 .47 .11 .26 b .9", "O .95 .64 .07 .17 b 1", "U .1 4", "O .09 .22 .12 .34 t .9 0 260", "F .68 .2 .5 ffffff"],
    c48: ["A .578 .507 1 .627 .9", "D .8215,.112 .824,.1 .838,.085 .853,.1 .8555,.112 .8555,.27 .8215,.27", "O .227 .2 .34 .2 t .6", "O .553 .33 .09 .13 t .7 1", "B .233 .4 .05 .05 0", "L .233 .405 .09 ff8a2a 1", "L .4 .185 .11 ffc860 0", "L .459 .342 .05 ffc860 0", "L .183 .305 .05 ffb860 0", "L .268 .322 .05 ffb860 0", "G .74 .515 .8 .62 14 fff0b0", "U .14 6 .585 .9"],
    c49: ["D .2651,.1050 .2690,.1050 .2690,.3100 .2651,.3100", "D .3475,.1050 .3520,.1050 .3520,.3100 .3475,.3100", "D .3839,.1050 .3878,.1050 .3878,.3100 .3839,.3100", "D .4197,.1050 .4241,.1050 .4241,.3100 .4197,.3100", "D .4549,.1050 .4588,.1050 .4588,.3100 .4549,.3100", "D .5475,.1050 .5514,.1050 .5514,.3100 .5475,.3100", "D .5822,.1050 .5861,.1050 .5861,.3100 .5822,.3100", "D .6185,.1050 .6224,.1050 .6224,.3100 .6185,.3100", "D .6515,.1050 .6559,.1050 .6559,.3100 .6515,.3100", "D .6844,.1050 .6883,.1050 .6883,.3100 .6844,.3100", "D .7202,.1050 .7241,.1050 .7241,.3100 .7202,.3100", "D .7566,.1050 .7599,.1050 .7599,.3100 .7566,.3100", "D .2400,.0985 .3020,.0985 .3020,.1055 .2400,.1055", "D .2400,.1995 .3020,.1995 .3020,.2060 .2400,.2060", "D .3110,.0985 .4910,.0985 .4910,.1055 .3110,.1055", "D .3110,.1995 .4910,.1995 .4910,.2060 .3110,.2060", "D .5170,.0985 .7970,.0985 .7970,.1055 .5170,.1055", "D .5170,.1995 .7970,.1995 .7970,.2060 .5170,.2060", "C .055 .52 9", "C .957 .52 9", "L .354 .16 .1 ffe0a0 0", "L .647 .16 .1 ffe0a0 0", "L .803 .235 .08 ffe0a0 0", "L .171 .355 .06 ffe0a0 0", "L .824 .36 .06 ffe0a0 0", "L .24 .3 .1 ffe08a 0", "G .22 .62 .265 .9 12 ffe0a0", "G .35 .62 .38 .85 7 ffd8a0", "G .68 .62 .7 .85 7 ffd8a0", "G .81 .62 .835 .85 7 ffd8a0", "R .15 .15 .75 .75"],
    c50: ["O .795 .365 .065 .13 t 1.6", "O .845 .525 .065 .14 t 1.4 1", "O .835 .65 .08 .055 t 1.5 2", "O .208 .773 .02 .036 b 3 0 90", "O .222 .77 .018 .036 b 3 2 110", "O .258 .776 .02 .035 b 4 1 74", "O .277 .776 .02 .035 b 4 2 88", "O .296 .774 .02 .035 b 3.5 3 100", "O .17 .358 .02 .035 b 3 1 110", "O .237 .318 .018 .03 b 3 2 95", "O .282 .291 .018 .03 b 3 0 120", "O .384 .127 .018 .032 b 3 0 105", "O .635 .137 .018 .03 b 3 1 100", "U .1 8 0 .33", "U .16 7 .665 .835", "U .43 4 0 .145", "L .104 .572 .1 fff0b0 0", "R .02 .4 .5 .85"],
    c51: ["O .347 .37 .09 .27 t .5 0 260", "L .156 .496 .06 ffb030 4", "L .497 .492 .06 ffb030 4", "L .836 .493 .06 ffb030 4", "L .59 .443 .035 ffb030 4", "L .202 .278 .04 ffb030 4", "L .757 .452 .028 ffb030 4", "L .092 .257 .06 ffc060 0", "L .958 .227 .06 ffc060 0", "L .94 .37 .07 ffb860 0", "L .445 .22 .09 ffe08a 0", "F .152 .36 .22 6a6070", "F .365 .5 .16 c8a080", "U .12 5 .35 .6", "R .3 .3 .9 .7"],
    c52: ["O .356 .535 .02 .056 b 3 0 160", "S .437 .522 .058 .046 6ad0ff", "S .315 .53 .04 .04 6ad0ff", "L .45 .465 .035 ffe8c0 0", "L .866 .457 .09 ffd070 0", "G .845 .74 .885 .95 9 ffe0a0", "G .1 .74 .13 .85 5 ffe0a0", "U .36 4 .845 .925", "R .45 .35 1 .85"],
    c53: ["A .11 .607 .9 .688 .7", "D .355,.69 .365,.665 .395,.64 .42,.62 .435,.65 .447,.69", "D .1,.69 .1,.62 .14,.61 .165,.635 .19,.69", "D .888,.69 .9,.6 .905,.6 .905,.69", "O .06 .595 .12 .2 b 1.1", "O .15 .65 .09 .09 b 1.2 1", "O .41 .655 .09 .09 b 1.2 2", "O .95 .62 .1 .16 b 1.1 3", "L .215 .415 .06 ffc870 0", "L .4 .415 .06 ffc870 0", "L .467 .41 .04 ffd890 0", "L .627 .415 .06 ffc870 0", "L .227 .257 .1 ffe08a 0", "G .13 .62 .88 .68 14 ffe0a0", "G .02 .5 .97 .6 12 e8ff90", "U .13 6 .1 .36", "R .3 .4 .95 .75"],
    c54: ["L .06 .335 .1 ffe0a0 0", "L .371 .44 .045 ffd070 0", "L .62 .47 .1 ffcf80 0", "G .43 .455 .78 .52 16 ffe6a0", "G .1 .72 .16 .92 9 ffe0a0", "G .04 .72 .07 .85 5 ffe0a0", "U .17 4 .105 .168", "R .02 .2 .5 .85", "R .1 .3 .95 .85"],
    c55: ["A .37 .508 .68 .563 .5", "D .52,.535 .562,.535 .562,.57 .52,.57", "G .3 .52 .72 .715 18 ffdca8", "L .925 .4 .07 ffc070 0", "L .12 .13 .06 ffb0c8 0", "U .13 4 .47 .62", "R .1 .2 .7 .85"],
    c62: ["O .493 .585 .032 .12 t 3 0", "O .53 .585 .022 .12 t 2.4 1", "O .564 .585 .032 .12 t 3 2", "L .34 .72 .08 ffcf80 0", "L .535 .73 .08 ffcf80 0", "L .74 .72 .08 ffcf80 0", "G .02 .82 .98 .95 14 ffc890"],
    c63: ["R .2 .3 .75 .8", "U .09 5 .28 .75", "G .3 .7 .98 .94 10 ffe8c0"],
    c64: ["A .132 .54 .866 .594 .6", "D .12,.53 .27,.53 .19,.55 .13,.572", "D .12,.6 .13,.576 .2,.59 .3,.6", "D .74,.53 .88,.53 .868,.572 .81,.55", "D .88,.6 .868,.576 .8,.59 .7,.6", "V .489 .515 .092 .056", "V .488 .463 .046 .034", "V .484 .428 .036 .026", "V .478 .402 .03 .018", "R .08 .05 .45 .5", "G .02 .7 .98 .94 10 ffd8a0"],
    c65: ["L .287 .683 .05 ffb850 0", "L .377 .683 .05 ffb850 0", "L .452 .683 .05 ffb850 0", "L .526 .683 .05 ffb850 0", "L .595 .683 .05 ffb850 0", "L .658 .683 .05 ffb850 0", "L .024 .59 .05 ffd080 1", "L .045 .628 .035 ffd080 1", "L .285 .39 .03 ffc060 0", "L .525 .425 .03 ffc060 0", "G .05 .82 .98 .95 18 ffb870", "U .12 6 .45 .85"],
    c66: ["L .589 .408 .11 ffb040 0", "R .35 .3 .75 .7", "G .3 .7 .85 .9 14 ffb870", "U .11 4 .53 .72"],
    c67: ["O .037 .13 .045 .19 t 2.4 0", "O .073 .135 .045 .18 t 2.4 1", "O .112 .13 .05 .16 t 2.4 2", "L .337 .429 .03 ffe0a0 3", "L .396 .436 .03 ffe0a0 3", "L .481 .448 .03 ffe0a0 3", "L .513 .447 .03 ffe0a0 3", "L .588 .457 .03 ffe0a0 3", "L .647 .463 .03 ffe0a0 3", "L .135 .437 .03 ffe0a0 3", "L .69 .57 .1 ffd070 0", "L .42 .62 .1 ffb850 0", "G .02 .72 .98 .93 20 ffd0a0", "U .07 5 .3 1"],
    c68: ["R .35 .35 .75 .75", "U .16 4 .33 .47", "G .15 .72 .95 .94 10 ffd8a0"],
    c69: ["L .011 .454 .05 ffc070 0", "L .114 .426 .055 ffc070 0", "L .152 .479 .045 ffc070 0", "L .194 .451 .045 ffc070 0", "L .242 .468 .04 ffc070 0", "L .279 .483 .035 ffc070 0", "L .71 .483 .035 ffc070 0", "L .77 .461 .045 ffc070 0", "L .833 .478 .045 ffc070 0", "L .879 .426 .055 ffc070 0", "L .453 .081 .05 fff8e8 0", "L .548 .081 .05 fff8e8 0", "L .471 .17 .045 fff8e8 0", "L .528 .17 .045 fff8e8 0", "O .085 .345 .17 .08 t .7", "G .2 .68 .85 .94 18 fff0d0", "R .3 .2 .75 .7"],
    c70: ["L .168 .647 .07 ffc860 0", "L .5 .643 .08 ffc860 0", "L .959 .667 .07 ffc860 0", "L .021 .263 .02 ffc860 0", "L .112 .06 .09 c8d8ff 0", "O .362 .61 .1 .12 b 1", "O .805 .645 .09 .13 b 1 1", "G .04 .45 .96 .74 9 dcff90"],
    c71: ["L .502 .074 .07 ffd070 0", "R .2 .2 .85 .8", "U .06 4 .55 .85", "G .1 .8 .95 .96 8 ffe0ee"],
    c72: ["O .327 .605 .014 .08 t 4 0", "O .342 .605 .014 .08 t 4 1", "O .5705 .605 .014 .08 t 4 2", "O .5855 .605 .014 .08 t 4 3", "L .108 .694 .05 ffd070 0", "L .194 .694 .05 ffd070 0", "L .305 .7 .05 ffd070 0", "L .398 .7 .05 ffd070 0", "L .517 .7 .05 ffd070 0", "L .604 .7 .05 ffd070 0", "L .69 .7 .05 ffd070 0", "G .02 .76 .4 .95 12 ffc070", "U .1 6 .3 .8"],
    c73: ["L .502 .639 .07 ffd890 0", "U .12 5 .001 .15", "G .1 .78 .95 .96 12 ffc080"],
    c74: ["U .1 6 .25 .8", "R .1 .2 .7 .85", "G .3 .75 .98 .95 9 fff0c0"],
    c75: ["L .879 .672 .05 ffb860 0", "L .957 .65 .06 ffb860 0", "L .497 .62 .05 ffd8a0 0", "U .07 5 .15 .85", "G .05 .8 .95 .96 10 ffc890"],
    c76: ["A .385 .534 .685 .622 .7", "D .478,.59 .522,.59 .522,.63 .478,.63", "D .668,.53 .7,.53 .7,.6 .68,.6", "G .36 .62 .7 .77 16 ffffff", "U .18 5 .43 .62", "R .1 .3 .6 .85"],
    c77: ["L .154 .35 .05 ffc060 0", "L .311 .3 .035 ffc060 0", "L .347 .432 .035 ffc060 0", "L .559 .266 .025 ffc060 0", "L .73 .394 .04 ffc060 0", "L .766 .475 .04 ffc060 0", "L .772 .552 .04 ffc060 0", "L .712 .24 .025 ffc060 0", "L .837 .252 .035 ffc060 0", "L .855 .328 .035 ffc060 0", "L .867 .4 .035 ffc060 0", "L .879 .478 .035 ffc060 0", "U .07 4 .68 .86", "R .2 .5 .8 .85"],
    c78: ["O .6518 .085 .024 .07 t 6 0 150", "L .84 .52 .1 ffc060 0", "U .13 7 .05 .55", "G .05 .83 .95 .97 14 ffc080"],
    c79: ["V .6 .57 .03 .11", "V .7275 .57 .03 .11", "V .6335 .455 .008 .08", "V .68 .455 .008 .08", "G .53 .625 .8 .65 10 ffffff", "U .1 5 .15 .4", "G .1 .78 .95 .96 8 ffd0a0"],
    c80: ["L .279 .342 .045 fff0c0 3", "L .357 .363 .03 fff0c0 3", "L .436 .364 .03 fff0c0 3", "L .525 .373 .03 fff0c0 3", "L .635 .373 .03 fff0c0 3", "L .764 .376 .03 fff0c0 3", "L .877 .39 .03 fff0c0 3", "L .945 .399 .03 fff0c0 3", "L .603 .418 .03 fff0c0 3", "L .499 .425 .025 fff0c0 3", "L .55 .53 .1 ffd890 0", "L .825 .59 .04 ffd890 0", "L .924 .598 .04 ffd890 0", "G .02 .72 .98 .95 18 ffd8a8", "U .1 4 .1 .8"],
    c81: ["O .459 .205 .04 .055 t 5 0", "O .18 .393 .06 .07 t 5 1", "O .163 .145 .095 .055 t .8 0", "O .433 .124 .095 .055 t .8 1", "O .166 .297 .1 .065 t .8 2", "O .434 .293 .1 .065 t .8 3", "U .07 4 .81 .97", "R .1 .2 .7 .85"],
    c82: ["U .1 6 .02 .24", "R .1 .25 .85 .85", "G .05 .62 .95 .73 10 fff0b0"],
    c83: ["L .389 .581 .05 ffe0b0 0", "L .606 .581 .05 ffe0b0 0", "L .417 .161 .02 ffd070 0", "L .411 .306 .02 ffd070 0", "L .581 .3 .02 ffd070 0", "L .203 .495 .1 ffb040 0", "U .19 4 .63 .77", "R .1 .3 .7 .85"],
    c84: ["V .5 .42 .02 .26", "V .273 .525 .025 .035", "V .721 .535 .028 .035", "V .383 .498 .016 .02", "V .688 .513 .014 .02", "A .19 .523 .385 .549 .4", "A .345 .568 .59 .6 .5", "A .615 .536 .83 .56 .4", "A .44 .525 .57 .543 .4", "G .34 .565 .6 .6 10 ffffff", "U .1 4 .23 .57", "R .02 .1 .5 .85"],
    c85: ["L .326 .352 .07 fff2d0 0", "L .387 .358 .05 fff2d0 3", "L .632 .422 .05 fff2d0 0", "L .767 .47 .045 fff2d0 0", "L .508 .686 .03 fff0c0 0", "L .584 .686 .03 fff0c0 0", "F .372 .7 .3 d8d2cc", "F .612 .7 .2 d8d2cc", "U .06 5 .3 .75", "R .1 .3 .7 .85"],
    c86: ["L .649 .645 .05 ffd070 0", "L .568 .63 .04 ffd070 0", "L .72 .65 .035 ffd070 0", "L .828 .65 .03 ffd070 0", "U .16 6 .53 .97", "R .3 .3 .9 .8", "G .1 .78 .95 .96 6 ffe8c0"],
    c87: ["A .215 .682 .86 .75 .8", "A .86 .63 1 .75 .7", "A .1 .73 .3 .75 .7", "D .027,.706 .101,.706 .1,.87 .03,.87", "D .446,.703 .504,.703 .501,.87 .448,.87", "D .898,.706 .968,.706 .965,.87 .911,.87", "V .024 .645 .04 .06", "V .086 .64 .055 .06", "F .06 .69 .35 ffffff", "G .3 .68 .95 .745 14 fff2c8", "U .09 5 .001 .22", "R .1 .3 .8 .85"],
    c88: ["L .413 .745 .05 ffe0a0 0", "L .567 .745 .06 ffe0a0 0", "L .637 .745 .05 ffe0a0 0", "L .47 .745 .04 ffe0a0 0", "U .07 7 .02 .36", "U .2 5 .66 .98", "R .1 .4 .9 .85"],
    c89: ["U .08 7 .1 .9", "U .24 4 .4 .65", "R .1 .4 .9 .85", "G .1 .72 .95 .94 8 ffe8c8"],
    c90: ["L .529 .385 .07 ffd080 1", "L .47 .5 .05 ffc060 0", "L .602 .51 .05 ffc060 0", "L .53 .515 .05 ffc060 0", "L .391 .485 .04 ffc060 0", "L .69 .487 .04 ffc060 0", "L .283 .468 .04 ffc060 0", "L .0765 .33 .04 ffd080 0", "R .1 .1 .8 .85", "G .1 .76 .95 .96 6 ffe8c0"],
    c91: ["F .347 .335 .55 ffffff", "L .5445 .385 .035 ff2818 4", "L .3175 .07 .1 ffd890 0", "L .761 .07 .1 ffd890 0", "L .27 .44 .06 ffb040 1", "F .508 .53 .18 ffffff", "F .583 .53 .18 ffffff", "G .19 .56 .4 .67 9 ffc890", "G .02 .73 .98 .95 12 ffd8a0", "R .03 .1 .6 .85"],
    c94: ["O .4877 .33 .0095 .042 t 5 0 150", "O .5018 .33 .0095 .042 t 5 1 150", "O .5155 .33 .0095 .042 t 5 2 150", "L .0765 .52 .05 ffd890 0", "L .2925 .608 .035 ffd890 0", "L .697 .608 .035 ffd890 0", "L .9125 .522 .05 ffd890 0", "U .11 6 .17 .46", "U .3 4 .56 .8", "R .58 .12 .8 .5", "G .1 .8 .95 .96 9 ffe0a8"],
    c92: ["L .43 .492 .075 ff9a30 1", "L .5005 .478 .1 ff9a30 1", "L .5705 .492 .075 ff9a30 1", "L .395 .651 .03 ffb030 0", "L .608 .651 .03 ffb030 0", "L .121 .391 .022 ffa030 4", "L .245 .397 .022 ffa030 4", "L .837 .39 .022 ffa030 4", "L .965 .384 .022 ffa030 4", "L .11 .115 .06 ffc060 3", "L .29 .08 .07 ffc060 0", "L .33 .105 .05 ffc060 3", "L .666 .105 .05 ffc060 3", "L .71 .08 .07 ffc060 0", "L .886 .115 .06 ffc060 3", "P .33 .515 .1 .19", "P .671 .515 .1 .19", "G .05 .8 .95 .97 14 ffc070", "R .1 .1 .9 .8"],
    c61: ["L .028 .075 .13 ffe9a8 0", "L .33 .5 .05 ffe0a0 0", "L .505 .5 .04 ffd890 0", "G .02 .56 .98 .73 16 fff0b0", "U .17 4 .55 .82"],
    c60: ["L .073 .433 .05 ffe0b0 3", "L .973 .38 .05 ffe0b0 3", "L .348 .51 .07 ffb060 0", "L .475 .515 .07 ffb060 0", "L .588 .51 .07 ffb060 0", "L .72 .515 .07 ffb060 0", "L .058 .65 .03 ffd890 0", "L .943 .65 .03 ffd890 0", "G .02 .72 .98 .93 14 ffc890", "U .14 4 .3 .7"],
    c56: ["A .11 .664 .92 .783 .8", "D .232,.66 .41,.66 .41,.722 .232,.715", "D .4,.66 .95,.66 .95,.706 .4,.7", "G .12 .69 .9 .775 18 ffdca0", "L .085 .377 .1 ffe0a0 0", "L .632 .5 .03 ff9a5a 1", "U .13 5 .2 .54"],
    c57: ["A .08 .49 1 .596 .8", "D 0,.48 .235,.48 .225,.535 .1,.572 0,.575", "D .755,.48 .755,.527 .84,.54 1,.567 1,.48", "G .24 .5 .95 .71 20 ffc888", "L .275 .32 .12 ffd890 0", "U .12 5 .3 .52"],
    c58: ["L .556 .26 .05 fff0c8 3", "L .16 .56 .12 ffb860 0", "L .29 .56 .1 ffb860 0", "L .38 .56 .08 ffb860 0", "L .9 .57 .1 ffb860 0", "L .1 .388 .03 fff0c8 0", "L .218 .42 .03 fff0c8 0", "G .02 .72 .98 .93 18 ffd0a0", "U .12 4 .48 .92", "R .3 .3 .9 .85"],
    c59: ["L .055 .475 .13 ffe0a0 0", "G .02 .78 .3 .95 12 ffdca0", "U .2 5 .1 .32", "R .05 .3 .6 .85"],"01-restera": ["A .14 .56 .55 .75", "A .55 .64 .9 .75", "V .885 .6 .05 .08", "K .24 .7 .24 .18", "F .81 .04 .35 e0d4d8", "L .35 .4 .14 ffc870 0", "O .5 .8 .8 .1 b 1.2", "O .955 .68 .12 .22 b .8", "U .2 6"],
    "02-notte": ["L .167 .11 .12 ffcf70 1", "L .272 .42 .06 ffcf70 0", "L .34 .43 .04 ffcf70 0", "A .575 .575 1 .72", "L .7 .1 .13 e8f0ff 0", "O .69 .74 .26 .1 b 1.4", "G .6 .4 1 .5 8 ffd070"],
    "03-tempesta": ["L .87 .12 .1 ffc060 1", "L .792 .36 .06 ffc060 0", "A .078 .57 .44 .8", "D .07,.835 .1,.82 .2,.79 .25,.783 .3,.773 .38,.738 .45,.712 .45,.83 .07,.86", "D .453,.6 .436,.66 .415,.695 .385,.728 .355,.74 .355,.755 .39,.75 .42,.715 .445,.68 .46,.62", "D .07,.74 .09,.76 .12,.785 .17,.81 .17,.825 .12,.805 .09,.785 .07,.765", "O .91 .53 .09 .13 b 1.5"],
    "00-palestra": ["O .223 .33 .125 .68 t .8 0 260", "O .36 .32 .09 .66 t .8 1 240", "O .45 .32 .07 .62 t .8 2 220", "O .929 .285 .065 .17 t 2.2 0 120", "L .67 .11 .09 ffe0a0 0", "O .97 .58 .06 .22 t 1", "R .02 .05 .7 .85"]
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
  // ritaglio dello sfondo con i bordi che svaniscono; il cielo si toglie, cosi' dietro le nuvole continuano a scorrere
  function toppa(base, x, y, w, h, sfuma, cielo) {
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
    if (cielo) {
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = "#000";
      c.drawImage(cielo, -Math.round(x), -Math.round(y), LAR, ALT);
    }
    return o;
  }
  function sagomaFerma(base, punti) {                    // cio' che sta davanti all'acqua: si ritaglia una volta sola
    const q = punti.map((p) => p.split(",").map(Number)), xs = q.map((p) => p[0] * LAR), ys = q.map((p) => p[1] * ALT), x = Math.floor(Math.min.apply(null, xs)), y = Math.floor(Math.min.apply(null, ys)), o = document.createElement("canvas");
    o.width = Math.ceil(Math.max.apply(null, xs)) - x;
    o.height = Math.ceil(Math.max.apply(null, ys)) - y;
    const c = o.getContext("2d");
    c.beginPath();
    q.forEach((p, i) => c.lineTo(xs[i] - x, ys[i] - y));
    c.clip();
    c.drawImage(base, -x, -y);
    return { o, x, y };
  }
  let pronta = "", voci = [];
  function prepara(id, base) {
    if (pronta === id) return true;
    const cielo = N.sagomaCielo ? N.sagomaCielo(id) : 0;
    if (cielo === null) return false;                    // la sagoma si sta ancora caricando
    pronta = id;
    voci = (T[id] || []).map((r, j) => {
      const p = r.split(" "), k = p[0], n = p.slice(1).map((w) => (/^-?[.\d]+$/.test(w) && w.length < 6 ? +w : w)), v = { k, n, j };
      if (k === "O" || k === "K" || k === "P") {
        const w = n[2] * LAR, h = n[3] * ALT, x = cl(n[0] * LAR - w / 2, 0, LAR - 9), y = cl(n[1] * ALT - h / 2, 0, ALT - 9);
        v.w = Math.min(w, LAR - x);
        v.h = Math.min(h, ALT - y);
        v.x = x;
        v.y = y;
        v.o = toppa(base, x, y, v.w, v.h, k !== "O" || n[7] || n[5] >= 2 ? 0.11 : 0.24, cielo);
      }
      if (k === "D") Object.assign(v, sagomaFerma(base, n));
      return v;
    });
    // i vapori vanno sopra a tutto, l'acqua sotto
    const ordine = "AKDOPVLSGZBWRFUC";
    voci.sort((a, b) => ordine.indexOf(a.k) - ordine.indexOf(b.k));
    return true;
  }
  const luce = (c, h, x, y, r, a) => { if (a > 0.01) { c.globalAlpha = Math.min(1, a); c.drawImage(alone(h), x - r, y - r, r * 2, r * 2); } };
  const DISEGNI = {
    A(c, v, t, base, X, Y) {
      // l'acqua si rifa' a strisce: ogni riga scivola di lato per conto suo, piu' larga verso chi guarda
      const n = v.n, x0 = n[0] * LAR, w = (n[2] - n[0]) * LAR, y0 = n[1] * ALT, h = (n[3] - n[1]) * ALT, m = 14, forza = n[4] || 1;
      c.globalAlpha = 0.72;
      let y = 0, j = 0;
      while (y < h) {
        const q = y / h, a = 3 + 7 * q, d = forza * (1.2 + 6 * q) * (Math.sin(t * 0.045 + y * 0.16) + 0.6 * Math.sin(t * 0.071 - y * 0.09)), sx = Math.max(0, x0 + m + d);
        c.drawImage(base, sx, y0 + y + Math.sin(t * 0.05 + y * 0.3) * 1.4 * forza, w - m * 2, a, X(x0 + m), Y(y0 + y), w - m * 2, a + 0.6);
        y += a;
        j++;
      }
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "#fff4d0";
      for (let k = 0; k < 26 * forza; k++) {
        const u = caso(k + v.j * 31), z = caso(k * 3 + 7), f = Math.sin(t * (0.03 + 0.04 * caso(k * 5)) + k * 2.1);
        if (f < 0.2) continue;
        c.globalAlpha = 0.34 * (f - 0.2);
        c.fillRect(X(x0 + w * (0.05 + 0.9 * u) + 14 * Math.sin(t * 0.02 + k)), Y(y0 + h * z), (14 + 46 * z) * f * forza, 1.5 + 2 * z);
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
      const b = Math.exp(-((t % 26) / 26) * 5), k = 1 + 0.026 * b;
      c.translate(X(v.x + v.w / 2), Y(v.y + v.h / 2));
      c.scale(k, k);
      c.drawImage(v.o, -v.w / 2, -v.h / 2);
    },
    D(c, v, t, base, X, Y) {
      c.drawImage(v.o, X(v.x), Y(v.y));
    },
    L(c, v, t, base, X, Y) {
      const n = v.n, m = n[4], f = v.j * 2.3;
      const a = m === 1 ? 0.5 + 0.16 * Math.sin(t * 0.31 + f) + 0.14 * Math.sin(t * 0.47 + f * 3) + 0.1 * Math.sin(t * 0.83)
        : m === 2 ? (caso(Math.floor(t / 5) + v.j * 17) < 0.07 ? 0.12 : 0.52 + 0.12 * Math.sin(t * 0.09 + f))
          : m === 4 ? 0.12 + 1.05 * Math.pow(Math.max(0, Math.sin(t * 0.105 + v.j * 1.3)), 3)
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
      const fa = n[4] === undefined ? 330 : n[4];
      for (let k = 0; k < 9 && fa; k++) {                // faville
        const u = (t * 0.007 + caso(k * 5)) % 1;
        luce(c, "ffb040", x + (caso(k * 7) - 0.5) * w + 50 * Math.sin(u * 6 + k), y - h * 0.5 - u * fa, 7 * (1 - u) + 2, 1 - u);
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
      if (n[2]) {                                        // dove c'e' un tetto o un arco, solo dentro all'apertura
        c.beginPath();
        c.rect(X(n[2] * LAR), 0, (n[3] - n[2]) * LAR, 700);
        c.clip();
      }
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
  // bolle di sapone che salgono dai secchi e scoppiano in alto
  DISEGNI.C = (c, v, t, base, X, Y) => {
    const n = v.n;
    c.lineWidth = 1.6;
    for (let k = 0; k < n[2]; k++) {
      const g = t * (0.0022 + 0.0016 * caso(k * 7 + v.j)) + caso(k * 3 + v.j), u = g % 1, giro = Math.floor(g), r = (5 + 13 * caso(k * 5 + giro)) * Math.min(1, u * 9), a = Math.min(1, u * 8) * (u > 0.96 ? 0 : 1),
        x = X(n[0] * LAR) + (caso(k + giro * 3) - 0.5) * 90 + 34 * Math.sin(u * 7 + k) * u * 2, y = Y(n[1] * ALT) - u * (260 + 240 * caso(k * 11));
      if (a <= 0) continue;
      c.globalAlpha = 0.16 * a;
      c.fillStyle = "#bfe6ff";
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.globalAlpha = 0.7 * a;
      c.strokeStyle = k % 2 ? "#ffd2f0" : "#c8f0ff";
      c.stroke();
      c.globalAlpha = 0.9 * a;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(x - r * 0.36, y - r * 0.4, r * 0.2, 0, 7);
      c.fill();
    }
  };
  // si disegna in due tempi: prima del pavimento cio' che ricopia lo sfondo, dopo luci, vapori e riflessi,
  // che altrimenti il pavimento taglierebbe con una riga netta
  // ------------------------------------------------------------------ il prato dello studio
  // ciuffi di fili sottili, tinti col colore del prato dipinto che hanno sotto: il vento li piega a onde
  const PRATI = { c36: [756, 1092, 230] };
  let prato = null;
  function ciuffo(n, r, v, b) {                          // una zolla: fili sottili, piu' chiari in punta, che alla radice svaniscono nel prato
    const q = document.createElement("canvas"), k = q.getContext("2d");
    q.width = 220; q.height = 120;
    k.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const a = caso(n * 91 + i * 3.3), d = caso(n * 17 + i * 5.1), x = 110 + (a - 0.5) * 168, h = (34 + 74 * d) * (1 - 0.75 * Math.pow(Math.abs(a - 0.5) * 2, 2)), p = (caso(n * 7 + i * 9.7) - 0.5) * 46 + (a - 0.5) * 26,
        l = 0.62 + 0.75 * caso(n + i * 2.9), g = k.createLinearGradient(0, 118, 0, 118 - h), w = 1.5 + 1.5 * caso(i * 4.4 + n), t = (z, o) => "rgba(" + [r * z + 4, v * z + 7, b * z + 2].map((m) => Math.min(235, Math.round(m))).join() + "," + o + ")";
      g.addColorStop(0, t(l * 0.6, 0)); g.addColorStop(0.3, t(l * 0.75, 0.75)); g.addColorStop(1, t(l * 1.25, 0.95));
      k.fillStyle = g;
      k.beginPath();
      k.moveTo(x - w, 118);
      k.quadraticCurveTo(x - w + p * 0.12, 118 - h * 0.62, x + p, 118 - h);
      k.quadraticCurveTo(x + w + p * 0.2, 118 - h * 0.55, x + w, 118);
      k.fill();
    }
    return q;
  }
  function semina(id, base) {
    const [y0, y1, n] = PRATI[id], l = [], fatti = {};
    let px = null;
    try {
      const q = document.createElement("canvas"); q.width = 128; q.height = 72;
      const k = q.getContext("2d"); k.drawImage(base, 0, 0, 128, 72);
      px = k.getImageData(0, 0, 128, 72).data;
    } catch (e) { /* senza colori sotto si usa una tinta di mezzo */ }
    for (let i = 0; i < n; i++) {
      const u = (i + caso(i)) / n, y = y0 + (y1 - y0) * Math.pow(u, 0.8), x = LAR * ((i * 0.618034) % 1), k = 0.2 + 0.62 * Math.pow((y - y0) / (y1 - y0), 1.1);
      let r = 66, v = 74, b = 30;
      if (px) { const o = (Math.min(71, Math.floor((y - 26 * k) / ALT * 72)) * 128 + Math.min(127, Math.floor(x / LAR * 128))) * 4; r = px[o]; v = px[o + 1]; b = px[o + 2]; }
      const tinta = Math.min(5, Math.floor((r + v) / 46)), m = tinta * 3 + i % 3;
      if (!fatti[m]) fatti[m] = ciuffo(m + 1, r, v, b);
      l.push([fatti[m], x, y, k * (0.85 + 0.4 * caso(i * 3.7)), caso(i * 8.1) > 0.5 ? 1 : -1, caso(i * 2.3) * 6.28]);
    }
    prato = { id: id, l: l };
  }
  function erba(c, id, t, base, x0) {
    if (!prato || prato.id !== id) semina(id, base);
    const raf = 0.75 + 0.35 * Math.sin(t * 0.011) + 0.2 * Math.sin(t * 0.027 + 2);
    prato.l.forEach((o) => {
      const p = raf * (0.16 + 0.22 * Math.sin(t * 0.045 - o[1] * 0.0062 - o[2] * 0.004)) + 0.035 * Math.sin(t * 0.13 + o[5]);
      c.save();
      c.transform(o[4] * o[3], 0, -p * o[3], o[3] * (1 - 0.12 * Math.abs(p)), o[1] + x0, o[2] - 12);
      c.drawImage(o[0], -110, -118);
      c.restore();
    });
  }
  N.vita = function (c, s, base, spostaX, dopo) {
    const liv = N.regia ? N.regia.dettaglio : 3;
    if (liv < 1 || !T[s.scena]) return;
    const ok = prepara(s.scena, base), t = s.tick, X = (x) => x - 65 - spostaX, Y = (y) => y - 12, x0 = -65 - spostaX;
    const fai = (v) => {
      if (liv < 2 && "ADRGP".indexOf(v.k) >= 0) return;
      c.save();
      DISEGNI[v.k](c, v, t, base, X, Y);
      c.restore();
    };
    if (!dopo) {
      if (N.mezzi && liv > 1) N.mezzi(c, s.scena, t, base, x0, -12, LAR, ALT, true);   // sfondo ricostruito dietro alle macchine
      if (N.cielo && liv > 1) N.cielo(c, s.scena, t, x0, -12, LAR, ALT);
      if (ok) voci.forEach((v) => { if (v.k === "A") fai(v); });
      if (N.cielo && liv > 1) {
        N.fronde(c, s.scena, t, base, x0, -12, LAR, ALT);
        if (!N.mezzi || !N.mezzi(c, s.scena, t, base, x0, -12, LAR, ALT)) N.ruota(c, s.scena, t, base, x0, -12, LAR, ALT);
      }
      if (ok) voci.forEach((v) => { if ("KDOP".indexOf(v.k) >= 0) fai(v); });
      return;
    }
    if (N.bagnato && liv > 1) N.bagnato(c, s.scena, t, base, x0, -12, LAR, ALT);
    if (PRATI[s.scena] && liv > 1) erba(c, s.scena, t, base, x0);
    if (ok) voci.forEach((v) => { if ("AKDOP".indexOf(v.k) < 0) fai(v); });
  };
  N.vita.tabella = T;

  // ------------------------------------------------------------------ il pubblico
  // dove poggiano i piedi: in riva all'acqua il terreno comincia piu' in basso, e stanno appena dietro a chi combatte
  const PIEDI = { c86: 886, c0: 884, c4: 846, c6: 852, c8: 868, c10: 866, c14: 850, c16: 872, c17: 866, c20: 858, c22: 850, c23: 850, c24: 858, c26: 858, c28: 872, c31: 880, c32: 882, c34: 880, c40: 850, c47: 872, c50: 884, c53: 852, c56: 880, c62: 886, c65: 876, c68: 878, c69: 878, c71: 886, c72: 872, c73: 876, c74: 882, c75: 878, c76: 880, c77: 876, c78: 884, c87: 890, c88: 888, c83: 886, "01-restera": 884, "02-notte": 880, "03-tempesta": 884 };
  // dove da una parte c'e' solo acqua, il pubblico sta tutto dall'altra
  const RIVA = { "03-tempesta": 1, "02-notte": -1 };
  // posti gia' occupati da un oggetto in primo piano (0 e 1 a sinistra, 2 e 3 a destra; 1 e 3 sono i piu' esterni)
  const OCCUPATI = { c0: [1], c3: [1], c5: [1], c9: [1], c16: [0], c39: [3], tv4: [1], "00-palestra": [1] };
  // gridano modi di dire veri, corti: uno alla volta e solo quando succede qualcosa
  const GRIDA = {
    colpo: ["Te si mojo come un arnato!", "Va nuar co a toea!", "Te ga ciapà un sgorlon!", "Parla co pissa e gaine!", "Te si restà come capeo falà!", "Movite, che el sol magna e ore!", "To mare magnea erba?", "Testa da batipai!"],
    combo: ["Daghe!", "Ancora!", "Core come un fuin!", "Te go visto anca mi!", "Mama mia che bote!"],
    ko: ["Te ga tirà i sgarleti!", "Te si restà in braghe de tea!", "Te si 'ndà co a mona sui copi!", "Finia a festa, finie e candee!", "Ciapa sù e porta a casa!"]
  };
  // la nonna spunta dall'angolo quando meno te lo aspetti
  const NONNA = ["MAGNA, CHE TE SI SECO!", "METITE A MAJETA!", "A TOEA, CHE XE PRONTO!", "CHE BEI TOSI!", "VARDA CHE TE SUI!"];
  // Nutrie che non combattono stanno in fondo e tifano: si dondolano, saltano ai colpi, esultano al K.O.
  let sagome = {};
  function sagoma(id) {
    let o = sagome[id];
    if (o) return o;
    const vivi = N.figureVive ? N.figureVive() : null;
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
    if (vivi && vivi.indexOf(id) < 0) N.liberaFigure(vivi);       // di chi guarda resta solo questa figura piccola
    // un velo d'ombra: stanno dietro e non devono confondersi con chi combatte
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = 0.34;
    c.fillStyle = "#1a1036";
    c.fillRect(0, 0, 480, 530);
    o.sx = o.sy = 0;
    try {
      // il bordo trasparente costa come il disegno: si tiene solo il riquadro pieno
      const p = c.getImageData(0, 0, 480, 530).data;
      let x0 = 480, y0 = 530, x1 = 0, y1 = 0;
      for (let y = 0; y < 530; y++) for (let x = 0; x < 480; x++) if (p[(y * 480 + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 > x0 && y1 > y0) {
        x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(480, x1 + 3); y1 = Math.min(530, y1 + 3);
        const q = document.createElement("canvas");
        q.width = x1 - x0; q.height = y1 - y0;
        q.getContext("2d").drawImage(o, -x0, -y0);
        q.sx = x0; q.sy = y0;
        o.width = 0;
        o = sagome[id] = q;
      }
    } catch (e) { /* non leggibile: resta il riquadro intero */ }
    return o;
  }
  // la band di Giulio sta tra il pubblico come gli altri; sul palco sul Sile due posti sono sempre suoi
  const BAND = ["nfc59", "nfc60", "nfc61", "nfc62", "nfc63"];
  let platea = { k: "", l: [], ecc: 0, tick: -1, vita: [0, 0], voce: null, nonna: null, muti: 0 };
  N.pubblico = function (c, s, spostaX) {
    if ((N.regia && N.regia.dettaglio < 1) || !N.caricato) return;
    const k = s.partita + s.scena + s.scelte[0].personaggio + s.scelte[1].personaggio;
    if (platea.k !== k || s.tick < platea.tick) {
      const ids = Object.keys(N.dati).filter((id) => !s.giocatori.some((g) => g.id === id) && (!N.dati[id].segreto || BAND.indexOf(id) >= 0) && id !== "02-bepi"), l = [], casa = ids.filter((id) => BAND.indexOf(id) >= 0);
      let q = s.partita >>> 0;
      for (let j = 0; j < 4; j++) {
        q = (Math.imul(q, 1664525) + 1013904223) >>> 0;
        const da = s.scena === "c45" && j % 2 === 0 ? casa : ids, chi = da[q % da.length];
        l.push(chi);
        [ids, casa].forEach((e) => { if (e.indexOf(chi) >= 0) e.splice(e.indexOf(chi), 1); });
      }
      const prima = sagome;
      sagome = {};
      Object.keys(prima).forEach((id) => { if (l.indexOf(id) >= 0) sagome[id] = prima[id]; else prima[id].width = 0; });
      platea = { k, l, ecc: 0, tick: s.tick, vita: s.giocatori.map((g) => g.vita), voce: null, nonna: null, muti: 0, fase: s.fase, combo: 0 };
    }
    const n = cl(s.tick - platea.tick, 0, 20), persa = platea.vita[0] + platea.vita[1] - s.giocatori[0].vita - s.giocatori[1].vita;
    platea.tick = s.tick;
    platea.vita = s.giocatori.map((g) => g.vita);
    if (persa > 0) platea.ecc = Math.min(1.5, platea.ecc + persa / 65);
    platea.ecc *= Math.pow(0.985, n);
    // chi grida: si decide sul tempo dell'incontro, cosi' i due Mac vedono la stessa cosa
    const combo = Math.max(s.giocatori[0].combo, s.giocatori[1].combo), dado = caso((s.tick >> 2) + s.partita % 997);
    let genere = "";
    if (s.fase !== platea.fase && (s.fase === "esito" || s.fase === "chiudi")) genere = "ko";
    else if (s.tick > platea.muti && persa >= 30 && dado < 0.55) genere = "colpo";
    else if (s.tick > platea.muti && combo >= 3 && combo > platea.combo) genere = "combo";
    if (genere) {
      const liberi = [0, 1, 2, 3].filter((j) => !(OCCUPATI[s.scena] && OCCUPATI[s.scena].indexOf(j) >= 0) && (!RIVA[s.scena] || RIVA[s.scena] === (j < 2 ? -1 : 1)));
      platea.voce = { j: liberi[Math.floor(dado * 97) % liberi.length], t: s.tick, f: GRIDA[genere][Math.floor(caso(s.tick + 3) * GRIDA[genere].length)] };
      platea.muti = s.tick + 420;
    }
    if ((persa >= 56 || (combo >= 5 && combo > platea.combo)) && s.fase === "lotta" && !platea.nonna && !s.nonna && dado < 0.5) platea.nonna = { t: s.tick, f: NONNA[Math.floor(caso(s.tick + 9) * NONNA.length)] };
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
      c.drawImage(o, o.sx - 225, o.sy - 512);
      c.restore();
    });
  };
  N.pubblico.stato = () => platea;
  // sopra a tutto: il fumetto di chi grida e la nonna nell'angolo
  N.pubblico.voci = function (c, s) {
    if (platea.k !== s.partita + s.scena + s.scelte[0].personaggio + s.scelte[1].personaggio) return;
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
      c.translate(960 + dir * 400, 826);              // sopra alla riga del cronista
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
