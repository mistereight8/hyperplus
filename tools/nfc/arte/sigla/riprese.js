// COPIONE DELLA SIGLA. Tempi in secondi del filmato (musica: un battito ogni 0,4545 s). ev = suono del gioco che deve cadere su "su".
// Per rigirare solo la presa: ./rifai-presa.sh /cartella/del/gioco/nuovo
var BATTITO=0.45454, nl=function(k){return function(P){}};
var RIPRESE=[null,
 {n:1,da:4.375,a:5.89,nome:'NANE DEL SILE',lato:0,a1:1,p:['01-nane','02-bepi'],scena:'03-tempesta',xa:690,xb:985,c:[[67,1,B.k],[70,0,B.p],[88,0,B.k],[103,0,B.sp2]],ev:'colpo',su:4.86,z:[1.16,1.09],f:[900,0],alt:150},
 {n:2,da:5.89,a:6.80,nome:'AMBRA PIANTAPICHETI',lato:0,p:['nfc40','nfc17'],scena:'c39',c:[[60,0,B.sp1]],ev:'colpo',su:6.34,z:[1.04,1.08],f:[935,0]},
 {n:3,da:6.80,a:7.71,nome:'ALBI PISSÈT DE FERO',lato:0,p:['nfc43','nfc7'],scena:'c42',xa:760,xb:1040,c:[[60,1,B.p],[64,0,B.par,9],[89,0,B.p]],ev:'perfetta',su:7.0,z:[1.05,1.09],f:[900,0]},
 {n:4,da:7.71,a:8.61,nome:'CESARE SMANETTON',lato:0,p:['nfc38','nfc26'],scena:'c37',c:[[60,0,B.sp1]],ev:'colpo',su:8.16,z:[1.08,1.04],f:[935,0]},
 {n:5,da:8.61,a:9.98,nome:'JACK SPACCAOSSI',lato:0,p:['nfc45','nfc14'],scena:'c44',xa:700,xb:950,c:[[60,0,B.pr]],ev:'botto',su:9.52,z:[1.16,1.10],f:[1010,0],alt:190},
 {n:6,da:9.98,a:12.25,nome:'LA GRAN NUTRIA DEL SILE',lato:0,finoA:10.85,p:['nfc35','nfc12'],scena:'c34',seme:36,xa:1130,xb:1640,vitaB:900,c:[[60,0,B.sup]],ev:'sfonda',su:10.89,z:[1.10,1.04],f:[1060,0]},
 {n:7,da:12.25,a:13.16,nome:'SERGIO TALEGGIO',lato:0,p:['nfc48','nfc19'],scena:'c47',xb:1130,c:[[60,0,B.sp1]],ev:'colpo',su:12.62,z:[1.04,1.08],f:[900,0]},
 {n:8,da:13.16,a:14.07,nome:'FLAVIA TRESSALONGA',lato:0,p:['nfc44','nfc8'],scena:'c43',xb:1180,c:[[60,0,B.sp1]],ev:'colpo',su:13.61,z:[1.09,1.05],f:[900,0]},
 {n:9,da:14.07,a:16.34,nome:'GIULIO SBREGACASSE',lato:0,finoA:14.5,plotter:1,p:['nfc46'],scena:'c27',seme:11,nome2:'PLOTTERONE',da2:15.72,ev:'ko',su:14.52,z:[1.08,1.05],f:[960,0]},
 {n:10,da:16.34,a:18.30,nome:'LIMING SBREGAVENTO',lato:0,p:['nfc47','nfc22'],scena:'c46',xa:600,xb:1180,vitaB:200,c:[[60,0,B.sup]],ev:'ko',su:17.25,z:[1.04,1.12],f:[960,0]},
 {n:11,da:18.30,a:24,titolo:1,p:['01-nane','02-bepi'],scena:'01-restera',xa:300,xb:1620,z:[1.04,1.08],f:[960,0]}];
// velocita': tick di gioco per fotogramma (2,5 = tempo vero). dt = secondi dall'evento
function passoDi(r,dt,P){
  if(r.n===10)return dt<0?2.5:dt<.3?.5:1.3;                       // K.O. al rallentatore
  if(r.n===9){var k=dt*24;return dt<0?2.5:dt<.12?1.4:dt<.95?3.7:2.2} // esplosione, poi Plotterone ci guarda
  if(r.n===6&&dt>0)return 2.75;
  return 2.5}
