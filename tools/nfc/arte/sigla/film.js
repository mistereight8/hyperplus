// Girare la sigla dal gioco vero: una ripresa = un incontro preparato, comandi a copione, fotogrammi scelti.
var N=window.NFC,tela=document.createElement('canvas');tela.width=1920;tela.height=1080;tela.style.cssText='width:1920px;height:1080px;display:block';document.body.style.margin=0;document.body.appendChild(tela);
N.film=true;if(N.regia)N.regia.dettaglio=2;
var B={s:1,d:2,su:4,giu:8,p:16,k:32,sp1:64,sp2:72,sup:80,par:128,pr:48};
// comandi: [tick, chi(0/1), bit, per quanti tick]
function prepara(r){
  var g;if(r.plotter){g=HyperSfascia.crea(N,{seme:r.seme||7,p1:r.a,nome:'',scena:r.scena})}
  else{g=N.crea({seme:r.seme||5,modo:'partita',scena:r.scena,p1:{personaggio:r.a,nome:'1'},p2:{personaggio:r.b,nome:'2'}});
    for(var i=0;i<90;i++)g.passo(0,0);var s=g.stato();s.giocatori[0].x=r.xa||620;s.giocatori[1].x=r.xb||1250;s.giocatori[0].super=s.giocatori[1].super=100;
    if(r.vitaA)s.giocatori[0].vita=r.vitaA;if(r.vitaB)s.giocatori[1].vita=r.vitaB;if(r.punti)s.punti=r.punti;if(r.dopo)r.dopo(s);g.carica(s)}
  return {g:g,k:0,r:r}}
function com(r,k,chi){var b=0;(r.c||[]).forEach(function(q){if(q[1]===chi&&k>=q[0]&&k<q[0]+(q[3]||3))b|=q[2]});return b}
function avanti(P,log){var r=P.r;if(r.prima)r.prima(P);P.g.passo(com(r,P.k,0),com(r,P.k,1));P.k++;var s=P.g.stato();if(N.regia.aggiorna&&!r.plotter)N.regia.aggiorna(s);
  if(log){var q=r.plotter?P.g.suoni():s.suoni;if(q&&q.length)log.push(P.k+':'+q.join('+'))}return s}
function quadro(P){if(P.r.plotter)P.g.disegna(tela);else{var s=P.g.stato();N.disegna(tela,s);if(s.sfonda||s.crepa){var c=tela.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);N.sfonda(c,s);c.restore()}}}
